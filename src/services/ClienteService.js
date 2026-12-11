// Reglas de negocio de clientes y servicios contratados.
const Cliente = require('../models/Cliente');
const ServicioContratado = require('../models/ServicioContratado');
const ClienteRepository = require('../repositories/ClienteRepository');
const ServicioRepository = require('../repositories/ServicioRepository');
const validar = require('../utils/validaciones');
const { ErrorNoEncontrado, ErrorConflicto, ErrorValidacion } = require('../utils/errores');

class ClienteService {
  #clientes = new ClienteRepository();
  #servicios = new ServicioRepository();

  // Solo se toman los campos permitidos; estado e id nunca vienen del cliente.
  #desdeCuerpo(cuerpo = {}) {
    return new Cliente({
      documento: cuerpo.documento,
      nombre: cuerpo.nombre,
      direccion: cuerpo.direccion,
      ciudad: cuerpo.ciudad,
      telefono: cuerpo.telefono,
      correo: cuerpo.correo,
    });
  }

  async obtenerActivo(id) {
    const cliente = await this.#clientes.buscarActivoPorId(validar.idPositivo(id, 'id'));
    if (!cliente) throw new ErrorNoEncontrado('El cliente no existe o fue eliminado');
    return cliente;
  }

  async listar() {
    return this.#clientes.listarActivos();
  }

  async obtenerConServicios(id) {
    const cliente = await this.obtenerActivo(id);
    const servicios = await this.#servicios.listarPorCliente(cliente.id);
    return { ...cliente.toJSON(), servicios: servicios.map((s) => s.toJSON()) };
  }

  async crear(cuerpo, cuentaId) {
    const cliente = this.#desdeCuerpo(cuerpo);
    cliente.cuentaId = cuentaId; // la cuenta que lo registró (sale del JWT)
    if (await this.#clientes.existeDocumentoActivo(cliente.documento)) {
      throw new ErrorConflicto('Ya existe un cliente activo con ese documento');
    }
    return this.#clientes.crear(cliente);
  }

  async actualizar(id, cuerpo) {
    const actual = await this.obtenerActivo(id);
    const cliente = this.#desdeCuerpo(cuerpo);
    if (await this.#clientes.existeDocumentoActivo(cliente.documento, actual.id)) {
      throw new ErrorConflicto('Ya existe otro cliente activo con ese documento');
    }
    return this.#clientes.actualizar(actual.id, cliente);
  }

  async eliminar(id) {
    const cliente = await this.obtenerActivo(id);
    await this.#clientes.eliminarLogico(cliente.id);
  }

  // ---------- Servicios contratados ----------

  async listarServicios() {
    return this.#servicios.listar();
  }

  async listarServiciosDeCliente(clienteId) {
    const cliente = await this.obtenerActivo(clienteId);
    return this.#servicios.listarPorCliente(cliente.id);
  }

  async obtenerServicio(id) {
    const servicio = await this.#servicios.buscarPorId(validar.idPositivo(id, 'id'));
    if (!servicio) throw new ErrorNoEncontrado('El servicio contratado no existe');
    return servicio;
  }

  async crearServicio(cuerpo = {}) {
    const servicio = new ServicioContratado({
      clienteId: cuerpo.clienteId,
      tipo: cuerpo.tipo,
      numeroMedidor: cuerpo.numeroMedidor,
      activo: cuerpo.activo === undefined ? true : cuerpo.activo,
    });
    if (!(await this.#clientes.buscarActivoPorId(servicio.clienteId))) {
      throw new ErrorValidacion('clienteId', 'El cliente indicado no existe o fue eliminado');
    }
    if (servicio.activo && (await this.#servicios.existeActivoDelTipo(servicio.clienteId, servicio.tipo))) {
      throw new ErrorConflicto(`El cliente ya tiene un servicio activo de ${servicio.tipo}`);
    }
    return this.#servicios.crear(servicio);
  }

  async actualizarServicio(id, cuerpo = {}) {
    const actual = await this.obtenerServicio(id);
    // El cliente dueño del servicio no cambia; sí el tipo, el medidor y si está activo.
    const servicio = new ServicioContratado({
      clienteId: actual.clienteId,
      tipo: cuerpo.tipo === undefined ? actual.tipo : cuerpo.tipo,
      numeroMedidor: cuerpo.numeroMedidor === undefined ? actual.numeroMedidor : cuerpo.numeroMedidor,
      activo: cuerpo.activo === undefined ? actual.activo : cuerpo.activo,
    });
    if (servicio.tipo !== actual.tipo && (await this.#servicios.tieneConsumosOFacturas(actual.id))) {
      throw new ErrorConflicto('No se puede cambiar el tipo de un servicio que ya tiene consumos o facturas');
    }
    if (servicio.activo && (await this.#servicios.existeActivoDelTipo(servicio.clienteId, servicio.tipo, actual.id))) {
      throw new ErrorConflicto(`El cliente ya tiene otro servicio activo de ${servicio.tipo}`);
    }
    return this.#servicios.actualizar(actual.id, servicio);
  }

  async eliminarServicio(id) {
    const servicio = await this.obtenerServicio(id);
    if (await this.#servicios.tieneConsumosOFacturas(servicio.id)) {
      throw new ErrorConflicto('No se puede eliminar un servicio que tiene consumos o facturas asociadas');
    }
    await this.#servicios.eliminar(servicio.id);
  }
}

module.exports = ClienteService;
