import { supabase } from "@/integrations/supabase/client";
import type {
  CanalComunicacion,
  DocumentoEstado,
  DocumentoRow,
  HistorialComunicacionRow,
  InscripcionEstado,
  InscripcionRow,
  InscriptoRow,
  PagoEstado,
  PagoRow,
  RequisitoDocumentalRow,
  TipoInscripcionRow,
} from "@/integrations/supabase/types";
import type { NuevaInscripcionFormValues } from "@/schemas/inscripcion.schema";

export interface InscripcionConRelaciones extends InscripcionRow {
  inscriptos: InscriptoRow | null;
  tipos_inscripcion: TipoInscripcionRow | null;
  documentos?: DocumentoRow[];
  pagos?: PagoRow[];
}

export interface TrackingStatusResponse {
  inscripcion: InscripcionConRelaciones;
  documentos: DocumentoRow[];
  pagos: PagoRow[];
  comunicaciones: Pick<
    HistorialComunicacionRow,
    "id" | "canal" | "direccion" | "tipo_evento" | "asunto" | "contenido" | "created_at"
  >[];
}

export async function fetchTiposInscripcion(): Promise<
  (TipoInscripcionRow & { requisitos_documentales: RequisitoDocumentalRow[] })[]
> {
  const { data, error } = await supabase
    .from("tipos_inscripcion")
    .select("*, requisitos_documentales(*)")
    .eq("activo", true)
    .order("nombre");
  if (error) throw error;
  return (data ?? []) as (TipoInscripcionRow & {
    requisitos_documentales: RequisitoDocumentalRow[];
  })[];
}

export async function crearInscripcionPublica(payload: NuevaInscripcionFormValues) {
  const { data, error } = await supabase.functions.invoke("public-inscripcion-init", {
    body: payload,
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as {
    inscripcion: InscripcionRow;
    inscripto: InscriptoRow;
    documentos: DocumentoRow[];
    codigo_unico: string;
    token: string;
  };
}

export async function consultarSeguimiento(params: {
  codigo?: string;
  dni?: string;
  token?: string;
}): Promise<TrackingStatusResponse> {
  const { data, error } = await supabase.functions.invoke("tracking-portal", {
    body: { action: "status", ...params },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as TrackingStatusResponse;
}

export async function subirArchivoSeguimiento(params: {
  codigo?: string;
  dni?: string;
  token?: string;
  documento_id?: string;
  file: File;
}) {
  const { data: urlData, error: urlErr } = await supabase.functions.invoke("tracking-portal", {
    body: {
      action: "get_upload_url",
      codigo: params.codigo,
      dni: params.dni,
      token: params.token,
      documento_id: params.documento_id,
      filename: params.file.name,
    },
  });
  if (urlErr || urlData?.error) {
    throw new Error(urlData?.error || urlErr?.message || "No se pudo obtener URL de subida");
  }

  const uploadRes = await fetch(urlData.signedUrl, {
    method: "PUT",
    headers: { "Content-Type": params.file.type || "application/octet-stream" },
    body: params.file,
  });
  if (!uploadRes.ok) {
    throw new Error("Falló la subida del archivo al almacenamiento seguro.");
  }

  if (params.documento_id) {
    const { data: confirmData, error: confirmErr } = await supabase.functions.invoke("tracking-portal", {
      body: {
        action: "confirm_document",
        codigo: params.codigo,
        dni: params.dni,
        token: params.token,
        documento_id: params.documento_id,
        storage_path: urlData.path,
        filename: params.file.name,
        mime_type: params.file.type,
        tamano_bytes: params.file.size,
      },
    });
    if (confirmErr || confirmData?.error) {
      throw new Error(confirmData?.error || confirmErr?.message || "No se pudo confirmar el documento");
    }
    return { path: urlData.path as string, documento: confirmData.documento as DocumentoRow };
  }

  return { path: urlData.path as string };
}

export async function registrarPagoSeguimiento(params: {
  codigo?: string;
  dni?: string;
  token?: string;
  pago: {
    monto: number;
    metodo: "transferencia" | "efectivo" | "mercadopago" | "tarjeta" | "otro";
    cuota_numero?: number;
    total_cuotas?: number;
    comprobante_path?: string | null;
    nro_referencia?: string | null;
    banco?: string | null;
    pagador?: string | null;
    fecha_pago?: string | null;
  };
}) {
  const { data, error } = await supabase.functions.invoke("tracking-portal", {
    body: { action: "register_payment", ...params },
  });
  if (error || data?.error) {
    throw new Error(data?.error || error?.message || "No se pudo registrar el pago");
  }
  return data.pago as PagoRow;
}

// --- Operaciones Admin ---

export async function fetchAllInscripcionesAdmin(): Promise<InscripcionConRelaciones[]> {
  const { data, error } = await supabase
    .from("inscripciones")
    .select("*, inscriptos(*), tipos_inscripcion(*), documentos(*), pagos(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as InscripcionConRelaciones[];
}

export async function transicionarEstadoInscripcion(
  inscripcionId: string,
  nuevoEstado: InscripcionEstado,
  motivo?: string,
  canal: CanalComunicacion = "sistema",
) {
  const { data, error } = await supabase.rpc("transition_inscripcion_estado", {
    p_inscripcion_id: inscripcionId,
    p_nuevo_estado: nuevoEstado,
    p_motivo: motivo ?? null,
    p_canal: canal,
  });
  if (error) throw error;
  return data as InscripcionRow;
}

export async function revisarDocumentoAdmin(
  documentoId: string,
  estado: DocumentoEstado,
  motivo?: string,
) {
  const { data, error } = await supabase.rpc("revisar_documento", {
    p_documento_id: documentoId,
    p_estado: estado,
    p_motivo: motivo ?? null,
  });
  if (error) throw error;
  return data as DocumentoRow;
}

export async function conciliarPagoAdmin(
  pagoId: string,
  estado: PagoEstado,
  motivo?: string,
) {
  const { data, error } = await supabase.rpc("conciliar_pago", {
    p_pago_id: pagoId,
    p_estado: estado,
    p_motivo: motivo ?? null,
  });
  if (error) throw error;
  return data as PagoRow;
}

export async function enviarNotificacionMulticanal(payload: {
  inscripto_id: string;
  inscripcion_id?: string | null;
  canales: ("email" | "telegram")[];
  tipo_evento?: string;
  asunto: string;
  contenido: string;
  generar_magic_link?: boolean;
}) {
  const { data, error } = await supabase.functions.invoke("dispatch-notifications", {
    body: payload,
  });
  if (error || data?.error) {
    throw new Error(data?.error || error?.message || "Error al enviar notificación");
  }
  return data as {
    ok: boolean;
    resultados: Record<string, { ok: boolean; detail?: string }>;
    magicLinkUrl: string | null;
  };
}
