// Edge function: OCR de comprobante de transferencia con Lovable AI
// Recibe { imageUrl } o { imageBase64 } y devuelve datos estructurados del pago.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface OcrRequest {
  imageUrl?: string;
  imageBase64?: string; // data URL or raw base64
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({ error: "LOVABLE_API_KEY no configurada" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const body = (await req.json()) as OcrRequest;
    if (!body.imageUrl && !body.imageBase64) {
      return new Response(
        JSON.stringify({ error: "Falta imageUrl o imageBase64" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Build the image content for the model
    let imageContent: { type: "image_url"; image_url: { url: string } };
    if (body.imageUrl) {
      imageContent = { type: "image_url", image_url: { url: body.imageUrl } };
    } else {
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
                "Sos un asistente que extrae datos de comprobantes de transferencias bancarias argentinas. Devolvés solo los datos visibles. Si un campo no está claro, dejalo en null.",
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Extraé los datos de este comprobante de transferencia.",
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
                    monto: {
                      type: ["number", "null"],
                      description: "Monto pagado en pesos argentinos.",
                    },
                    pagador: {
                      type: ["string", "null"],
                      description: "Nombre del titular que realizó el pago.",
                    },
                    nro_transaccion: {
                      type: ["string", "null"],
                      description:
                        "Número de operación / transacción / comprobante.",
                    },
                    banco: {
                      type: ["string", "null"],
                      description: "Banco emisor / receptor.",
                    },
                    cuenta: {
                      type: ["string", "null"],
                      description: "CBU, alias o número de cuenta destino.",
                    },
                    fecha: {
                      type: ["string", "null"],
                      description: "Fecha del pago en formato YYYY-MM-DD.",
                    },
                    confianza: {
                      type: "string",
                      enum: ["alta", "media", "baja"],
                      description:
                        "Qué tan confiable es la lectura del comprobante.",
                    },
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
      return new Response(
        JSON.stringify({
          error: "Demasiadas solicitudes. Probá de nuevo en unos segundos.",
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (aiResponse.status === 402) {
      return new Response(
        JSON.stringify({
          error: "Sin créditos de IA. Recargá en Settings > Workspace > Usage.",
        }),
        { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (!aiResponse.ok) {
      const t = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, t);
      return new Response(
        JSON.stringify({ error: "Error del modelo de IA" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const json = await aiResponse.json();
    const toolCall =
      json.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!toolCall) {
      return new Response(
        JSON.stringify({ error: "El modelo no devolvió datos estructurados" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const datos = JSON.parse(toolCall);
    return new Response(JSON.stringify({ datos }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ocr-comprobante error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Error desconocido",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
