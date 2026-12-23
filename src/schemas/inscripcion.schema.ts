import { z } from "zod";
import type {
  DocumentoEstado,
  InscripcionEstado,
  PagoEstado,
} from "@/integrations/supabase/types";

export const inscriptoSchema = z.object({
  dni: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length >= 7 && v.length <= 10, "El DNI debe tener entre 7 y 10 dígitos"),
  nombre: z.string().trim().min(2, "Ingresá tu nombre"),
  apellido: z.string().trim().min(2, "Ingresá tu apellido"),
  email: z.string().trim().email("Ingresá un email válido"),
  telefono: z.string().trim().optional().default(""),
  fecha_nacimiento: z.string().optional().default(""),
  domicilio: z.string().trim().optional().default(""),
  ciudad: z.string().trim().optional().default(""),
  provincia: z.string().trim().optional().default(""),
  canal_preferido: z.enum(["email", "telegram", "web"]).default("email"),
});

export const nuevaInscripcionSchema = z.object({
  tipo_inscripcion_id: z.string().uuid("Seleccioná un tipo de inscripción"),
  inscripto: inscriptoSchema,
});

export const pagoSchema = z.object({
  monto: z.coerce.number().positive("El monto debe ser mayor a 0"),
  metodo: z.enum(["transferencia", "efectivo", "mercadopago", "tarjeta", "otro"]),
  cuota_numero: z.coerce.number().int().min(1).default(1),
  total_cuotas: z.coerce.number().int().min(1).default(1),
  nro_referencia: z.string().trim().optional().default(""),
  banco: z.string().trim().optional().default(""),
  pagador: z.string().trim().optional().default(""),
  fecha_pago: z.string().optional().default(""),
});

export type NuevaInscripcionFormValues = z.infer<typeof nuevaInscripcionSchema>;
export type PagoFormValues = z.infer<typeof pagoSchema>;

export const ESTADO_INSCRIPCION_LABELS: Record<InscripcionEstado, string> = {
  borrador: "Borrador",
  pendiente_documentacion: "Pendiente de Documentación",
  en_validacion: "En Validación",
  pendiente_pago: "Pendiente de Pago",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
};

export const ESTADO_DOCUMENTO_LABELS: Record<DocumentoEstado, string> = {
  pendiente: "Pendiente",
  en_revision: "En Revisión",
  aprobado: "Aprobado",
  observado: "Observado",
  rechazado: "Rechazado",
};

export const ESTADO_PAGO_LABELS: Record<PagoEstado, string> = {
  pendiente: "Pendiente",
  en_revision: "En Revisión",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
};

export const TRANSICIONES_VALIDAS: Record<InscripcionEstado, InscripcionEstado[]> = {
  borrador: ["pendiente_documentacion", "en_validacion", "rechazada"],
  pendiente_documentacion: ["en_validacion", "pendiente_pago", "rechazada"],
  en_validacion: ["pendiente_documentacion", "pendiente_pago", "aprobada", "rechazada"],
  pendiente_pago: ["en_validacion", "aprobada", "rechazada"],
  aprobada: ["rechazada"],
  rechazada: ["pendiente_documentacion", "en_validacion"],
};

export function puedeTransicionarEstado(
  actual: InscripcionEstado,
  destino: InscripcionEstado,
): boolean {
  if (actual === destino) return true;
  return TRANSICIONES_VALIDAS[actual]?.includes(destino) ?? false;
}

export function calcularSaldoPendiente(
  montoTotal: number,
  pagos: Array<{ monto: number; estado: PagoEstado }>,
): { montoPagado: number; saldoPendiente: number } {
  const montoPagado = pagos
    .filter((p) => p.estado === "aprobado")
    .reduce((acc, p) => acc + Number(p.monto || 0), 0);
  const saldoPendiente = Math.max(Number(montoTotal || 0) - montoPagado, 0);
  return { montoPagado, saldoPendiente };
}

export function checklistObligatorioAprobado(
  documentos: Array<{ obligatorio: boolean; estado: DocumentoEstado }>,
): boolean {
  return documentos
    .filter((d) => d.obligatorio)
    .every((d) => d.estado === "aprobado");
}
