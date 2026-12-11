// Reporte 2: historial de consumos de un cliente, con el clima y el análisis sugerido por IA.
const { GeneradorReporte, fechaCorta, numero } = require('./GeneradorReporte');

class ReporteConsumos extends GeneradorReporte {
  #cliente = null;

  titulo() {
    return 'Historial de consumos';
  }

  nombreArchivo() {
    return `historial_consumos_cliente_${this.#cliente.id}.pdf`;
  }

  preparar({ cliente }) {
    this.#cliente = cliente;
  }

  // datos = { cliente, servicios: [{ tipo, unidad, numeroMedidor, activo, consumos: [...] }], ia: { texto, generadoPorIa } | null }
  dibujarContenido({ cliente, servicios, ia }) {

    this.seccion('Cliente');
    this.datos([
      ['Nombre', cliente.nombre],
      ['Documento', cliente.documento],
      ['Dirección', `${cliente.direccion}, ${cliente.ciudad}`],
    ]);

    if (servicios.length === 0) {
      this.seccion('Servicios contratados');
      this.sinRegistros('Sin registros: el cliente no tiene servicios contratados.');
    }

    servicios.forEach((s) => {
      this.seccion(`${s.tipo} - medidor ${s.numeroMedidor}${s.activo ? '' : ' (inactivo)'}`);
      if (s.consumos.length === 0) {
        this.sinRegistros();
        return;
      }
      this.tabla(
        [
          { titulo: 'Periodo', ancho: 70 },
          { titulo: 'Fecha de lectura', ancho: 92 },
          { titulo: `Consumo (${s.unidad})`, ancho: 100, alinear: 'right' },
          { titulo: 'Temperatura promedio (°C)', ancho: 120, alinear: 'right' },
          { titulo: 'Precipitación total (mm)', ancho: 130, alinear: 'right' },
        ],
        s.consumos.map((c) => [
          c.periodo,
          fechaCorta(c.fechaLectura),
          numero(c.cantidad),
          numero(c.clima?.temperaturaPromedio),
          numero(c.clima?.precipitacionTotal),
        ]),
      );
    });

    this.parrafo('Temperatura y precipitación: dato externo de la API gratuita Open-Meteo para la ciudad del cliente en cada periodo.', {
      tamano: 8,
      color: '#555555',
    });

    this.seccion('Análisis de la tendencia y recomendación de ahorro');
    if (ia) {
      this.bloqueIA(ia.texto, ia.generadoPorIa);
    } else {
      this.sinRegistros('Sin registros de consumo para analizar.');
    }
  }
}

module.exports = ReporteConsumos;
