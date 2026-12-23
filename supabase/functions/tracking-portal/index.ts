// Edge Function: Portal público de seguimiento y subsanación mediante código único + token o DNI.
import { getCorsHeaders, jsonResponse } from "../_shared/cors.ts";
import { getServiceClient, sha256Hex } from "../_shared/supabase.ts";

interface TrackingRequest {
  action?: "status" | "get_upload_url" | "confirm_document" | "register_payment";
  codigo?: string;
  token?: string;
  dni?: string;
  documento_id?: string;
  filename?: string;
  mime_type?: string;
  tamano_bytes?: number;
  storage_path?: string;
  pago?: {
    monto: number;
    metodo: "transferencia" | "efectivo" | "mercadopago" | "tarjeta" | "otro";
    cuota_numero?: number;
    total_cuotas?: number;
    comprobante_path?: string | null;
    nro_referencia?: string | null;
    banco?: string | null;
    pagador?: string | null;
    cuenta_destino?: string | null;
    fecha_pago?: string | null;
    ocr_raw?: Record<string, unknown>;
  };
}

async function resolveAuthorizedInscripcion(
  supabase: ReturnType<typeof getServiceClient>,
  body: TrackingRequest,
) {
  if (body.token) {
    const hash = await sha256Hex(body.token.trim());
    const { data: tok } = await supabase
      .from("enlace_tokens")
      .select("inscripcion_id, expira_at, proposito")
      .eq("token_hash", hash)
      .gt("expira_at", new Date().toISOString())
      .maybeSingle();

    if (tok?.inscripcion_id) {
      const { data: ins } = await supabase
        .from("inscripciones")
        .select("*, inscriptos(*), tipos_inscripcion(*)")
        .eq("id", tok.inscripcion_id)
        .single();
      if (ins) return ins;
    }
  }

  if (body.codigo && body.dni) {
    const cleanDni = body.dni.replace(/\D/g, "");
    const { data: ins } = await supabase
      .from("inscripciones")
      .select("*, inscriptos!inner(*), tipos_inscripcion(*)")
      .eq("codigo_unico", body.codigo.trim().toUpperCase())
      .eq("inscriptos.dni", cleanDni)
      .maybeSingle();
    if (ins) return ins;
  }

  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const body = (await req.json()) as TrackingRequest;
    const supabase = getServiceClient();
    const inscripcion = await resolveAuthorizedInscripcion(supabase, body);

    if (!inscripcion) {
      return jsonResponse(
        req,
        { error: "Código, DNI o token de seguimiento inválido o expirado." },
        401,
      );
    }

    const action = body.action ?? "status";

    if (action === "get_upload_url") {
      const bucket = body.documento_id ? "documentos" : "comprobantes";
      const ext = (body.filename?.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const prefix = body.documento_id ? `doc-${body.documento_id}` : `pago-${Date.now()}`;
      const path = `${inscripcion.inscripto_id}/${inscripcion.id}/${prefix}-${Date.now()}.${ext}`;

      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUploadUrl(path);

      if (error || !data) {
        return jsonResponse(req, { error: error?.message || "No se pudo generar URL de carga." }, 500);
      }
      return jsonResponse(req, { bucket, path, signedUrl: data.signedUrl, token: data.token });
    }

    if (action === "confirm_document") {
      if (!body.documento_id || !body.storage_path) {
        return jsonResponse(req, { error: "Falta documento_id o storage_path." }, 400);
      }

      const { data: doc, error: docErr } = await supabase
        .from("documentos")
        .update({
          storage_path: body.storage_path,
          nombre_archivo: body.filename ?? null,
          mime_type: body.mime_type ?? null,
          tamano_bytes: body.tamano_bytes ?? null,
          estado: "en_revision",
          motivo_observacion: null,
          origen_canal: "web",
        })
        .eq("id", body.documento_id)
        .eq("inscripcion_id", inscripcion.id)
        .select()
        .single();

      if (docErr || !doc) {
        return jsonResponse(req, { error: docErr?.message || "No se pudo actualizar el documento." }, 400);
      }

      await supabase.from("historial_comunicaciones").insert({
        inscripto_id: inscripcion.inscripto_id,
        inscripcion_id: inscripcion.id,
        canal: "web",
        direccion: "entrante",
        tipo_evento: "doc_subido",
        asunto: `Documento cargado: ${doc.nombre_documento}`,
        contenido: `El inscripto cargó ${doc.nombre_documento} desde el portal web.`,
        metadata: { documento_id: doc.id, storage_path: body.storage_path },
      });

      // Si todos los obligatorios ya fueron subidos (no pendientes/observados/rechazados), pasar a en_validacion
      const { count } = await supabase
        .from("documentos")
        .select("id", { count: "exact", head: true })
        .eq("inscripcion_id", inscripcion.id)
        .eq("obligatorio", true)
        .in("estado", ["pendiente", "observado", "rechazado"]);

      if ((count ?? 0) === 0 && inscripcion.estado === "pendiente_documentacion") {
        await supabase.rpc("transition_inscripcion_estado", {
          p_inscripcion_id: inscripcion.id,
          p_nuevo_estado: "en_validacion",
          p_motivo: "Checklist documental completo recibido vía web.",
          p_canal: "web",
        });
      }

      return jsonResponse(req, { documento: doc });
    }

    if (action === "register_payment") {
      if (!body.pago || !body.pago.monto || body.pago.monto <= 0) {
        return jsonResponse(req, { error: "Monto de pago inválido." }, 400);
      }

      const { data: pagoRow, error: pagoErr } = await supabase
        .from("pagos")
        .insert({
          inscripcion_id: inscripcion.id,
          cuota_numero: body.pago.cuota_numero ?? 1,
          total_cuotas: body.pago.total_cuotas ?? 1,
          monto: body.pago.monto,
          metodo: body.pago.metodo,
          estado: "en_revision",
          comprobante_path: body.pago.comprobante_path ?? null,
          nro_referencia: body.pago.nro_referencia ?? null,
          banco: body.pago.banco ?? null,
          pagador: body.pago.pagador ?? null,
          cuenta_destino: body.pago.cuenta_destino ?? null,
          fecha_pago: body.pago.fecha_pago ?? null,
          ocr_raw: body.pago.ocr_raw ?? {},
          origen_canal: "web",
        })
        .select()
        .single();

      if (pagoErr || !pagoRow) {
        return jsonResponse(req, { error: pagoErr?.message || "Error registrando el pago." }, 400);
      }

      await supabase.from("historial_comunicaciones").insert({
        inscripto_id: inscripcion.inscripto_id,
        inscripcion_id: inscripcion.id,
        canal: "web",
        direccion: "entrante",
        tipo_evento: "pago_informado",
        asunto: `Pago informado ($${body.pago.monto})`,
        contenido: `Comprobante de pago registrado vía web (${body.pago.metodo}).`,
        metadata: { pago_id: pagoRow.id, monto: body.pago.monto },
      });

      if (inscripcion.estado === "pendiente_pago") {
        await supabase.rpc("transition_inscripcion_estado", {
          p_inscripcion_id: inscripcion.id,
          p_nuevo_estado: "en_validacion",
          p_motivo: "Comprobante de pago enviado para conciliación.",
          p_canal: "web",
        });
      }

      return jsonResponse(req, { pago: pagoRow }, 201);
    }

    // Default: action === "status"
    const [{ data: documentos }, { data: pagos }, { data: comunicaciones }] = await Promise.all([
      supabase.from("documentos").select("*").eq("inscripcion_id", inscripcion.id).order("created_at"),
      supabase.from("pagos").select("*").eq("inscripcion_id", inscripcion.id).order("cuota_numero"),
      supabase
        .from("historial_comunicaciones")
        .select("id, canal, direccion, tipo_evento, asunto, contenido, created_at")
        .eq("inscripcion_id", inscripcion.id)
        .neq("direccion", "interno")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    return jsonResponse(req, {
      inscripcion,
      documentos: documentos ?? [],
      pagos: pagos ?? [],
      comunicaciones: comunicaciones ?? [],
    });
  } catch (err) {
    console.error("tracking-portal error:", err);
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : "Error inesperado" },
      500,
    );
  }
});
