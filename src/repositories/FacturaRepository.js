// SQL de servicios_publicos.factura.
const RepositorioBase = require('./RepositorioBase');
const Factura = require('../models/Factura');

class FacturaRepository extends RepositorioBase {
  #columnas() {
    return this.sql`id, consumo_id, servicio_id, cliente_id, periodo, consumo, unidad, tarifa, cargo_fijo, valor_total,
      estado, fecha_emision, to_char(fecha_vencimiento, 'YYYY-MM-DD') as fecha_vencimiento, fecha_pago`;
  }

  async listarPorCliente(clienteId) {
    const filas = await this.sql`
      select ${this.#columnas()} from servicios_publicos.factura
      where cliente_id = ${clienteId}
      order by periodo desc, id desc`;
    return filas.map((fila) => Factura.desdeFila(fila));
  }

  async buscarPorId(id) {
    const filas = await this.sql`
      select ${this.#columnas()} from servicios_publicos.factura where id = ${id}`;
    return filas.length ? Factura.desdeFila(filas[0]) : null;
  }

  async existeParaConsumo(consumoId) {
    const filas = await this.sql`select 1 from servicios_publicos.factura where consumo_id = ${consumoId}`;
    return filas.length > 0;
  }

  async crear(factura) {
    const filas = await this.sql`
      insert into servicios_publicos.factura
        (consumo_id, servicio_id, cliente_id, periodo, consumo, unidad, tarifa, cargo_fijo, valor_total, fecha_vencimiento)
      values (${factura.consumoId}, ${factura.servicioId}, ${factura.clienteId}, ${factura.periodo}, ${factura.consumo},
              ${factura.unidad}, ${factura.tarifa}, ${factura.cargoFijo}, ${factura.valorTotal}, current_date + 15)
      returning ${this.#columnas()}`;
    return Factura.desdeFila(filas[0]);
  }

  async guardarPago(factura) {
    const filas = await this.sql`
      update servicios_publicos.factura
      set estado = ${factura.estado}, fecha_pago = now()
      where id = ${factura.id} and estado = 'pendiente'
      returning ${this.#columnas()}`;
    return filas.length ? Factura.desdeFila(filas[0]) : null;
  }
}

module.exports = FacturaRepository;
