// SQL de servicios_publicos.cliente. Todas las consultas van con parámetros.
const RepositorioBase = require('./RepositorioBase');
const Cliente = require('../models/Cliente');

class ClienteRepository extends RepositorioBase {
  async listarActivos() {
    const filas = await this.sql`
      select * from servicios_publicos.cliente
      where estado = 1
      order by nombre`;
    return filas.map((fila) => Cliente.desdeFila(fila));
  }

  async buscarActivoPorId(id) {
    const filas = await this.sql`
      select * from servicios_publicos.cliente
      where id = ${id} and estado = 1`;
    return filas.length ? Cliente.desdeFila(filas[0]) : null;
  }

  async existeDocumentoActivo(documento, excluirId = 0) {
    const filas = await this.sql`
      select 1 from servicios_publicos.cliente
      where documento = ${documento} and estado = 1 and id <> ${excluirId}`;
    return filas.length > 0;
  }

  async crear(cliente) {
    const filas = await this.sql`
      insert into servicios_publicos.cliente (documento, nombre, direccion, ciudad, telefono, correo, cuenta_id)
      values (${cliente.documento}, ${cliente.nombre}, ${cliente.direccion}, ${cliente.ciudad},
              ${cliente.telefono}, ${cliente.correo}, ${cliente.cuentaId})
      returning *`;
    return Cliente.desdeFila(filas[0]);
  }

  async actualizar(id, cliente) {
    const filas = await this.sql`
      update servicios_publicos.cliente
      set documento = ${cliente.documento}, nombre = ${cliente.nombre}, direccion = ${cliente.direccion},
          ciudad = ${cliente.ciudad}, telefono = ${cliente.telefono}, correo = ${cliente.correo}
      where id = ${id} and estado = 1
      returning *`;
    return filas.length ? Cliente.desdeFila(filas[0]) : null;
  }

  // Borrado lógico: estado = 0
  async eliminarLogico(id) {
    const filas = await this.sql`
      update servicios_publicos.cliente set estado = 0
      where id = ${id} and estado = 1
      returning id`;
    return filas.length > 0;
  }
}

module.exports = ClienteRepository;
