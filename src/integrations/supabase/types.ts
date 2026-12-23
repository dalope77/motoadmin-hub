export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type InscripcionEstado =
  | "borrador"
  | "pendiente_documentacion"
  | "en_validacion"
  | "pendiente_pago"
  | "aprobada"
  | "rechazada";

export type DocumentoEstado =
  | "pendiente"
  | "en_revision"
  | "aprobado"
  | "observado"
  | "rechazado";

export type PagoEstado = "pendiente" | "en_revision" | "aprobado" | "rechazado";

export type PagoMetodo =
  | "transferencia"
  | "efectivo"
  | "mercadopago"
  | "tarjeta"
  | "otro";

export type CanalComunicacion = "web" | "telegram" | "email" | "sistema";

export type DireccionComunicacion = "entrante" | "saliente" | "interno";

export interface InscriptoRow {
  id: string;
  user_id: string | null;
  dni: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string | null;
  email: string;
  telefono: string;
  domicilio: string;
  ciudad: string;
  provincia: string;
  telegram_chat_id: number | null;
  telegram_username: string | null;
  canal_preferido: CanalComunicacion;
  datos_extra: Json;
  created_at: string;
  updated_at: string;
}

export interface TipoInscripcionRow {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  arancel_base: number;
  permite_cuotas: boolean;
  max_cuotas: number;
  requiere_aprobacion_manual: boolean;
  open_at: string | null;
  close_at: string | null;
  activo: boolean;
  created_at: string;
  updated_at: string;
}

export interface RequisitoDocumentalRow {
  id: string;
  tipo_inscripcion_id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  obligatorio: boolean;
  formatos_permitidos: string[];
  orden: number;
  created_at: string;
}

export interface InscripcionRow {
  id: string;
  codigo_unico: string;
  inscripto_id: string;
  tipo_inscripcion_id: string;
  estado: InscripcionEstado;
  datos_formulario: Json;
  monto_total: number;
  monto_pagado: number;
  saldo_pendiente: number;
  fecha_vencimiento_pago: string | null;
  motivo_rechazo: string | null;
  notas_admin: string;
  qr_payload: Json | null;
  aprobada_at: string | null;
  aprobada_por: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentoRow {
  id: string;
  inscripcion_id: string;
  requisito_id: string | null;
  inscripto_id: string;
  codigo_documento: string;
  nombre_documento: string;
  obligatorio: boolean;
  storage_bucket: string;
  storage_path: string | null;
  nombre_archivo: string | null;
  mime_type: string | null;
  tamano_bytes: number | null;
  estado: DocumentoEstado;
  motivo_observacion: string | null;
  origen_canal: CanalComunicacion;
  version: number;
  ia_metadata: Json;
  revisado_por: string | null;
  revisado_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PagoRow {
  id: string;
  inscripcion_id: string;
  cuota_numero: number;
  total_cuotas: number;
  monto: number;
  moneda: string;
  metodo: PagoMetodo;
  estado: PagoEstado;
  comprobante_path: string | null;
  nro_referencia: string | null;
  banco: string | null;
  pagador: string | null;
  cuenta_destino: string | null;
  fecha_pago: string | null;
  fecha_vencimiento: string | null;
  ocr_raw: Json;
  motivo_rechazo: string | null;
  origen_canal: CanalComunicacion;
  conciliado_por: string | null;
  conciliado_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface HistorialComunicacionRow {
  id: string;
  inscripto_id: string;
  inscripcion_id: string | null;
  canal: CanalComunicacion;
  direccion: DireccionComunicacion;
  tipo_evento: string;
  asunto: string | null;
  contenido: string;
  metadata: Json;
  estado_entrega: "pendiente" | "enviado" | "fallido" | "leido";
  autor_admin_id: string | null;
  created_at: string;
}

// Tipado flexible para mantener compatibilidad con tablas legacy mientras
// se provee tipado fuerte en los servicios del nuevo dominio.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Database = any;
