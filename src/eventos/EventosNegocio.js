// Patrón Observador: este es el SUJETO.
// Guarda la lista de observadores suscritos y, cuando pasa algo importante en el negocio
// (se registra un consumo, se genera o se paga una factura, se registra o responde una PQRS),
// les avisa a todos llamando a su método actualizar(evento, datos).
// Relación uno a muchos: los services solo "notifican" y no saben qué hace cada observador,
// así que se pueden agregar observadores nuevos (por ejemplo, enviar un correo) sin tocar los services.
//
// También es un Singleton: hay una sola instancia, para que todos los services avisen al mismo sujeto.
class EventosNegocio {
  static #instancia = null;

  #observadores = [];

  static obtenerInstancia() {
    if (!EventosNegocio.#instancia) {
      EventosNegocio.#instancia = new EventosNegocio();
    }
    return EventosNegocio.#instancia;
  }

  suscribir(observador) {
    if (!observador || typeof observador.actualizar !== 'function') {
      throw new Error('El observador debe tener un método actualizar(evento, datos)');
    }
    this.#observadores.push(observador);
  }

  desuscribir(observador) {
    this.#observadores = this.#observadores.filter((o) => o !== observador);
  }

  // Avisa a cada observador. Si uno falla, se registra el error y se sigue con los demás:
  // la operación principal (que ya quedó guardada) nunca se cae por un observador.
  async notificar(evento, datos) {
    for (const observador of this.#observadores) {
      try {
        await observador.actualizar(evento, datos);
      } catch (err) {
        console.error(`[eventos] El observador ${observador.constructor.name} falló con "${evento}": ${err.message}`);
      }
    }
  }
}

module.exports = EventosNegocio;
