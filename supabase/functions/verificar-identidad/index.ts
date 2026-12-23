// Edge function: Constatación de persona e identidad con IA (Fail-Closed)
// Compara las imágenes del DNI (frente y dorso) con los datos personales ingresados.
// Nunca auto-aprueba si falta la API key, faltan imágenes o falla el modelo.

import { getCorsHeaders, jsonResponse } from "../_shared/cors.ts";

interface VerifyRequest {
  nombre: string;
  apellido: string;
  dni: string;
  fechaNacimiento: string;
  domicilio: string;
  localidad: string;
  provincia: string;
  pais: string;
  frenteBase64?: string;
  dorsoBase64?: string;
  frenteUrl?: string;
  dorsoUrl?: string;
}

const MAX_BASE64_LENGTH = 14_000_000; // ~10 MB en base64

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
      return jsonResponse(
        req,
        {
          constatado: false,
          requiereRevisionManual: true,
          score: 0,
          confianza: "baja",
          error: "Servicio de verificación IA no configurado (LOVABLE_API_KEY faltante).",
          resumenIa: "La verificación automática no está disponible; la documentación quedó pendiente de revisión manual.",
        },
        503,
      );
    }

    const body = (await req.json()) as VerifyRequest;

    if (!body.nombre?.trim() || !body.apellido?.trim() || !body.dni?.trim()) {
      return jsonResponse(
        req,
        { error: "Faltan datos obligatorios para la constatación." },
        400,
      );
    }

    const imageContents: { type: "image_url"; image_url: { url: string } }[] = [];

    if (body.frenteUrl) {
      if (!isSafeHttpsUrl(body.frenteUrl)) {
        return jsonResponse(req, { error: "URL de frente inválida." }, 400);
      }
      imageContents.push({ type: "image_url", image_url: { url: body.frenteUrl } });
    } else if (body.frenteBase64) {
      if (body.frenteBase64.length > MAX_BASE64_LENGTH) {
        return jsonResponse(req, { error: "La imagen del frente supera el límite permitido." }, 413);
      }
      const dataUrl = body.frenteBase64.startsWith("data:image/")
        ? body.frenteBase64
        : `data:image/jpeg;base64,${body.frenteBase64}`;
      imageContents.push({ type: "image_url", image_url: { url: dataUrl } });
    }

    if (body.dorsoUrl) {
      if (!isSafeHttpsUrl(body.dorsoUrl)) {
        return jsonResponse(req, { error: "URL de dorso inválida." }, 400);
      }
      imageContents.push({ type: "image_url", image_url: { url: body.dorsoUrl } });
    } else if (body.dorsoBase64) {
      if (body.dorsoBase64.length > MAX_BASE64_LENGTH) {
        return jsonResponse(req, { error: "La imagen del dorso supera el límite permitido." }, 413);
      }
      const dataUrl = body.dorsoBase64.startsWith("data:image/")
        ? body.dorsoBase64
        : `data:image/jpeg;base64,${body.dorsoBase64}`;
      imageContents.push({ type: "image_url", image_url: { url: dataUrl } });
    }

    if (imageContents.length < 2) {
      return jsonResponse(
        req,
        {
          constatado: false,
          requiereRevisionManual: true,
          score: 0,
          confianza: "baja",
          error: "Se requieren ambas imágenes del documento (frente y dorso).",
        },
        400,
      );
    }

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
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
              "Sos un oficial de verificación de identidad. Compará estrictamente el documento presentado (frente y dorso) contra los datos declarados. Si no son legibles o hay discrepancias, marcá constatado=false.",
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Constatar los siguientes datos declarados contra las imágenes del documento:\n- Nombre: ${body.nombre}\n- Apellido: ${body.apellido}\n- DNI: ${body.dni}\n- Fecha de nacimiento: ${body.fechaNacimiento || "No informada"}\n- Domicilio: ${body.domicilio || ""}, ${body.localidad || ""}, ${body.provincia || ""}, ${body.pais || ""}`,
              },
              ...imageContents,
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "dictaminar_constatacion_identidad",
              description: "Dictamina el resultado de la verificación de identidad.",
              parameters: {
                type: "object",
                properties: {
                  constatado: { type: "boolean" },
                  score: { type: "number" },
                  confianza: { type: "string", enum: ["alta", "media", "baja"] },
                  detalles: {
                    type: "object",
                    properties: {
                      dniCoincide: { type: "boolean" },
                      nombreCoincide: { type: "boolean" },
                      apellidoCoincide: { type: "boolean" },
                      fechaNacimientoCoincide: { type: "boolean" },
                      documentoValido: { type: "boolean" },
                      fotoVisible: { type: "boolean" },
                      legibilidadFrente: { type: "string", enum: ["alta", "media", "baja"] },
                      legibilidadDorso: { type: "string", enum: ["alta", "media", "baja"] },
                    },
                    required: ["dniCoincide", "nombreCoincide", "apellidoCoincide", "documentoValido"],
                  },
                  resumenIa: { type: "string" },
                },
                required: ["constatado", "score", "confianza", "detalles", "resumenIa"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: {
          type: "function",
          function: { name: "dictaminar_constatacion_identidad" },
        },
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errText);
      return jsonResponse(
        req,
        {
          constatado: false,
          requiereRevisionManual: true,
          score: 0,
          confianza: "baja",
          error: "Error al procesar la verificación con IA. Queda pendiente de revisión manual.",
        },
        502,
      );
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      return jsonResponse(
        req,
        {
          constatado: false,
          requiereRevisionManual: true,
          score: 0,
          confianza: "baja",
          error: "El motor de IA no devolvió un dictamen estructurado.",
        },
        502,
      );
    }

    const args = JSON.parse(toolCall.function.arguments);
    const codigoVerificacion = `ID-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    return jsonResponse(req, {
      ...args,
      requiereRevisionManual: !args.constatado || args.confianza !== "alta",
      codigoVerificacion,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("verificar-identidad error:", err);
    return jsonResponse(
      req,
      {
        constatado: false,
        requiereRevisionManual: true,
        score: 0,
        confianza: "baja",
        error: err instanceof Error ? err.message : "Error inesperado en verificación",
      },
      500,
    );
  }
});
