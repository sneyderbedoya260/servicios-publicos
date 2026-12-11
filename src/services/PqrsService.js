// Reglas de negocio de PQRS.
const Pqrs = require('../models/Pqrs');
const PqrsRepository = require('../repositories/PqrsRepository');
const ClienteRepository = require('../repositories/ClienteRepository');
const validar = require('../utils/validaciones');
const eventos = require('../eventos'); // patrón Observador (sujeto)
const { ErrorNoEncontrado, ErrorValidacion, ErrorConflicto } = require('../utils/errores');

class PqrsService {
  #pqrs = new PqrsRepository();
  #clientes = new ClienteRepository();

  async listar() {
    return this.#pqrs.listar();
  }

  async obtener(id) {
    const pqrs = await this.#pqrs.buscarPorId(validar.idPositivo(id, 'id'));
    if (!pqrs) throw new ErrorNoEncontrado('La PQRS no existe');
    return pqrs;
  }

  async #validarCliente(clienteId) {
    if (!(await this.#clientes.buscarActivoPorId(clienteId))) {
      throw new ErrorValidacion('clienteId', 'El cliente indicado no existe o fue eliminado');
    }
  }

  // Siempre nace "abierta": el estado del cuerpo se ignora.
  async crear(cuerpo = {}, usuario = null) {
    const pqrs = new Pqrs({ clienteId: cuerpo.clienteId, tipo: cuerpo.tipo, asunto: cuerpo.asunto, descripcion: cuerpo.descripcion });
    await this.#validarCliente(pqrs.clienteId);
    const creada = await this.#pqrs.crear(pqrs);
    await eventos.notificar('pqrs.registrada', { cuenta: usuario?.correo, pqrs: creada });
    return creada;
  }

  async actualizar(id, cuerpo = {}) {
    const actual = await this.obtener(id);
    actual.verificarEditable();
    const pqrs = new Pqrs({
      clienteId: cuerpo.clienteId === undefined ? actual.clienteId : cuerpo.clienteId,
      tipo: cuerpo.tipo === undefined ? actual.tipo : cuerpo.tipo,
      asunto: cuerpo.asunto === undefined ? actual.asunto : cuerpo.asunto,
      descripcion: cuerpo.descripcion === undefined ? actual.descripcion : cuerpo.descripcion,
    });
    await this.#validarCliente(pqrs.clienteId);
    const guardada = await this.#pqrs.actualizar(actual.id, pqrs);
    if (!guardada) throw new ErrorConflicto('La PQRS ya fue respondida y no se puede modificar');
    return guardada;
  }

  // Pasa a "respondida" solo al registrar una respuesta.
  async responder(id, cuerpo = {}, usuario = null) {
    const pqrs = await this.obtener(id);
    pqrs.responder(cuerpo.respuesta);
    const guardada = await this.#pqrs.guardarRespuesta(pqrs);
    if (!guardada) throw new ErrorConflicto('La PQRS ya fue respondida');
    await eventos.notificar('pqrs.respondida', { cuenta: usuario?.correo, pqrs: guardada });
    return guardada;
  }

  async eliminar(id) {
    const pqrs = await this.obtener(id);
    await this.#pqrs.eliminar(pqrs.id);
  }
}

module.exports = PqrsService;
