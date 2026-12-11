// Clase de dominio ServicioContratado (Acueducto, Energía o Gas).
const validar = require('../utils/validaciones');
const { ErrorValidacion } = require('../utils/errores');

class ServicioContratado {
  #id = null;
  #clienteId;
  #tipo;
  #numeroMedidor;
  #activo = true;
  #fechaInicio = null;

  constructor({ clienteId, tipo, numeroMedidor, activo = true }) {
    this.clienteId = clienteId;
    this.tipo = tipo;
    this.numeroMedidor = numeroMedidor;
    this.activo = activo;
  }

  static desdeFila(fila) {
    const servicio = new ServicioContratado({
      clienteId: fila.cliente_id,
      tipo: fila.tipo,
      numeroMedidor: fila.numero_medidor,
      activo: fila.estado === 1,
    });
    servicio.#id = fila.id;
    servicio.#fechaInicio = fila.fecha_inicio;
    return servicio;
  }

  get id() { return this.#id; }
  get fechaInicio() { return this.#fechaInicio; }

  get clienteId() { return this.#clienteId; }
  set clienteId(valor) { this.#clienteId = validar.idPositivo(valor, 'clienteId'); }

  get tipo() { return this.#tipo; }
  set tipo(valor) { this.#tipo = validar.tipoServicio(valor); }

  get numeroMedidor() { return this.#numeroMedidor; }
  set numeroMedidor(valor) {
    const texto = validar.textoObligatorio(valor === undefined || valor === null ? valor : String(valor), 'numeroMedidor', 30);
    if (!/^[A-Za-z0-9-]+$/.test(texto)) {
      throw new ErrorValidacion('numeroMedidor', 'El número de medidor solo puede tener letras, números y guiones');
    }
    this.#numeroMedidor = texto.toUpperCase();
  }

  get activo() { return this.#activo; }
  set activo(valor) {
    if (typeof valor !== 'boolean') {
      throw new ErrorValidacion('activo', 'El campo activo debe ser true o false');
    }
    this.#activo = valor;
  }

  // Unidad de medida según el tipo de servicio
  get unidad() {
    return this.#tipo === 'Energía' ? 'kWh' : 'm³';
  }

  toJSON() {
    return {
      id: this.#id,
      clienteId: this.#clienteId,
      tipo: this.#tipo,
      numeroMedidor: this.#numeroMedidor,
      unidad: this.unidad,
      activo: this.#activo,
      fechaInicio: this.#fechaInicio,
    };
  }
}

module.exports = ServicioContratado;
