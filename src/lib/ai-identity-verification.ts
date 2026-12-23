import { supabase } from "@/integrations/supabase/client";

export interface PilotDataForVerification {
  nombre: string;
  apellido: string;
  dni: string;
  fechaNacimiento: string;
  domicilio: string;
  localidad: string;
  provincia: string;
  pais: string;
  celular: string;
  email: string;
}

export interface VerificationResult {
  constatado: boolean;
  requiereRevisionManual?: boolean;
  score: number;
  confianza: "alta" | "media" | "baja";
  detalles: {
    dniCoincide: boolean;
    nombreCoincide: boolean;
    apellidoCoincide: boolean;
    fechaNacimientoCoincide: boolean;
    documentoValido: boolean;
    fotoVisible: boolean;
    legibilidadFrente: "alta" | "media" | "baja";
    legibilidadDorso: "alta" | "media" | "baja";
  };
  resumenIa: string;
  codigoVerificacion: string;
  timestamp: string;
}

/**
 * Realiza la constatación de identidad mediante Edge Function fail-closed.
 * Si el servicio de IA no está disponible o devuelve error, deriva a revisión manual
 * (nunca auto-aprueba en el cliente).
 */
export async function verifyPilotIdentityWithAI(
  pilot: PilotDataForVerification,
  frenteFileOrBase64: string,
  dorsoFileOrBase64: string
): Promise<VerificationResult> {
  const isUrl = frenteFileOrBase64.startsWith("http");
  const payload = isUrl
    ? {
        ...pilot,
        frenteUrl: frenteFileOrBase64,
        dorsoUrl: dorsoFileOrBase64,
      }
    : {
        ...pilot,
        frenteBase64: frenteFileOrBase64,
        dorsoBase64: dorsoFileOrBase64,
      };

  const { data, error } = await supabase.functions.invoke("verificar-identidad", {
    body: payload,
  });

  if (!error && data && typeof data.constatado === "boolean") {
    return data as VerificationResult;
  }

  return {
    constatado: false,
    requiereRevisionManual: true,
    score: 0,
    confianza: "baja",
    detalles: {
      dniCoincide: false,
      nombreCoincide: false,
      apellidoCoincide: false,
      fechaNacimientoCoincide: false,
      documentoValido: false,
      fotoVisible: false,
      legibilidadFrente: "baja",
      legibilidadDorso: "baja",
    },
    resumenIa:
      error?.message ||
      "No fue posible completar la validación automática. La documentación quedó marcada para revisión manual del administrador.",
    codigoVerificacion: `REV-MANUAL-${Date.now().toString(36).toUpperCase()}`,
    timestamp: new Date().toISOString(),
  };
}
