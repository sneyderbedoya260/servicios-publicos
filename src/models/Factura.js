// Clase de dominio Factura. El valor y el estado se calculan en el servidor:
// no existe ningún setter público para ellos.
const { ErrorConflicto } = require('../utils/errores');

class Factura {
  #id = null;
  #consumoId;
  #servicioId;
  #clienteId;
  #periodo;
  #consumo;
  #unidad;
  #tarifa;
  #cargoFijo;
  #valorTotal;
  #estado = 'pendiente';
  #fechaEmision = null;
  #fechaVencimiento = null;
  #fechaPago = null;

  // Se construye a partir del consumo y del cálculo hecho por la estrategia de tarifa.
  constructor({ consumo, servicio, calculo }) {
    this.#consumoId = consumo.id;
    this.#servicioId = servicio.id;
    this.#clienteId = servicio.clienteId;
    this.#periodo = consumo.periodo;
    this.#consumo = consumo.cantidad;
    this.#unidad = servicio.unidad;
    this.#tarifa = calculo.tarifa;
    this.#cargoFijo = calculo.cargoFijo;
    this.#valorTotal = calculo.valorTotal;
  }

  static desdeFila(fila) {
    const factura = new Factura({
      consumo: { id: fila.consumo_id, periodo: fila.periodo, cantidad: Number(fila.consumo) },
      servicio: { id: fila.servicio_id, clienteId: fila.cliente_id, unidad: fila.unidad },
      calculo: { tarifa: Number(fila.tarifa), cargoFijo: Number(fila.cargo_fijo), valorTotal: Number(fila.valor_total) },
    });
    factura.#id = fila.id;
    factura.#estado = fila.estado;
    factura.#fechaEmision = fila.fecha_emision;
    factura.#fechaVencimiento = fila.fecha_vencimiento;
    factura.#fechaPago = fila.fecha_pago;
    return factura;
  }

  get id() { return this.#id; }
  get consumoId() { return this.#consumoId; }
  get servicioId() { return this.#servicioId; }
  get clienteId() { return this.#clienteId; }
  get periodo() { return this.#periodo; }
  get consumo() { return this.#consumo; }
  get unidad() { return this.#unidad; }
  get tarifa() { return this.#tarifa; }
  get cargoFijo() { return this.#cargoFijo; }
  get valorTotal() { return this.#valorTotal; }
  get estado() { return this.#estado; }

  // Única forma de cambiar el estado.
  marcarPagada() {
    if (this.#estado === 'pagada') {
      throw new ErrorConflicto('La factura ya está pagada');
    }
    this.#estado = 'pagada';
  }

  toJSON() {
    return {
      id: this.#id,
      consumoId: this.#consumoId,
      servicioId: this.#servicioId,
      clienteId: this.#clienteId,
      periodo: this.#periodo,
      consumo: this.#consumo,
      unidad: this.#unidad,
      tarifa: this.#tarifa,
      cargoFijo: this.#cargoFijo,
      valorTotal: this.#valorTotal,
      estado: this.#estado,
      fechaEmision: this.#fechaEmision,
      fechaVencimiento: this.#fechaVencimiento,
      fechaPago: this.#fechaPago,
    };
  }
}

module.exports = Factura;
