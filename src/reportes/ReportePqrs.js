// Reporte 3: listado de PQRS por cliente; en las abiertas, el borrador de respuesta sugerido por IA.
const { GeneradorReporte, fechaCorta } = require('./GeneradorReporte');

const COLUMNAS = [
  { titulo: 'N.°', ancho: 40 },
  { titulo: 'Tipo', ancho: 75 },
  { titulo: 'Asunto', ancho: 222 },
  { titulo: 'Estado', ancho: 80 },
  { titulo: 'Fecha', ancho: 95 },
];

class ReportePqrs extends GeneradorReporte {
  titulo() {
    return 'Reporte de PQRS';
  }

  nombreArchivo() {
    const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
    return `reporte_pqrs_${hoy}.pdf`;
  }

  // datos = { grupos: [{ cliente: {nombre, documento}, pqrs: [...] }], borradores: Map, totales }
  dibujarContenido({ grupos, borradores, totales }) {
    this.seccion('Resumen');
    this.datos([
      ['Total de PQRS', String(totales.total)],
      ['Abiertas', String(totales.abiertas)],
      ['Respondidas', String(totales.respondidas)],
    ]);

    if (grupos.length === 0) {
      this.sinRegistros();
      return;
    }

    grupos.forEach(({ cliente, pqrs }) => {
      this.seccion(`${cliente.nombre}${cliente.documento ? ` - documento ${cliente.documento}` : ''}`);
      if (pqrs.length === 0) {
        this.sinRegistros();
        return;
      }
      pqrs.forEach((p) => {
        this.tabla(COLUMNAS, [[p.id, p.tipo, p.asunto, p.estado === 'abierta' ? 'Abierta' : 'Respondida', fechaCorta(p.fechaCreacion)]]);
        this.parrafo(`Descripción: ${p.descripcion}`, { tamano: 9, sangria: 10 });
        if (p.estado === 'abierta') {
          const borrador = borradores.get(p.id);
          this.bloqueIA(borrador.texto, borrador.generadoPorIa);
        } else {
          this.parrafo(`Respuesta registrada (${fechaCorta(p.fechaRespuesta)}): ${p.respuesta}`, { tamano: 9, color: '#1b6e20', sangria: 10 });
          this.doc.moveDown(0.4);
        }
      });
    });
  }
}

module.exports = ReportePqrs;
