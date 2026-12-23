// Edge Function: Bot de Telegram (Webhook) para vinculación, consulta /estado,
// recepción de fotos/PDFs (/subir o envío directo) y registro en Bandeja Unificada.
import { getCorsHeaders, jsonResponse } from "../_shared/cors.ts";
import { getServiceClient } from "../_shared/supabase.ts";

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    chat: { id: number; username?: string; first_name?: string };
    text?: string;
    caption?: string;
    photo?: { file_id: string; file_size?: number }[];
    document?: { file_id: string; file_name?: string; mime_type?: string; file_size?: number };
  };
}

async function sendTelegramMessage(botToken: string, chatId: number, text: string) {
  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
    }),
  });
}

async function downloadTelegramFile(botToken: string, fileId: string) {
  const metaRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(fileId)}`);
  const metaJson = await metaRes.json();
  const filePath = metaJson?.result?.file_path as string | undefined;
  if (!filePath) throw new Error("No se pudo obtener file_path desde Telegram");

  const fileRes = await fetch(`https://api.telegram.org/file/bot${botToken}/${filePath}`);
  if (!fileRes.ok) throw new Error("No se pudo descargar el archivo desde Telegram");
  const bytes = new Uint8Array(await fileRes.arrayBuffer());
  return { bytes, filePath };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const expectedSecret = Deno.env.get("TELEGRAM_WEBHOOK_SECRET");
    const receivedSecret = req.headers.get("x-telegram-bot-api-secret-token");
    if (expectedSecret && receivedSecret !== expectedSecret) {
      return jsonResponse(req, { error: "Unauthorized webhook secret" }, 401);
    }

    const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!botToken) {
      return jsonResponse(req, { error: "TELEGRAM_BOT_TOKEN no configurado" }, 503);
    }

    const update = (await req.json()) as TelegramUpdate;
    const msg = update.message;
    if (!msg) return jsonResponse(req, { ok: true });

    const chatId = msg.chat.id;
    const text = (msg.text ?? "").trim();
    const caption = (msg.caption ?? "").trim();
    const supabase = getServiceClient();

    // 1. Comando /start <CODIGO_UNICO o DNI> para vincular cuenta
    if (text.startsWith("/start")) {
      const arg = text.replace("/start", "").trim();
      if (!arg) {
        await sendTelegramMessage(
          botToken,
          chatId,
          "👋 <b>Bienvenido al Sistema de Inscripciones</b>\n\nPara vincular tu inscripción enviá:\n<code>/start INS-2026-XXXXXX</code> o tu número de DNI.\n\nComandos disponibles:\n• /estado — Ver estado, documentos y saldo\n• /subir — Instrucciones para enviar fotos o PDFs",
        );
        return jsonResponse(req, { ok: true });
      }

      let inscriptoId: string | null = null;
      if (arg.toUpperCase().startsWith("INS-")) {
        const { data: ins } = await supabase
          .from("inscripciones")
          .select("inscripto_id")
          .eq("codigo_unico", arg.toUpperCase())
          .maybeSingle();
        inscriptoId = ins?.inscripto_id ?? null;
      } else {
        const cleanDni = arg.replace(/\D/g, "");
        const { data: insc } = await supabase
          .from("inscriptos")
          .select("id")
          .eq("dni", cleanDni)
          .maybeSingle();
        inscriptoId = insc?.id ?? null;
      }

      if (!inscriptoId) {
        await sendTelegramMessage(botToken, chatId, "❌ No encontramos ninguna inscripción con ese código o DNI.");
        return jsonResponse(req, { ok: true });
      }

      await supabase
        .from("inscriptos")
        .update({
          telegram_chat_id: chatId,
          telegram_username: msg.chat.username ?? null,
        })
        .eq("id", inscriptoId);

      await supabase.from("historial_comunicaciones").insert({
        inscripto_id: inscriptoId,
        canal: "telegram",
        direccion: "entrante",
        tipo_evento: "telegram_vinculado",
        contenido: `Cuenta de Telegram vinculada (@${msg.chat.username ?? chatId}).`,
        metadata: { telegram_message_id: msg.message_id, chat_id: chatId },
      });

      await sendTelegramMessage(
        botToken,
        chatId,
        "✅ ¡Listo! Tu Telegram quedó vinculado. Usá /estado para consultar tu inscripción o enviá directamente una foto/PDF de tus documentos o comprobante de pago.",
      );
      return jsonResponse(req, { ok: true });
    }

    // Buscar inscripto vinculado
    const { data: inscripto } = await supabase
      .from("inscriptos")
      .select("*")
      .eq("telegram_chat_id", chatId)
      .maybeSingle();

    if (!inscripto) {
      await sendTelegramMessage(
        botToken,
        chatId,
        "ℹ️ Todavía no vinculaste tu inscripción. Enviá <code>/start TU-CODIGO</code> o <code>/start TU-DNI</code>.",
      );
      return jsonResponse(req, { ok: true });
    }

    // Obtener inscripción más reciente
    const { data: inscripcion } = await supabase
      .from("inscripciones")
      .select("*, tipos_inscripcion(nombre)")
      .eq("inscripto_id", inscripto.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // 2. Comando /estado
    if (text.startsWith("/estado")) {
      if (!inscripcion) {
        await sendTelegramMessage(botToken, chatId, "No tenés inscripciones registradas todavía.");
        return jsonResponse(req, { ok: true });
      }
      const { data: docs } = await supabase
        .from("documentos")
        .select("nombre_documento, estado, motivo_observacion")
        .eq("inscripcion_id", inscripcion.id);

      const docsSummary = (docs ?? [])
        .map((d) => `• ${d.nombre_documento}: <b>${d.estado}</b>${d.motivo_observacion ? ` (${d.motivo_observacion})` : ""}`)
        .join("\n");

      await sendTelegramMessage(
        botToken,
        chatId,
        `📋 <b>Inscripción ${inscripcion.codigo_unico}</b>\nTipo: ${inscripcion.tipos_inscripcion?.nombre ?? "-"}\nEstado: <b>${inscripcion.estado}</b>\nSaldo pendiente: <b>$${inscripcion.saldo_pendiente}</b>\n\n<b>Documentación:</b>\n${docsSummary || "Sin requisitos."}`,
      );
      return jsonResponse(req, { ok: true });
    }

    // 3. Comando /subir
    if (text.startsWith("/subir")) {
      await sendTelegramMessage(
        botToken,
        chatId,
        "📎 Enviá directamente la <b>foto o PDF</b> aquí.\n• Si es un comprobante de transferencia, escribí <code>pago</code> en el comentario.\n• Si es un documento específico, podés indicar el código (ej. <code>dni_frente</code>, <code>ficha_medica</code>) o simplemente enviarlo para asociarlo al próximo documento pendiente.",
      );
      return jsonResponse(req, { ok: true });
    }

    // 4. Recepción de archivo (foto o documento PDF/imagen)
    const fileId = msg.document?.file_id ?? msg.photo?.[msg.photo.length - 1]?.file_id;
    if (fileId && inscripcion) {
      const { bytes, filePath } = await downloadTelegramFile(botToken, fileId);
      const ext = filePath.split(".").pop()?.toLowerCase() || "jpg";
      const mimeType = msg.document?.mime_type || (ext === "pdf" ? "application/pdf" : "image/jpeg");
      const isPago = caption.toLowerCase().includes("pago") || caption.toLowerCase().includes("comprobante");
      const bucket = isPago ? "comprobantes" : "documentos";
      const storagePath = `${inscripto.id}/${inscripcion.id}/tg-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from(bucket)
        .upload(storagePath, bytes, { contentType: mimeType, upsert: true });

      if (upErr) {
        await sendTelegramMessage(botToken, chatId, "❌ No pudimos guardar el archivo. Intentá nuevamente.");
        return jsonResponse(req, { ok: false, error: upErr.message }, 500);
      }

      if (isPago) {
        await supabase.from("pagos").insert({
          inscripcion_id: inscripcion.id,
          monto: Math.max(Number(inscripcion.saldo_pendiente) || 1, 1),
          metodo: "transferencia",
          estado: "en_revision",
          comprobante_path: storagePath,
          origen_canal: "telegram",
        });

        await supabase.from("historial_comunicaciones").insert({
          inscripto_id: inscripto.id,
          inscripcion_id: inscripcion.id,
          canal: "telegram",
          direccion: "entrante",
          tipo_evento: "pago_informado",
          asunto: "Comprobante recibido por Telegram",
          contenido: caption || "Archivo de comprobante recibido por Telegram.",
          metadata: { storage_path: storagePath, bucket, telegram_message_id: msg.message_id },
        });

        await sendTelegramMessage(
          botToken,
          chatId,
          "✅ Comprobante recibido y enviado a conciliación. Te avisaremos apenas sea verificado.",
        );
      } else {
        // Asociar al documento pendiente/observado coincidente o el primero pendiente
        const { data: pendingDocs } = await supabase
          .from("documentos")
          .select("*")
          .eq("inscripcion_id", inscripcion.id)
          .in("estado", ["observado", "rechazado", "pendiente"])
          .order("created_at");

        const targetDoc =
          pendingDocs?.find((d) => caption && d.codigo_documento.toLowerCase() === caption.toLowerCase()) ??
          pendingDocs?.[0];

        if (targetDoc) {
          await supabase
            .from("documentos")
            .update({
              storage_path: storagePath,
              nombre_archivo: msg.document?.file_name ?? `telegram.${ext}`,
              mime_type: mimeType,
              tamano_bytes: bytes.byteLength,
              estado: "en_revision",
              motivo_observacion: null,
              origen_canal: "telegram",
            })
            .eq("id", targetDoc.id);
        }

        await supabase.from("historial_comunicaciones").insert({
          inscripto_id: inscripto.id,
          inscripcion_id: inscripcion.id,
          canal: "telegram",
          direccion: "entrante",
          tipo_evento: "doc_subido",
          asunto: `Documento recibido por Telegram${targetDoc ? `: ${targetDoc.nombre_documento}` : ""}`,
          contenido: caption || "Archivo documental recibido vía Telegram.",
          metadata: { storage_path: storagePath, bucket, documento_id: targetDoc?.id ?? null },
        });

        await sendTelegramMessage(
          botToken,
          chatId,
          `✅ Recibimos tu archivo${targetDoc ? ` para <b>${targetDoc.nombre_documento}</b>` : ""}. Quedó en revisión.`,
        );
      }
      return jsonResponse(req, { ok: true });
    }

    // 5. Mensaje de texto libre -> registrar en Bandeja Unificada
    if (text) {
      await supabase.from("historial_comunicaciones").insert({
        inscripto_id: inscripto.id,
        inscripcion_id: inscripcion?.id ?? null,
        canal: "telegram",
        direccion: "entrante",
        tipo_evento: "mensaje_libre",
        contenido: text,
        metadata: { telegram_message_id: msg.message_id, chat_id: chatId },
      });

      await sendTelegramMessage(
        botToken,
        chatId,
        "📩 Mensaje recibido. Un administrador lo verá en la bandeja unificada y te responderá por este medio.",
      );
    }

    return jsonResponse(req, { ok: true });
  } catch (err) {
    console.error("telegram-webhook error:", err);
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : "Error en webhook de Telegram" },
      500,
    );
  }
});
