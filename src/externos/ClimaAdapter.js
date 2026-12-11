// Patrón Adapter: convierte las respuestas de la API REST gratuita Open-Meteo
// (geocodificación + histórico diario) al formato propio del dominio:
// { temperaturaPromedio, precipitacionTotal, fuente }.
// Las llamadas van decoradas (tiempos y reintentos) y protegidas por un Circuit Breaker.
const env = require('../config/env');
const CircuitBreaker = require('./CircuitBreaker');
const { conRegistroDeTiempo, conReintentos } = require('./decoradores');

async function pedirJson(url) {
  const respuesta = await fetch(url, { signal: AbortSignal.timeout(env.climaTimeoutMs) });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || datos.error) {
    const err = new Error(`Open-Meteo respondió ${respuesta.status}: ${datos.reason || 'sin detalle'}`);
    // Un 400 es un error de datos: reintentar no sirve.
    if (respuesta.status === 400) err.noReintentar = true;
    throw err;
  }
  return datos;
}

const pedirJsonDecorado = conRegistroDeTiempo('open-meteo', conReintentos(pedirJson, { intentos: 2, esperaMs: 300 }));

class ClimaAdapter {
  static #instancia = null;
  #breaker = new CircuitBreaker('Open-Meteo', { umbralFallas: 3, tiempoAbiertoMs: 60000 });
  #coordenadas = new Map(); // caché sencilla de ciudades ya consultadas

  // Una sola instancia compartida, para que el Circuit Breaker recuerde las fallas.
  static obtenerInstancia() {
    if (!ClimaAdapter.#instancia) ClimaAdapter.#instancia = new ClimaAdapter();
    return ClimaAdapter.#instancia;
  }

  async #coordenadasDe(ciudad) {
    const clave = ciudad.trim().toLowerCase();
    if (this.#coordenadas.has(clave)) return this.#coordenadas.get(clave);

    const url = new URL(env.geocodingApiUrl);
    url.searchParams.set('name', ciudad.trim());
    url.searchParams.set('count', '1');
    url.searchParams.set('language', 'es');
    url.searchParams.set('countryCode', 'CO');
    const datos = await pedirJsonDecorado(url.toString());
    if (!datos.results || datos.results.length === 0) {
      const err = new Error(`No se encontró la ciudad "${ciudad}" en Open-Meteo`);
      err.noReintentar = true;
      throw err;
    }
    const { latitude, longitude, name } = datos.results[0];
    const coordenadas = { latitud: latitude, longitud: longitude, nombre: name };
    this.#coordenadas.set(clave, coordenadas);
    return coordenadas;
  }

  // Clima del periodo AAAA-MM (desde el día 1 hasta el fin de mes o hasta hoy).
  async climaDelPeriodo(ciudad, periodo, hoy) {
    return this.#breaker.ejecutar(async () => {
      const { latitud, longitud, nombre } = await this.#coordenadasDe(ciudad);
      const [anio, mes] = periodo.split('-').map(Number);
      const inicio = `${periodo}-01`;
      const ultimoDia = new Date(Date.UTC(anio, mes, 0)).toISOString().slice(0, 10);
      const fin = ultimoDia < hoy ? ultimoDia : hoy;

      const url = new URL(env.climaApiUrl);
      url.searchParams.set('latitude', String(latitud));
      url.searchParams.set('longitude', String(longitud));
      url.searchParams.set('start_date', inicio);
      url.searchParams.set('end_date', fin);
      url.searchParams.set('daily', 'temperature_2m_mean,precipitation_sum');
      url.searchParams.set('timezone', 'America/Bogota');
      const datos = await pedirJsonDecorado(url.toString());

      // Adaptación: de arreglos diarios a dos números del periodo.
      const temperaturas = (datos.daily?.temperature_2m_mean || []).filter((v) => typeof v === 'number');
      const lluvias = (datos.daily?.precipitation_sum || []).filter((v) => typeof v === 'number');
      if (temperaturas.length === 0) throw new Error('Open-Meteo no devolvió temperaturas para el periodo');
      const promedio = temperaturas.reduce((a, b) => a + b, 0) / temperaturas.length;
      const total = lluvias.reduce((a, b) => a + b, 0);
      return {
        temperaturaPromedio: Math.round(promedio * 100) / 100,
        precipitacionTotal: Math.round(total * 100) / 100,
        fuente: `Open-Meteo (${nombre}, ${inicio} a ${fin})`.slice(0, 80),
      };
    });
  }
}

module.exports = ClimaAdapter;
