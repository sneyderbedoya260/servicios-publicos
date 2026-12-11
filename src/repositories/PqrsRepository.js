// SQL de servicios_publicos.pqrs.
const RepositorioBase = require('./RepositorioBase');
const Pqrs = require('../models/Pqrs');

class PqrsRepository extends RepositorioBase {
  async listar() {
    const filas = await this.sql`
      select p.*, c.nombre as cliente_nombre
      from servicios_publicos.pqrs p
      join servicios_publicos.cliente c on c.id = p.cliente_id
      order by p.fecha_creacion desc`;
    return filas.map((fila) => ({ ...Pqrs.desdeFila(fila).toJSON(), clienteNombre: fila.cliente_nombre }));
  }

  async buscarPorId(id) {
    const filas = await this.sql`select * from servicios_publicos.pqrs where id = ${id}`;
    return filas.length ? Pqrs.desdeFila(filas[0]) : null;
  }

  async crear(pqrs) {
    const filas = await this.sql`
      insert into servicios_publicos.pqrs (cliente_id, tipo, asunto, descripcion)
      values (${pqrs.clienteId}, ${pqrs.tipo}, ${pqrs.asunto}, ${pqrs.descripcion})
      returning *`;
    return Pqrs.desdeFila(filas[0]);
  }

  async actualizar(id, pqrs) {
    const filas = await this.sql`
      update servicios_publicos.pqrs
      set cliente_id = ${pqrs.clienteId}, tipo = ${pqrs.tipo}, asunto = ${pqrs.asunto}, descripcion = ${pqrs.descripcion}
      where id = ${id} and estado = 'abierta'
      returning *`;
    return filas.length ? Pqrs.desdeFila(filas[0]) : null;
  }

  async guardarRespuesta(pqrs) {
    const filas = await this.sql`
      update servicios_publicos.pqrs
      set respuesta = ${pqrs.respuesta}, estado = ${pqrs.estado}, fecha_respuesta = now()
      where id = ${pqrs.id} and estado = 'abierta'
      returning *`;
    return filas.length ? Pqrs.desdeFila(filas[0]) : null;
  }

  async eliminar(id) {
    const filas = await this.sql`delete from servicios_publicos.pqrs where id = ${id} returning id`;
    return filas.length > 0;
  }
}

module.exports = PqrsRepository;
