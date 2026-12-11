// Construye los prompts con los datos reales y entrega el texto sugerido por IA.
// Si la IA falla (sin respuesta, cuota agotada, error), devuelve un texto fijo:
// el PDF se genera igual y la descarga nunca se detiene.
const GeminiAdapter = require('./GeminiAdapter');

const TEXTO_SIN_IA =
  'El texto sugerido por IA no está disponible en este momento (el servicio de IA no respondió o se agotó la cuota gratuita). ' +
  'Los datos del reporte son reales; solicite el análisis de nuevo más tarde.';

class IaService {
  #ia = new GeminiAdapter();

  // Historial de consumos: explicación de la tendencia (con el clima) y recomendación de ahorro.
  async explicarConsumos(cliente, servicios) {
    const datos = servicios.map((s) => ({
      servicio: s.tipo,
      unidad: s.unidad,
      consumos: s.consumos.map((c) => ({
        periodo: c.periodo,
        cantidad: c.cantidad,
        temperaturaPromedioC: c.clima?.temperaturaPromedio ?? null,
        precipitacionTotalMm: c.clima?.precipitacionTotal ?? null,
      })),
    }));
    const prompt = [
      'Eres analista de una empresa de servicios públicos domiciliarios (acueducto, energía y gas) en Colombia.',
      'Con los datos reales de consumo de un cliente, redacta en español dos párrafos cortos:',
      '1) Empieza con "Tendencia:" y explica en máximo 90 palabras cómo varió el consumo de cada servicio entre periodos,',
      'relacionándolo con la temperatura promedio y la lluvia del periodo cuando tenga sentido (más calor puede aumentar el uso',
      'de agua y de ventiladores; más lluvia puede reducir el riego). Si un dato de clima viene en null, escribe que no hay',
      'dato de clima para ese periodo (no escribas la palabra null) y no lo inventes.',
      '2) Empieza con "Recomendación de ahorro:" y da una recomendación concreta y práctica en máximo 50 palabras.',
      'No inventes cifras que no estén en los datos. Responde en texto plano, sin markdown, sin asteriscos ni símbolos de viñeta.',
      '',
      `Cliente: ${cliente.nombre}. Ciudad: ${cliente.ciudad}.`,
      `Datos (JSON): ${JSON.stringify(datos)}`,
    ].join('\n');

    try {
      return { texto: await this.#ia.generarTexto(prompt), generadoPorIa: true };
    } catch (err) {
      console.error('[ia] No se pudo generar la explicación de consumos:', err.message);
      return { texto: TEXTO_SIN_IA, generadoPorIa: false };
    }
  }

  // PQRS abiertas: un borrador de respuesta por cada una (una sola llamada para cuidar la cuota).
  // Devuelve un Map id -> { texto, generadoPorIa }.
  async borradoresPqrs(pqrsAbiertas) {
    const resultado = new Map();
    if (pqrsAbiertas.length === 0) return resultado;

    const lote = pqrsAbiertas.slice(0, 15);
    const prompt = [
      'Eres funcionario de atención al cliente de una empresa de servicios públicos domiciliarios (acueducto, energía y gas) en Colombia.',
      'Para cada PQRS abierta de la lista, redacta un borrador de respuesta formal, empático y concreto, de máximo 80 palabras,',
      'dirigido al cliente por su nombre, que reconozca el caso y explique los siguientes pasos.',
      'No prometas compensaciones, descuentos ni fechas exactas. Un funcionario lo revisará antes de enviarlo.',
      'Responde SOLO con un arreglo JSON de la forma [{"id": número, "borrador": "texto"}], sin markdown.',
      '',
      `PQRS abiertas (JSON): ${JSON.stringify(
        lote.map((p) => ({ id: p.id, cliente: p.clienteNombre, tipo: p.tipo, asunto: p.asunto, descripcion: p.descripcion })),
      )}`,
    ].join('\n');

    try {
      const respuesta = await this.#ia.generarJson(prompt);
      const lista = Array.isArray(respuesta) ? respuesta : respuesta.borradores || [];
      lista.forEach((item) => {
        if (item && Number.isInteger(Number(item.id)) && typeof item.borrador === 'string' && item.borrador.trim()) {
          resultado.set(Number(item.id), { texto: item.borrador.trim(), generadoPorIa: true });
        }
      });
    } catch (err) {
      console.error('[ia] No se pudieron generar los borradores de PQRS:', err.message);
    }

    // Las que no recibieron borrador quedan con el texto fijo.
    pqrsAbiertas.forEach((p) => {
      if (!resultado.has(p.id)) resultado.set(p.id, { texto: TEXTO_SIN_IA, generadoPorIa: false });
    });
    return resultado;
  }
}

module.exports = IaService;
