// Patrón Facade: un método simple por reporte que esconde todo el proceso:
// pedir los datos por HTTPS, organizarlos, pedir el texto a la IA y dibujar el PDF.
const ServiciosApiClient = require('../clientes/ServiciosApiClient');
const IaService = require('../ia/IaService');
const FabricaReportes = require('../reportes/FabricaReportes');

class ReportesFacade {
  #api = new ServiciosApiClient();
  #ia = new IaService();

  async #dibujar(tipo, datos, correo) {
    const generador = FabricaReportes.crear(tipo);
    const pdf = await generador.generar(datos, correo);
    return { pdf, nombreArchivo: generador.nombreArchivo() };
  }

  async generarReporteFactura(facturaId, usuario, token) {
    const factura = await this.#api.obtenerFactura(facturaId, token);
    return this.#dibujar('factura', factura, usuario.correo);
  }

  async generarReporteConsumos(clienteId, usuario, token) {
    const cliente = await this.#api.obtenerCliente(clienteId, token);
    const servicios = [];
    for (const servicio of cliente.servicios || []) {
      const consumos = await this.#api.listarConsumosDeServicio(servicio.id, token);
      // Orden cronológico para leer la tendencia
      consumos.sort((a, b) => a.periodo.localeCompare(b.periodo));
      servicios.push({ ...servicio, consumos });
    }
    const hayConsumos = servicios.some((s) => s.consumos.length > 0);
    const ia = hayConsumos ? await this.#ia.explicarConsumos(cliente, servicios.filter((s) => s.consumos.length > 0)) : null;
    return this.#dibujar('consumos', { cliente, servicios, ia }, usuario.correo);
  }

  async generarReportePqrs(usuario, token) {
    const [clientes, pqrs] = await Promise.all([this.#api.listarClientes(token), this.#api.listarPqrs(token)]);

    // Se agrupan por cliente; los clientes sin PQRS también aparecen ("Sin registros").
    const grupos = clientes.map((cliente) => ({
      cliente,
      pqrs: pqrs.filter((p) => p.clienteId === cliente.id),
    }));
    const idsActivos = new Set(clientes.map((c) => c.id));
    const huerfanas = pqrs.filter((p) => !idsActivos.has(p.clienteId));
    if (huerfanas.length) {
      grupos.push({ cliente: { nombre: 'Clientes eliminados', documento: null }, pqrs: huerfanas });
    }

    const abiertas = pqrs.filter((p) => p.estado === 'abierta');
    const borradores = await this.#ia.borradoresPqrs(abiertas);
    const totales = { total: pqrs.length, abiertas: abiertas.length, respondidas: pqrs.length - abiertas.length };
    return this.#dibujar('pqrs', { grupos, borradores, totales }, usuario.correo);
  }
}

module.exports = ReportesFacade;
