// Edge Function: Alertas de vencimiento y saldos pendientes (invocable por pg_cron o Admin).
import { getCorsHeaders, jsonResponse } from "../_shared/cors.ts";
import { getAuthenticatedUser, getServiceClient } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const supabase = getServiceClient();
    const authUser = await getAuthenticatedUser(req);

    if (authUser) {
      const { data: isAdmin } = await supabase.rpc("has_role", {
        _user_id: authUser.id,
        _role: "admin",
      });
      if (!isAdmin) {
        return jsonResponse(req, { error: "Requiere rol admin." }, 403);
      }
    }

    const in48h = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

    const { data: pendientes, error } = await supabase
      .from("inscripciones")
      .select("id, codigo_unico, saldo_pendiente, fecha_vencimiento_pago, inscripto_id, inscriptos(nombre, email, telegram_chat_id)")
      .in("estado", ["pendiente_pago", "en_validacion"])
      .gt("saldo_pendiente", 0)
      .not("fecha_vencimiento_pago", "is", null)
      .lte("fecha_vencimiento_pago", in48h);

    if (error) {
      return jsonResponse(req, { error: error.message }, 500);
    }

    const list = pendientes ?? [];
    const fnUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/dispatch-notifications`;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    let notificadas = 0;

    for (const ins of list) {
      const canales: ("email" | "telegram")[] = ["email"];
      if (ins.inscriptos?.telegram_chat_id) canales.push("telegram");

      const vencida = new Date(ins.fecha_vencimiento_pago) < new Date();
      await fetch(fnUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inscripto_id: ins.inscripto_id,
          inscripcion_id: ins.id,
          canales,
          tipo_evento: vencida ? "pago_vencido" : "pago_por_vencer",
          asunto: `${vencida ? "Pago vencido" : "Recordatorio de vencimiento"} — ${ins.codigo_unico}`,
          contenido: `Hola ${ins.inscriptos?.nombre ?? ""}, tenés un saldo pendiente de $${ins.saldo_pendiente} en tu inscripción ${ins.codigo_unico}. Podés adjuntar tu comprobante desde el portal o enviándolo por Telegram con la palabra "pago".`,
          generar_magic_link: true,
        }),
      });
      notificadas++;
    }

    return jsonResponse(req, { ok: true, encontradas: list.length, notificadas });
  } catch (err) {
    console.error("check-vencimientos error:", err);
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : "Error verificando vencimientos" },
      500,
    );
  }
});
