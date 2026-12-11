// Patrón Observador: estos son los OBSERVADORES.
// Cada uno tiene el método actualizar(evento, datos), que el sujeto (EventosNegocio) llama
// cuando ocurre un evento del negocio. Cada observador decide qué hacer con el aviso.

// Deja un registro de auditoría de cada operación importante: qué pasó y qué cuenta lo hizo.
class RegistroAuditoria {
  actualizar(evento, datos) {
    console.log(`[auditoría] ${evento} | cuenta: ${datos.cuenta || 'desconocida'} | ${this.#detalle(evento, datos)}`);
  }

  #detalle(evento, datos) {
    switch (evento) {
      case 'consumo.registrado':
        return `servicio ${datos.servicio.id} (${datos.servicio.tipo}), periodo ${datos.consumo.periodo}, ${datos.consumo.cantidad} ${datos.servicio.unidad}`;
      case 'factura.generada':
        return `factura ${datos.factura.id} del periodo ${datos.factura.periodo} por $${datos.factura.valorTotal}`;
      case 'factura.pagada':
        return `factura ${datos.factura.id} pagada`;
      case 'pqrs.registrada':
        return `PQRS ${datos.pqrs.id} (${datos.pqrs.tipo}) registrada como abierta`;
      case 'pqrs.respondida':
        return `PQRS ${datos.pqrs.id} respondida`;
      default:
        return '';
    }
  }
}

// Avisa cuando un consumo sube mucho frente al periodo anterior (posible fuga o error de lectura).
class AlertaConsumoAlto {
  #umbralPorcentaje;

  constructor(umbralPorcentaje = 30) {
    this.#umbralPorcentaje = umbralPorcentaje;
  }

  actualizar(evento, datos) {
    if (evento !== 'consumo.registrado' || !datos.anterior) return;
    const actual = Number(datos.consumo.cantidad);
    const anterior = Number(datos.anterior.cantidad);
    if (!(anterior > 0)) return;
    const variacion = ((actual - anterior) / anterior) * 100;
    if (variacion >= this.#umbralPorcentaje) {
      console.warn(
        `[alerta] El consumo del servicio ${datos.servicio.id} (${datos.servicio.tipo}) subió ${variacion.toFixed(1)} % ` +
          `frente a ${datos.anterior.periodo} (${anterior} -> ${actual} ${datos.servicio.unidad}): revisar posible fuga o error de lectura`,
      );
    }
  }
}

module.exports = { RegistroAuditoria, AlertaConsumoAlto };
