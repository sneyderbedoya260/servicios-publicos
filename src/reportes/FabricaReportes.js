// Patrón Factory Method: crea el generador de PDF que corresponde al tipo de reporte pedido.
// Quien lo usa no necesita conocer las clases concretas.
const ReporteFactura = require('./ReporteFactura');
const ReporteConsumos = require('./ReporteConsumos');
const ReportePqrs = require('./ReportePqrs');

const TIPOS = {
  factura: ReporteFactura,
  consumos: ReporteConsumos,
  pqrs: ReportePqrs,
};

class FabricaReportes {
  static crear(tipo) {
    const Clase = TIPOS[tipo];
    if (!Clase) throw new Error(`Tipo de reporte desconocido: ${tipo}`);
    return new Clase();
  }
}

module.exports = FabricaReportes;
