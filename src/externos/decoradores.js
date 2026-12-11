// Patrón Decorator: envuelve una función asíncrona para añadirle comportamiento
// (registro de tiempos y reintentos) sin modificar la función original.

function conRegistroDeTiempo(nombre, funcion) {
  return async function decorada(...args) {
    const inicio = Date.now();
    try {
      const resultado = await funcion(...args);
      console.log(`[${nombre}] respondió en ${Date.now() - inicio} ms`);
      return resultado;
    } catch (err) {
      console.warn(`[${nombre}] falló en ${Date.now() - inicio} ms: ${err.message}`);
      throw err;
    }
  };
}

function conReintentos(funcion, { intentos = 2, esperaMs = 300 } = {}) {
  return async function decorada(...args) {
    let ultimoError;
    for (let intento = 1; intento <= intentos; intento += 1) {
      try {
        return await funcion(...args);
      } catch (err) {
        ultimoError = err;
        // No se reintenta si el error es de datos (por ejemplo, ciudad no encontrada)
        // ni si se agotó el tiempo de espera: reintentar solo duplicaría la demora.
        const tiempoAgotado = err.name === 'TimeoutError' || err.name === 'AbortError';
        if (err.noReintentar || tiempoAgotado || intento === intentos) break;
        await new Promise((resolver) => setTimeout(resolver, esperaMs));
      }
    }
    throw ultimoError;
  };
}

module.exports = { conRegistroDeTiempo, conReintentos };
