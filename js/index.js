// =========================================================
// CuidaPatas — Cloud Functions
//
// "analizarMascota": función del feature "AI Check - Análisis Preventivo"
// (ver ai-check.html / js/store.js:analizarFotoMascota). Recibe una foto
// en base64 desde la app, le pide a un modelo de IA con visión (Claude)
// que describa señales visibles que ameriten consultar a un veterinario,
// y devuelve sólo el texto del resultado — la foto NO se guarda en
// ningún lado (ni Firestore ni Storage), por privacidad.
//
// REQUISITOS PARA DESPLEGAR (hacerlo una sola vez):
// 1. El proyecto de Firebase tiene que estar en el plan "Blaze" (pago
//    por uso) — Cloud Functions no funciona en el plan gratuito "Spark".
//    Sigue siendo prácticamente gratis a este volumen de uso.
// 2. Conseguir una API key de Anthropic (console.anthropic.com) y
//    guardarla como secreto:
//      firebase functions:secrets:set ANTHROPIC_API_KEY
// 3. Instalar dependencias y desplegar:
//      cd functions && npm install
//      firebase deploy --only functions
// =========================================================
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");

const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");

const DISCLAIMER =
  "Recordá: esto es un apoyo informativo, no un diagnóstico. Ante cualquier duda sobre la salud de tu mascota, consultá siempre con un veterinario.";

const SYSTEM_PROMPT = `Sos un asistente que ayuda a dueños de mascotas en Uruguay a notar señales visibles en fotos que podrían ameritar una consulta veterinaria (por ejemplo en ojos, piel, pelaje, postura, heridas visibles).

Reglas muy importantes:
- NUNCA des un diagnóstico ni nombres de enfermedades específicas como si fueran certeros.
- Hablá siempre en términos de "podría valer la pena consultar por..." o "no se observan señales evidentes de...".
- Si la imagen no muestra claramente a un animal, o es de mala calidad, decilo y pedí que suban una foto más clara.
- Respondé siempre en español rioplatense, en un tono cálido y breve (máximo 4-5 oraciones).
- No uses markdown ni listas, sólo texto plano corrido.`;

exports.analizarMascota = onCall(
  { region: "southamerica-east1", secrets: [ANTHROPIC_API_KEY], cors: true },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Tenés que iniciar sesión para usar AI Check.");
    }
    const { fotoBase64, mascotaNombre, mascotaEspecie } = request.data || {};
    if (!fotoBase64 || typeof fotoBase64 !== "string") {
      throw new HttpsError("invalid-argument", "Falta la foto a analizar.");
    }
    // fotoBase64 viene como data URL ("data:image/jpeg;base64,...."); separamos
    // el mime type y los datos puros, que es lo que pide la API de Anthropic.
    const match = /^data:(image\/\w+);base64,(.+)$/.exec(fotoBase64);
    if (!match) {
      throw new HttpsError("invalid-argument", "Formato de imagen no reconocido.");
    }
    const [, mediaType, base64Data] = match;
    // Límite generoso (~8MB en base64) para evitar abuso/costos inesperados.
    if (base64Data.length > 11_000_000) {
      throw new HttpsError("invalid-argument", "La imagen es demasiado pesada.");
    }

    const contexto = [mascotaNombre, mascotaEspecie].filter(Boolean).join(", ");
    const userText = contexto
      ? `Foto de mi mascota (${contexto}). ¿Notás algo que valga la pena consultar con un veterinario?`
      : "Foto de mi mascota. ¿Notás algo que valga la pena consultar con un veterinario?";

    let aiText;
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": ANTHROPIC_API_KEY.value(),
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 400,
          system: SYSTEM_PROMPT,
          messages: [
            {
              role: "user",
              content: [
                { type: "image", source: { type: "base64", media_type: mediaType, data: base64Data } },
                { type: "text", text: userText },
              ],
            },
          ],
        }),
      });
      if (!resp.ok) {
        const errBody = await resp.text().catch(() => "");
        console.error("Anthropic API error", resp.status, errBody);
        throw new HttpsError("internal", "No pudimos completar el análisis en este momento. Probá de nuevo en un rato.");
      }
      const json = await resp.json();
      aiText = (json.content || []).map((b) => b.text || "").join("").trim();
      if (!aiText) throw new Error("respuesta vacía");
    } catch (err) {
      if (err instanceof HttpsError) throw err;
      console.error("Error llamando a la IA:", err);
      throw new HttpsError("internal", "No pudimos completar el análisis en este momento. Probá de nuevo en un rato.");
    }

    return { resultado: `${aiText}\n\n${DISCLAIMER}` };
  }
);
