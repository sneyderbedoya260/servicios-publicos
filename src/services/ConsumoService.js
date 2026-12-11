// Reglas de negocio de consumos (lecturas) y facturas.
const Consumo = require('../models/Consumo');
const Factura = require('../models/Factura');
const ConsumoRepository = require('../repositories/ConsumoRepository');
const FacturaRepository = require('../repositories/FacturaRepository');
const ClienteService = require('./ClienteService');
const ClimaAdapter = require('../externos/ClimaAdapter');
const { CalculadoraTarifa } = require('../tarifas/estrategiasTarifa');
const validar = require('../utils/validaciones');
const { ErrorNoEncontrado, ErrorConflicto, ErrorValidacion } = require('../utils/errores');

class ConsumoService {
  #consumos = new ConsumoRepository();
  #facturas = new FacturaRepository();
  #clientes = new ClienteService();
  #clima = ClimaAdapter.obtenerInstancia();
  #calculadora = new CalculadoraTarifa();

  async listarPorServicio(servicioId) {
    const servicio = await this.#clientes.obtenerServicio(servicioId);
    return this.#consumos.listarPorServicio(servicio.id);
  }

  async #obtenerConsumo(id) {
    const consumo = await this.#consumos.buscarPorId(validar.idPositivo(id, 'id'));
    if (!consumo) throw new ErrorNoEncontrado('El consumo no existe');
    return consumo;
  }

  // Consulta la API externa. Si falla, el consumo se registra igual con el clima en null.
  async #agregarClima(consumo, ciudad) {
    try {
      const clima = await this.#clima.climaDelPeriodo(ciudad, consumo.periodo, validar.hoyColombia());
      consumo.asignarClima(clima);
      return null;
    } catch (err) {
      console.error(`[clima] No se pudo obtener el clima de ${ciudad} (${consumo.periodo}): ${err.message}`);
      consumo.asignarClima({ temperaturaPromedio: null, precipitacionTotal: null, fuente: null });
      return 'No fue posible consultar el clima (API externa no disponible); el consumo se guardó sin ese dato.';
    }
  }

  async crear(cuerpo = {}) {
    const consumo = new Consumo({
      servicioId: cuerpo.servicioId,
      periodo: cuerpo.periodo,
      fechaLectura: cuerpo.fechaLectura,
      cantidad: cuerpo.cantidad,
    });
    let servicio;
    try {
      servicio = await this.#clientes.obtenerServicio(consumo.servicioId);
    } catch (err) {
      if (err instanceof ErrorNoEncontrado) throw new ErrorValidacion('servicioId', 'El servicio indicado no existe');
      throw err;
    }
    if (!servicio.activo) throw new ErrorConflicto('El servicio está inactivo; no se pueden registrar consumos');
    const cliente = await this.#clientes.obtenerActivo(servicio.clienteId);
    if (await this.#consumos.existePeriodo(servicio.id, consumo.periodo)) {
      throw new ErrorConflicto(`Ya existe un consumo del periodo ${consumo.periodo} para este servicio`);
    }
    const aviso = await this.#agregarClima(consumo, cliente.ciudad);
    const guardado = await this.#consumos.crear(consumo);
    return { ...guardado.toJSON(), unidad: servicio.unidad, ciudad: cliente.ciudad, aviso };
  }

  async actualizar(id, cuerpo = {}) {
    const actual = await this.#obtenerConsumo(id);
    if (await this.#consumos.tieneFactura(actual.id)) {
      throw new ErrorConflicto('El consumo ya fue facturado y no se puede modificar');
    }
    const consumo = new Consumo({
      servicioId: actual.servicioId,
      periodo: cuerpo.periodo === undefined ? actual.periodo : cuerpo.periodo,
      fechaLectura: cuerpo.fechaLectura === undefined ? actual.fechaLectura : cuerpo.fechaLectura,
      cantidad: cuerpo.cantidad === undefined ? actual.cantidad : cuerpo.cantidad,
    });
    if (await this.#consumos.existePeriodo(actual.servicioId, consumo.periodo, actual.id)) {
      throw new ErrorConflicto(`Ya existe un consumo del periodo ${consumo.periodo} para este servicio`);
    }
    let aviso = null;
    if (consumo.periodo !== actual.periodo) {
      const servicio = await this.#clientes.obtenerServicio(actual.servicioId);
      const cliente = await this.#clientes.obtenerActivo(servicio.clienteId);
      aviso = await this.#agregarClima(consumo, cliente.ciudad);
    } else {
      consumo.asignarClima(actual.clima);
    }
    const guardado = await this.#consumos.actualizar(actual.id, consumo);
    return { ...guardado.toJSON(), aviso };
  }

  async eliminar(id) {
    const consumo = await this.#obtenerConsumo(id);
    if (await this.#consumos.tieneFactura(consumo.id)) {
      throw new ErrorConflicto('No se puede eliminar un consumo que ya fue facturado');
    }
    await this.#consumos.eliminar(consumo.id);
  }

  // ---------- Facturas ----------

  async listarFacturasDeCliente(clienteId) {
    const cliente = await this.#clientes.obtenerActivo(clienteId);
    return this.#facturas.listarPorCliente(cliente.id);
  }

  // Detalle completo (lo usa el microservicio de reportes por HTTPS).
  async obtenerFactura(id) {
    const factura = await this.#facturas.buscarPorId(validar.idPositivo(id, 'id'));
    if (!factura) throw new ErrorNoEncontrado('La factura no existe');
    const servicio = await this.#clientes.obtenerServicio(factura.servicioId);
    const consumo = await this.#consumos.buscarPorId(factura.consumoId);
    let cliente;
    try {
      cliente = (await this.#clientes.obtenerActivo(factura.clienteId)).toJSON();
    } catch {
      cliente = null; // cliente eliminado: la factura se sigue mostrando
    }
    return { ...factura.toJSON(), servicio: servicio.toJSON(), cliente, clima: consumo ? consumo.clima : null };
  }

  // El valor se calcula aquí con la estrategia de tarifa; nunca se toma del cuerpo.
  async crearFactura(cuerpo = {}) {
    const consumoId = validar.idPositivo(cuerpo.consumoId, 'consumoId');
    const consumo = await this.#consumos.buscarPorId(consumoId);
    if (!consumo) throw new ErrorValidacion('consumoId', 'El consumo indicado no existe');
    if (await this.#facturas.existeParaConsumo(consumo.id)) {
      throw new ErrorConflicto('Ese consumo ya tiene una factura');
    }
    const servicio = await this.#clientes.obtenerServicio(consumo.servicioId);
    await this.#clientes.obtenerActivo(servicio.clienteId);
    const calculo = this.#calculadora.calcular(servicio.tipo, consumo.cantidad);
    const factura = new Factura({ consumo, servicio, calculo });
    return this.#facturas.crear(factura);
  }

  async pagarFactura(id) {
    const factura = await this.#facturas.buscarPorId(validar.idPositivo(id, 'id'));
    if (!factura) throw new ErrorNoEncontrado('La factura no existe');
    factura.marcarPagada(); // 409 si ya estaba pagada
    const guardada = await this.#facturas.guardarPago(factura);
    if (!guardada) throw new ErrorConflicto('La factura ya está pagada');
    return guardada;
  }
}

module.exports = ConsumoService;
