// Clase de dominio PQRS. Nace "abierta" y pasa a "respondida" solo al registrar una respuesta.
const validar = require('../utils/validaciones');
const { ErrorConflicto } = require('../utils/errores');

class Pqrs {
  #id = null;
  #clienteId;
  #tipo;
  #asunto;
  #descripcion;
  #estado = 'abierta';
  #respuesta = null;
  #fechaCreacion = null;
  #fechaRespuesta = null;

  constructor({ clienteId, tipo, asunto, descripcion }) {
    this.clienteId = clienteId;
    this.tipo = tipo;
    this.asunto = asunto;
    this.descripcion = descripcion;
  }

  static desdeFila(fila) {
    const pqrs = new Pqrs({ clienteId: fila.cliente_id, tipo: fila.tipo, asunto: fila.asunto, descripcion: fila.descripcion });
    pqrs.#id = fila.id;
    pqrs.#estado = fila.estado;
    pqrs.#respuesta = fila.respuesta;
    pqrs.#fechaCreacion = fila.fecha_creacion;
    pqrs.#fechaRespuesta = fila.fecha_respuesta;
    return pqrs;
  }

  get id() { return this.#id; }
  get estado() { return this.#estado; }
  get respuesta() { return this.#respuesta; }

  get clienteId() { return this.#clienteId; }
  set clienteId(valor) { this.#clienteId = validar.idPositivo(valor, 'clienteId'); }

  get tipo() { return this.#tipo; }
  set tipo(valor) { this.#tipo = validar.tipoPqrs(valor); }

  get asunto() { return this.#asunto; }
  set asunto(valor) { this.#asunto = validar.textoObligatorio(valor, 'asunto', 120); }

  get descripcion() { return this.#descripcion; }
  set descripcion(valor) { this.#descripcion = validar.textoObligatorio(valor, 'descripcion', 1000); }

  // Solo se puede editar mientras está abierta.
  verificarEditable() {
    if (this.#estado !== 'abierta') {
      throw new ErrorConflicto('La PQRS ya fue respondida y no se puede modificar');
    }
  }

  responder(texto) {
    this.verificarEditable();
    this.#respuesta = validar.textoObligatorio(texto, 'respuesta', 1000);
    this.#estado = 'respondida';
  }

  toJSON() {
    return {
      id: this.#id,
      clienteId: this.#clienteId,
      tipo: this.#tipo,
      asunto: this.#asunto,
      descripcion: this.#descripcion,
      estado: this.#estado,
      respuesta: this.#respuesta,
      fechaCreacion: this.#fechaCreacion,
      fechaRespuesta: this.#fechaRespuesta,
    };
  }
}

module.exports = Pqrs;
