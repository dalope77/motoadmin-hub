// Edge Function: Orquestador de notificaciones multicanal (Email vía Resend + Telegram Bot API)
// Permite enviar respuestas desde la Bandeja Unificada, alertas de vencimiento y
// enlaces mágicos de subsanación cuando un documento es observado/rechazado.
import { getCorsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  generateRandomToken,
  getAuthenticatedUser,
  getServiceClient,
  sha256Hex,
} from "../_shared/supabase.ts";

interface DispatchPayload {
  inscripto_id: string;
  inscripcion_id?: string | null;
  canales: ("email" | "telegram")[];
  tipo_evento?: string;
  asunto: string;
  contenido: string;
  generar_magic_link?: boolean;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const supabase = getServiceClient();
    const authUser = await getAuthenticatedUser(req);

    // Verificar que el solicitante sea admin autenticado (o invocación interna con service role)
    if (authUser) {
      const { data: isAdmin } = await supabase.rpc("has_role", {
        _user_id: authUser.id,
        _role: "admin",
      });
      if (!isAdmin) {
        return jsonResponse(req, { error: "Permisos insuficientes (requiere rol admin)." }, 403);
      }
    }

    const body = (await req.json()) as DispatchPayload;
    if (!body.inscripto_id || !body.contenido?.trim() || !body.canales?.length) {
      return jsonResponse(req, { error: "Faltan parámetros requeridos (inscripto_id, canales, contenido)." }, 400);
    }

    const { data: inscripto, error: insErr } = await supabase
      .from("inscriptos")
      .select("*")
      .eq("id", body.inscripto_id)
      .single();

    if (insErr || !inscripto) {
      return jsonResponse(req, { error: "Inscripto no encontrado." }, 404);
    }

    let magicLinkUrl: string | null = null;
    if (body.generar_magic_link && body.inscripcion_id) {
      const plainToken = generateRandomToken(24);
      const tokenHash = await sha256Hex(plainToken);
      const expiraAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

      await supabase.from("enlace_tokens").insert({
        inscripcion_id: body.inscripcion_id,
        token_hash: tokenHash,
        proposito: "subsanacion",
        expira_at: expiraAt,
      });

      const baseUrl = (Deno.env.get("APP_PUBLIC_URL") ?? "http://localhost:8080").replace(/\/$/, "");
      magicLinkUrl = `${baseUrl}/subsanar?token=${plainToken}`;
    }

    const resultados: Record<string, { ok: boolean; detail?: string }> = {};
    const textoFinal = magicLinkUrl
      ? `${body.contenido}\n\nEnlace directo de seguimiento/subsanación (válido 72h): ${magicLinkUrl}`
      : body.contenido;

    // 1. Envío por Email (Resend)
    if (body.canales.includes("email")) {
      const resendKey = Deno.env.get("RESEND_API_KEY");
      const fromEmail = Deno.env.get("EMAIL_FROM") ?? "Inscripciones <onboarding@resend.dev>";

      let estadoEntrega: "enviado" | "fallido" = "fallido";
      let detail = "RESEND_API_KEY no configurada";

      if (resendKey && inscripto.email) {
        const html = `
          <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:8px;">
            <h2 style="margin-top:0;color:#0f172a;">${body.asunto}</h2>
            <p style="color:#334155;white-space:pre-line;">${body.contenido}</p>
            ${
              magicLinkUrl
                ? `<p style="margin-top:20px;"><a href="${magicLinkUrl}" style="background:#0284c7;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold;">Acceder a mi inscripción</a></p>`
                : ""
            }
          </div>
        `;
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [inscripto.email],
            subject: body.asunto,
            html,
          }),
        });
        if (res.ok) {
          estadoEntrega = "enviado";
          detail = "Enviado vía Resend";
        } else {
          detail = await res.text();
        }
      }

      resultados.email = { ok: estadoEntrega === "enviado", detail };
      await supabase.from("historial_comunicaciones").insert({
        inscripto_id: inscripto.id,
        inscripcion_id: body.inscripcion_id ?? null,
        canal: "email",
        direccion: "saliente",
        tipo_evento: body.tipo_evento ?? "notificacion_email",
        asunto: body.asunto,
        contenido: textoFinal,
        estado_entrega: estadoEntrega,
        metadata: { detail, to: inscripto.email, has_magic_link: !!magicLinkUrl },
        autor_admin_id: authUser?.id ?? null,
      });
    }

    // 2. Envío por Telegram
    if (body.canales.includes("telegram")) {
      const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
      let estadoEntrega: "enviado" | "fallido" = "fallido";
      let detail = "Usuario sin Telegram vinculado o TELEGRAM_BOT_TOKEN faltante";

      if (botToken && inscripto.telegram_chat_id) {
        const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: inscripto.telegram_chat_id,
            text: `<b>${body.asunto}</b>\n\n${textoFinal}`,
            parse_mode: "HTML",
          }),
        });
        if (res.ok) {
          estadoEntrega = "enviado";
          detail = "Enviado vía Telegram";
        } else {
          detail = await res.text();
        }
      }

      resultados.telegram = { ok: estadoEntrega === "enviado", detail };
      await supabase.from("historial_comunicaciones").insert({
        inscripto_id: inscripto.id,
        inscripcion_id: body.inscripcion_id ?? null,
        canal: "telegram",
        direccion: "saliente",
        tipo_evento: body.tipo_evento ?? "notificacion_telegram",
        asunto: body.asunto,
        contenido: textoFinal,
        estado_entrega: estadoEntrega,
        metadata: { detail, chat_id: inscripto.telegram_chat_id, has_magic_link: !!magicLinkUrl },
        autor_admin_id: authUser?.id ?? null,
      });
    }

    return jsonResponse(req, { ok: true, resultados, magicLinkUrl });
  } catch (err) {
    console.error("dispatch-notifications error:", err);
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : "Error despachando notificaciones" },
      500,
    );
  }
});
