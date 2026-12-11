// SQL de servicios_publicos.consumo.
const RepositorioBase = require('./RepositorioBase');
const Consumo = require('../models/Consumo');

class ConsumoRepository extends RepositorioBase {
  #columnas() {
    return this.sql`id, servicio_id, periodo, to_char(fecha_lectura, 'YYYY-MM-DD') as fecha_lectura, cantidad,
      temperatura_promedio, precipitacion_total, fuente_clima, fecha_registro`;
  }

  async listarPorServicio(servicioId) {
    const filas = await this.sql`
      select ${this.#columnas()} from servicios_publicos.consumo
      where servicio_id = ${servicioId}
      order by periodo desc`;
    return filas.map((fila) => Consumo.desdeFila(fila));
  }

  async buscarPorId(id) {
    const filas = await this.sql`
      select ${this.#columnas()} from servicios_publicos.consumo where id = ${id}`;
    return filas.length ? Consumo.desdeFila(filas[0]) : null;
  }

  async existePeriodo(servicioId, periodo, excluirId = 0) {
    const filas = await this.sql`
      select 1 from servicios_publicos.consumo
      where servicio_id = ${servicioId} and periodo = ${periodo} and id <> ${excluirId}`;
    return filas.length > 0;
  }

  async crear(consumo) {
    const { temperaturaPromedio, precipitacionTotal, fuente } = consumo.clima;
    const filas = await this.sql`
      insert into servicios_publicos.consumo
        (servicio_id, periodo, fecha_lectura, cantidad, temperatura_promedio, precipitacion_total, fuente_clima)
      values (${consumo.servicioId}, ${consumo.periodo}, ${consumo.fechaLectura}, ${consumo.cantidad},
              ${temperaturaPromedio}, ${precipitacionTotal}, ${fuente})
      returning ${this.#columnas()}`;
    return Consumo.desdeFila(filas[0]);
  }

  async actualizar(id, consumo) {
    const { temperaturaPromedio, precipitacionTotal, fuente } = consumo.clima;
    const filas = await this.sql`
      update servicios_publicos.consumo
      set periodo = ${consumo.periodo}, fecha_lectura = ${consumo.fechaLectura}, cantidad = ${consumo.cantidad},
          temperatura_promedio = ${temperaturaPromedio}, precipitacion_total = ${precipitacionTotal}, fuente_clima = ${fuente}
      where id = ${id}
      returning ${this.#columnas()}`;
    return filas.length ? Consumo.desdeFila(filas[0]) : null;
  }

  async tieneFactura(id) {
    const filas = await this.sql`select 1 from servicios_publicos.factura where consumo_id = ${id}`;
    return filas.length > 0;
  }

  async eliminar(id) {
    const filas = await this.sql`delete from servicios_publicos.consumo where id = ${id} returning id`;
    return filas.length > 0;
  }
}

module.exports = ConsumoRepository;
