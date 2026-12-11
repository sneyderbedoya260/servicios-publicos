// SQL de servicios_publicos.servicio_contratado.
const RepositorioBase = require('./RepositorioBase');
const ServicioContratado = require('../models/ServicioContratado');

class ServicioRepository extends RepositorioBase {
  #columnas() {
    return this.sql`id, cliente_id, tipo, numero_medidor, estado, to_char(fecha_inicio, 'YYYY-MM-DD') as fecha_inicio`;
  }

  async listar() {
    const filas = await this.sql`
      select ${this.#columnas()} from servicios_publicos.servicio_contratado s
      where exists (select 1 from servicios_publicos.cliente c where c.id = s.cliente_id and c.estado = 1)
      order by id`;
    return filas.map((fila) => ServicioContratado.desdeFila(fila));
  }

  async listarPorCliente(clienteId) {
    const filas = await this.sql`
      select ${this.#columnas()} from servicios_publicos.servicio_contratado
      where cliente_id = ${clienteId}
      order by tipo`;
    return filas.map((fila) => ServicioContratado.desdeFila(fila));
  }

  async buscarPorId(id) {
    const filas = await this.sql`
      select ${this.#columnas()} from servicios_publicos.servicio_contratado
      where id = ${id}`;
    return filas.length ? ServicioContratado.desdeFila(filas[0]) : null;
  }

  // ¿El cliente ya tiene un servicio ACTIVO de ese tipo? (regla de negocio, 409)
  async existeActivoDelTipo(clienteId, tipo, excluirId = 0) {
    const filas = await this.sql`
      select 1 from servicios_publicos.servicio_contratado
      where cliente_id = ${clienteId} and tipo = ${tipo} and estado = 1 and id <> ${excluirId}`;
    return filas.length > 0;
  }

  async crear(servicio) {
    const filas = await this.sql`
      insert into servicios_publicos.servicio_contratado (cliente_id, tipo, numero_medidor, estado)
      values (${servicio.clienteId}, ${servicio.tipo}, ${servicio.numeroMedidor}, ${servicio.activo ? 1 : 0})
      returning ${this.#columnas()}`;
    return ServicioContratado.desdeFila(filas[0]);
  }

  async actualizar(id, servicio) {
    const filas = await this.sql`
      update servicios_publicos.servicio_contratado
      set tipo = ${servicio.tipo}, numero_medidor = ${servicio.numeroMedidor}, estado = ${servicio.activo ? 1 : 0}
      where id = ${id}
      returning ${this.#columnas()}`;
    return filas.length ? ServicioContratado.desdeFila(filas[0]) : null;
  }

  async tieneConsumosOFacturas(id) {
    const filas = await this.sql`
      select
        (select count(*) from servicios_publicos.consumo where servicio_id = ${id})::int as consumos,
        (select count(*) from servicios_publicos.factura where servicio_id = ${id})::int as facturas`;
    return filas[0].consumos > 0 || filas[0].facturas > 0;
  }

  async eliminar(id) {
    const filas = await this.sql`
      delete from servicios_publicos.servicio_contratado where id = ${id} returning id`;
    return filas.length > 0;
  }
}

module.exports = ServicioRepository;
