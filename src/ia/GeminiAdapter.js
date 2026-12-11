// Patrón Adapter: traduce la petición/respuesta de la API de Google Gemini
// a algo simple para el dominio: generarTexto(prompt) -> string.
// La llamada va decorada con registro de tiempos y reintentos (patrón Decorator).
const env = require('../config/env');
const { conRegistroDeTiempo, conReintentos } = require('./decoradores');

async function llamarGemini(prompt, { json = false } = {}) {
  if (!env.ia.llave) throw new Error('Falta la variable de entorno IA_API_KEY');

  const respuesta = await fetch(`${env.ia.url}/models/${env.ia.modelo}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.ia.llave },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        // Los modelos Gemini 3 "piensan" antes de responder y esos tokens también cuentan
        // en el límite: se deja margen y se pide razonamiento bajo para que no corte el texto.
        maxOutputTokens: 8192,
        ...(env.ia.modelo.startsWith('gemini-3') ? { thinkingConfig: { thinkingLevel: 'low' } } : {}),
        ...(json ? { responseMimeType: 'application/json' } : {}),
      },
    }),
    signal: AbortSignal.timeout(env.ia.timeoutMs),
  });

  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const err = new Error(
      respuesta.status === 429
        ? 'Cuota de la API de IA agotada (429)'
        : `La API de IA respondió ${respuesta.status}: ${datos.error?.message || 'sin detalle'}`,
    );
    // Con cuota agotada o petición inválida no sirve reintentar.
    if (respuesta.status === 429 || respuesta.status === 400 || respuesta.status === 403) err.noReintentar = true;
    throw err;
  }

  // Conversión de la respuesta de Gemini a texto plano
  const texto = (datos.candidates?.[0]?.content?.parts || [])
    .filter((parte) => !parte.thought)
    .map((parte) => parte.text || '')
    .join('')
    .trim();
  if (!texto) throw new Error(`La API de IA no devolvió texto (${datos.candidates?.[0]?.finishReason || 'sin motivo'})`);
  return texto;
}

const llamarGeminiDecorado = conRegistroDeTiempo('gemini', conReintentos(llamarGemini, { intentos: 2, esperaMs: 800 }));

class GeminiAdapter {
  async generarTexto(prompt) {
    return llamarGeminiDecorado(prompt, { json: false });
  }

  // Pide un JSON y lo convierte en objeto.
  async generarJson(prompt) {
    const texto = await llamarGeminiDecorado(prompt, { json: true });
    const limpio = texto.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
    return JSON.parse(limpio);
  }
}

module.exports = GeminiAdapter;
