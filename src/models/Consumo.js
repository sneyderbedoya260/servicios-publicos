// Clase de dominio Consumo (lectura periódica de un servicio).
// Los datos de clima vienen de la API externa, no de lo que envíe el cliente.
const validar = require('../utils/validaciones');
const { ErrorValidacion } = require('../utils/errores');

class Consumo {
  #id = null;
  #servicioId;
  #periodo;
  #fechaLectura;
  #cantidad;
  #clima = { temperaturaPromedio: null, precipitacionTotal: null, fuente: null };
  #fechaRegistro = null;

  constructor({ servicioId, periodo, fechaLectura, cantidad }) {
    this.servicioId = servicioId;
    this.periodo = periodo;
    this.fechaLectura = fechaLectura;
    this.cantidad = cantidad;
  }

  static desdeFila(fila) {
    const consumo = new Consumo({
      servicioId: fila.servicio_id,
      periodo: fila.periodo,
      fechaLectura: fila.fecha_lectura,
      cantidad: Number(fila.cantidad),
    });
    consumo.#id = fila.id;
    consumo.#clima = {
      temperaturaPromedio: fila.temperatura_promedio === null ? null : Number(fila.temperatura_promedio),
      precipitacionTotal: fila.precipitacion_total === null ? null : Number(fila.precipitacion_total),
      fuente: fila.fuente_clima,
    };
    consumo.#fechaRegistro = fila.fecha_registro;
    return consumo;
  }

  get id() { return this.#id; }
  get fechaRegistro() { return this.#fechaRegistro; }

  get servicioId() { return this.#servicioId; }
  set servicioId(valor) { this.#servicioId = validar.idPositivo(valor, 'servicioId'); }

  get periodo() { return this.#periodo; }
  set periodo(valor) { this.#periodo = validar.periodo(valor); }

  get fechaLectura() { return this.#fechaLectura; }
  set fechaLectura(valor) {
    // La base de datos devuelve objetos Date; desde la API llega texto AAAA-MM-DD.
    const texto = valor instanceof Date ? valor.toISOString().slice(0, 10) : valor;
    const fecha = validar.fechaNoFutura(texto, 'fechaLectura');
    if (this.#periodo && fecha < `${this.#periodo}-01`) {
      throw new ErrorValidacion('fechaLectura', 'La fecha de lectura no puede ser anterior al inicio del periodo');
    }
    this.#fechaLectura = fecha;
  }

  get cantidad() { return this.#cantidad; }
  set cantidad(valor) { this.#cantidad = validar.numeroPositivo(valor, 'cantidad', 9999999); }

  get clima() { return { ...this.#clima }; }
  // Solo el service asigna el dato traído por la API externa.
  asignarClima({ temperaturaPromedio = null, precipitacionTotal = null, fuente = null } = {}) {
    this.#clima = { temperaturaPromedio, precipitacionTotal, fuente };
  }

  toJSON() {
    return {
      id: this.#id,
      servicioId: this.#servicioId,
      periodo: this.#periodo,
      fechaLectura: this.#fechaLectura,
      cantidad: this.#cantidad,
      clima: this.#clima,
      fechaRegistro: this.#fechaRegistro,
    };
  }
}

module.exports = Consumo;
