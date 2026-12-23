// Edge Function: Envío de mail de confirmación de reserva de número
// Remitente: info@camod.com.ar | Asunto: reserva campeonato argentino
import { getCorsHeaders, jsonResponse } from "../_shared/cors.ts";

interface ConfirmarReservaPayload {
  email: string;
  nombre: string;
  apellido: string;
  categoria: string;
  numero: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const body = (await req.json()) as ConfirmarReservaPayload;
    if (!body.email?.trim()) {
      return jsonResponse(req, { error: "Falta el email del piloto." }, 400);
    }

    const resendKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = "CAMoD <info@camod.com.ar>";
    const subject = "reserva campeonato argentino";
    const leyenda = "Sr/a piloto informamos que su reserva fue confirmada";

    if (!resendKey) {
      return jsonResponse(
        req,
        {
          ok: false,
          simulated: true,
          from: fromEmail,
          to: body.email,
          subject,
          message: "RESEND_API_KEY no configurada en Supabase Secrets.",
        },
        200,
      );
    }

    const html = `
      <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:8px;">
        <h2 style="margin-top:0;color:#0f172a;">CAMoD — Campeonato Argentino</h2>
        <p style="font-size:15px;color:#1e293b;"><strong>${leyenda}</strong></p>
        <p style="font-size:13px;color:#475569;">
          Piloto: ${body.nombre} ${body.apellido}<br/>
          Categoría: ${body.categoria}<br/>
          Número asignado: #${body.numero}
        </p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;" />
        <p style="font-size:11px;color:#64748b;">Confederación Argentina de Motociclismo Deportivo — info@camod.com.ar</p>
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
        to: [body.email.trim()],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      return jsonResponse(req, { ok: false, error: detail }, 502);
    }

    return jsonResponse(req, { ok: true, from: fromEmail, to: body.email, subject });
  } catch (err) {
    return jsonResponse(
      req,
      { ok: false, error: err instanceof Error ? err.message : "Error enviando mail" },
      500,
    );
  }
});
