// Edge function: OCR de comprobante de transferencia con Lovable AI
// Recibe { imageUrl } o { imageBase64 } y devuelve datos estructurados del pago.

import { getCorsHeaders, jsonResponse } from "../_shared/cors.ts";

interface OcrRequest {
  imageUrl?: string;
  imageBase64?: string; // data URL or raw base64
}

const MAX_BASE64_LENGTH = 14_000_000;

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return jsonResponse(req, { error: "LOVABLE_API_KEY no configurada" }, 503);
    }

    const body = (await req.json()) as OcrRequest;
    if (!body.imageUrl && !body.imageBase64) {
      return jsonResponse(req, { error: "Falta imageUrl o imageBase64" }, 400);
    }

    let imageContent: { type: "image_url"; image_url: { url: string } };
    if (body.imageUrl) {
      if (!isSafeHttpsUrl(body.imageUrl)) {
        return jsonResponse(req, { error: "imageUrl debe usar HTTPS válido" }, 400);
      }
      imageContent = { type: "image_url", image_url: { url: body.imageUrl } };
    } else {
      if (body.imageBase64!.length > MAX_BASE64_LENGTH) {
        return jsonResponse(req, { error: "La imagen supera el tamaño máximo permitido" }, 413);
      }
      const dataUrl = body.imageBase64!.startsWith("data:")
        ? body.imageBase64!
        : `data:image/jpeg;base64,${body.imageBase64}`;
      imageContent = { type: "image_url", image_url: { url: dataUrl } };
    }

    const aiResponse = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content:
                "Sos un asistente que extrae datos de comprobantes de transferencias bancarias o billeteras virtuales argentinas. Devolvés solo los datos visibles. Si un campo no está claro, dejalo en null.",
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Extraé los datos de este comprobante de pago.",
                },
                imageContent,
              ],
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "extraer_datos_comprobante",
                description: "Devuelve los datos del comprobante de pago.",
                parameters: {
                  type: "object",
                  properties: {
                    monto: { type: ["number", "null"] },
                    pagador: { type: ["string", "null"] },
                    nro_transaccion: { type: ["string", "null"] },
                    banco: { type: ["string", "null"] },
                    cuenta: { type: ["string", "null"] },
                    fecha: { type: ["string", "null"] },
                    confianza: { type: "string", enum: ["alta", "media", "baja"] },
                  },
                  required: ["confianza"],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: {
            type: "function",
            function: { name: "extraer_datos_comprobante" },
          },
        }),
      },
    );

    if (aiResponse.status === 429) {
      return jsonResponse(req, { error: "Demasiadas solicitudes. Probá de nuevo en unos segundos." }, 429);
    }
    if (aiResponse.status === 402) {
      return jsonResponse(req, { error: "Sin créditos de IA disponibles." }, 402);
    }
    if (!aiResponse.ok) {
      const t = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, t);
      return jsonResponse(req, { error: "Error del modelo de IA" }, 502);
    }

    const json = await aiResponse.json();
    const toolCall = json.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!toolCall) {
      return jsonResponse(req, { error: "El modelo no devolvió datos estructurados" }, 502);
    }
    const datos = JSON.parse(toolCall);
    return jsonResponse(req, { datos }, 200);
  } catch (e) {
    console.error("ocr-comprobante error:", e);
    return jsonResponse(
      req,
      { error: e instanceof Error ? e.message : "Error desconocido" },
      500,
    );
  }
});
