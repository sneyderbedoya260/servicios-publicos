// Reporte 1: factura de un servicio.
const { GeneradorReporte, fechaCorta, pesos, numero } = require('./GeneradorReporte');

class ReporteFactura extends GeneradorReporte {
  #factura = null;

  titulo() {
    return this.#factura ? `Factura N.° ${this.#factura.id} - Periodo ${this.#factura.periodo}` : 'Factura de servicio público';
  }

  nombreArchivo() {
    return `factura_${this.#factura.id}_periodo_${this.#factura.periodo}.pdf`;
  }

  preparar(factura) {
    this.#factura = factura;
  }

  dibujarContenido(factura) {
    const cliente = factura.cliente;

    this.seccion('Datos del cliente');
    if (cliente) {
      this.datos([
        ['Nombre', cliente.nombre],
        ['Documento', cliente.documento],
        ['Dirección', cliente.direccion],
        ['Ciudad', cliente.ciudad],
        ['Teléfono', cliente.telefono || 'No registrado'],
        ['Correo', cliente.correo || 'No registrado'],
      ]);
    } else {
      this.sinRegistros('El cliente de esta factura fue eliminado (borrado lógico).');
    }

    this.seccion('Servicio facturado');
    this.datos([
      ['Tipo de servicio', factura.servicio.tipo],
      ['Número de medidor', factura.servicio.numeroMedidor],
      ['Periodo', factura.periodo],
      ['Fecha de emisión', fechaCorta(factura.fechaEmision)],
      ['Fecha de vencimiento', fechaCorta(factura.fechaVencimiento)],
    ]);

    this.seccion('Liquidación');
    this.tabla(
      [
        { titulo: 'Concepto', ancho: 262 },
        { titulo: 'Cantidad', ancho: 100, alinear: 'right' },
        { titulo: 'Valor', ancho: 150, alinear: 'right' },
      ],
      [
        ['Consumo del periodo', `${numero(factura.consumo)} ${factura.unidad}`, ''],
        ['Tarifa por unidad', `1 ${factura.unidad}`, pesos(factura.tarifa)],
        ['Cargo fijo', '', pesos(factura.cargoFijo)],
        ['VALOR TOTAL A PAGAR', '', pesos(factura.valorTotal)],
      ],
    );
    this.parrafo(
      'El valor total lo calcula el servidor con la tarifa del tipo de servicio (los consumos por encima del básico ' +
        'de Acueducto y Energía tienen un recargo). Nunca se toma de lo que envíe el usuario.',
      { tamano: 8, color: '#555555' },
    );

    this.seccion('Estado de pago');
    const pagada = factura.estado === 'pagada';
    this.parrafo(pagada ? `PAGADA el ${fechaCorta(factura.fechaPago)}` : `PENDIENTE DE PAGO - vence el ${fechaCorta(factura.fechaVencimiento)}`, {
      fuente: 'Helvetica-Bold',
      tamano: 12,
      color: pagada ? '#1b6e20' : '#a11a1a',
    });

    this.seccion('Clima del periodo (dato externo: API Open-Meteo)');
    const clima = factura.clima || {};
    this.datos([
      ['Temperatura promedio', clima.temperaturaPromedio === null || clima.temperaturaPromedio === undefined ? 'Sin dato' : `${numero(clima.temperaturaPromedio)} °C`],
      ['Precipitación total', clima.precipitacionTotal === null || clima.precipitacionTotal === undefined ? 'Sin dato' : `${numero(clima.precipitacionTotal)} mm`],
      ['Fuente', clima.fuente || 'La API externa no respondió al registrar el consumo'],
    ]);
  }
}

module.exports = ReporteFactura;
