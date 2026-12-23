// Edge Function: Alta pública/privada de inscripción con checklist dinámico y token de seguimiento.
import { getCorsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  generateCodigoUnico,
  generateRandomToken,
  getAuthenticatedUser,
  getServiceClient,
  sha256Hex,
} from "../_shared/supabase.ts";

interface InitPayload {
  tipo_inscripcion_id: string;
  inscripto: {
    dni: string;
    nombre: string;
    apellido: string;
    email: string;
    telefono?: string;
    fecha_nacimiento?: string;
    domicilio?: string;
    ciudad?: string;
    provincia?: string;
    canal_preferido?: "web" | "telegram" | "email";
  };
  datos_formulario?: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const body = (await req.json()) as InitPayload;
    const { tipo_inscripcion_id, inscripto, datos_formulario = {} } = body;

    if (
      !tipo_inscripcion_id ||
      !inscripto?.dni?.trim() ||
      !inscripto?.nombre?.trim() ||
      !inscripto?.apellido?.trim() ||
      !inscripto?.email?.trim()
    ) {
      return jsonResponse(
        req,
        { error: "Faltan datos obligatorios (tipo de inscripción, DNI, nombre, apellido o email)." },
        400,
      );
    }

    const supabase = getServiceClient();
    const authUser = await getAuthenticatedUser(req);

    // 1. Verificar tipo de inscripción activo
    const { data: tipo, error: tipoErr } = await supabase
      .from("tipos_inscripcion")
      .select("*")
      .eq("id", tipo_inscripcion_id)
      .eq("activo", true)
      .single();

    if (tipoErr || !tipo) {
      return jsonResponse(req, { error: "Tipo de inscripción no encontrado o inactivo." }, 404);
    }

    const cleanDni = inscripto.dni.replace(/\D/g, "");

    // 2. Upsert inscripto por DNI
    const { data: inscriptoRow, error: insErr } = await supabase
      .from("inscriptos")
      .upsert(
        {
          dni: cleanDni,
          user_id: authUser?.id ?? undefined,
          nombre: inscripto.nombre.trim(),
          apellido: inscripto.apellido.trim(),
          email: inscripto.email.trim().toLowerCase(),
          telefono: inscripto.telefono?.trim() ?? "",
          fecha_nacimiento: inscripto.fecha_nacimiento || null,
          domicilio: inscripto.domicilio?.trim() ?? "",
          ciudad: inscripto.ciudad?.trim() ?? "",
          provincia: inscripto.provincia?.trim() ?? "",
          canal_preferido: inscripto.canal_preferido ?? "email",
        },
        { onConflict: "dni" },
      )
      .select()
      .single();

    if (insErr || !inscriptoRow) {
      return jsonResponse(req, { error: insErr?.message || "No se pudo registrar el inscripto." }, 500);
    }

    // 3. Cargar requisitos documentales del tipo
    const { data: requisitos } = await supabase
      .from("requisitos_documentales")
      .select("*")
      .eq("tipo_inscripcion_id", tipo.id)
      .order("orden", { ascending: true });

    const reqList = requisitos ?? [];
    const estadoInicial =
      reqList.some((r) => r.obligatorio)
        ? "pendiente_documentacion"
        : Number(tipo.arancel_base) > 0
        ? "pendiente_pago"
        : "en_validacion";

    const codigoUnico = generateCodigoUnico();
    const fechaVencimiento = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    // 4. Crear inscripción
    const { data: inscripcion, error: createErr } = await supabase
      .from("inscripciones")
      .insert({
        codigo_unico: codigoUnico,
        inscripto_id: inscriptoRow.id,
        tipo_inscripcion_id: tipo.id,
        estado: estadoInicial,
        datos_formulario,
        monto_total: Number(tipo.arancel_base) || 0,
        fecha_vencimiento_pago: Number(tipo.arancel_base) > 0 ? fechaVencimiento : null,
      })
      .select()
      .single();

    if (createErr || !inscripcion) {
      return jsonResponse(req, { error: createErr?.message || "No se pudo crear la inscripción." }, 500);
    }

    // 5. Instanciar checklist en tabla documentos
    let documentosCreados: unknown[] = [];
    if (reqList.length > 0) {
      const docsToInsert = reqList.map((r) => ({
        inscripcion_id: inscripcion.id,
        requisito_id: r.id,
        inscripto_id: inscriptoRow.id,
        codigo_documento: r.codigo,
        nombre_documento: r.nombre,
        obligatorio: r.obligatorio,
        estado: "pendiente",
        origen_canal: "web",
      }));
      const { data: docsData } = await supabase.from("documentos").insert(docsToInsert).select();
      documentosCreados = docsData ?? [];
    }

    // 6. Emitir token de consulta/subsanación (solo se guarda hash SHA-256)
    const plainToken = generateRandomToken(24);
    const tokenHash = await sha256Hex(plainToken);
    const expiraAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await supabase.from("enlace_tokens").insert({
      inscripcion_id: inscripcion.id,
      token_hash: tokenHash,
      proposito: "consulta",
      expira_at: expiraAt,
    });

    // 7. Registrar evento en historial_comunicaciones
    await supabase.from("historial_comunicaciones").insert({
      inscripto_id: inscriptoRow.id,
      inscripcion_id: inscripcion.id,
      canal: "web",
      direccion: "entrante",
      tipo_evento: "inscripcion_creada",
      asunto: `Nueva inscripción ${codigoUnico}`,
      contenido: `Inscripción creada para ${tipo.nombre}. Estado inicial: ${estadoInicial}.`,
      metadata: { tipo_slug: tipo.slug, codigo_unico: codigoUnico },
    });

    return jsonResponse(
      req,
      {
        inscripcion,
        inscripto: inscriptoRow,
        documentos: documentosCreados,
        codigo_unico: codigoUnico,
        token: plainToken,
      },
      201,
    );
  } catch (err) {
    console.error("public-inscripcion-init error:", err);
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : "Error inesperado" },
      500,
    );
  }
});
