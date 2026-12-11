// Patrón Circuit Breaker: si la API externa falla varias veces seguidas, se "abre el circuito"
// y durante un tiempo no se le vuelve a llamar (se responde de inmediato con un error),
// así el registro de consumos no se demora esperando a un servicio caído.
class CircuitBreaker {
  #nombre;
  #umbralFallas;
  #tiempoAbiertoMs;
  #fallas = 0;
  #estado = 'CERRADO'; // CERRADO -> ABIERTO -> SEMIABIERTO
  #abiertoDesde = 0;

  constructor(nombre, { umbralFallas = 3, tiempoAbiertoMs = 60000 } = {}) {
    this.#nombre = nombre;
    this.#umbralFallas = umbralFallas;
    this.#tiempoAbiertoMs = tiempoAbiertoMs;
  }

  get estado() {
    return this.#estado;
  }

  async ejecutar(funcion) {
    if (this.#estado === 'ABIERTO') {
      if (Date.now() - this.#abiertoDesde < this.#tiempoAbiertoMs) {
        throw new Error(`Circuito ABIERTO para ${this.#nombre}: se omite la llamada`);
      }
      this.#estado = 'SEMIABIERTO'; // se permite una llamada de prueba
    }
    try {
      const resultado = await funcion();
      this.#fallas = 0;
      this.#estado = 'CERRADO';
      return resultado;
    } catch (err) {
      this.#fallas += 1;
      if (this.#estado === 'SEMIABIERTO' || this.#fallas >= this.#umbralFallas) {
        this.#estado = 'ABIERTO';
        this.#abiertoDesde = Date.now();
        console.warn(`[circuit-breaker] ${this.#nombre}: circuito ABIERTO tras ${this.#fallas} fallas`);
      }
      throw err;
    }
  }
}

module.exports = CircuitBreaker;
