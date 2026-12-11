// Cliente HTTP hacia el microservicio de servicios públicos.
// Reportes NO se conecta a ninguna base de datos: pide los datos por HTTPS reenviando el token del usuario.
const env = require('../config/env');
const {
  ErrorServicioExterno,
  ErrorNoAutorizado,
  ErrorNoEncontrado,
  ErrorValidacion,
} = require('../utils/errores');

class ServiciosApiClient {
  async #get(ruta, token) {
    let respuesta;
    try {
      respuesta = await fetch(`${env.serviciosApiUrl}${ruta}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(env.serviciosTimeoutMs),
      });
    } catch (err) {
      console.error(`[servicios] Sin respuesta en GET ${ruta}: ${err.message}`);
      throw new ErrorServicioExterno('El microservicio de servicios públicos no responde. Intente de nuevo en un momento.', 503);
    }

    let cuerpo;
    try {
      cuerpo = await respuesta.json();
    } catch (err) {
      console.error(`[servicios] Respuesta no JSON en GET ${ruta} (${respuesta.status})`);
      throw new ErrorServicioExterno('El microservicio de servicios públicos devolvió una respuesta inválida', 502);
    }

    if (respuesta.ok) return cuerpo;
    if (respuesta.status === 401) throw new ErrorNoAutorizado(cuerpo.error || 'No tiene una sesión válida');
    if (respuesta.status === 404) throw new ErrorNoEncontrado(cuerpo.error || 'Registro no encontrado');
    if (respuesta.status === 400) throw new ErrorValidacion(cuerpo.campo || null, cuerpo.error || 'Datos inválidos');
    console.error(`[servicios] GET ${ruta} respondió ${respuesta.status}: ${cuerpo.error}`);
    throw new ErrorServicioExterno('El microservicio de servicios públicos respondió con un error', 502);
  }

  obtenerFactura(id, token) {
    return this.#get(`/api/facturas/${id}`, token);
  }

  obtenerCliente(id, token) {
    return this.#get(`/api/clientes/${id}`, token);
  }

  listarClientes(token) {
    return this.#get('/api/clientes', token);
  }

  listarConsumosDeServicio(servicioId, token) {
    return this.#get(`/api/consumos/servicio/${servicioId}`, token);
  }

  listarPqrs(token) {
    return this.#get('/api/pqrs', token);
  }
}

module.exports = ServiciosApiClient;
