// SQL de la tabla authentication.cuenta (todas las consultas con parámetros).
const RepositorioBase = require('./RepositorioBase');
const Cuenta = require('../models/Cuenta');

function aCuenta(fila) {
  return new Cuenta({
    id: fila.id,
    correo: fila.correo,
    nombre: fila.nombre,
    googleId: fila.google_id,
    fotoUrl: fila.foto_url,
    fechaCreacion: fila.fecha_creacion,
    ultimoIngreso: fila.ultimo_ingreso,
  });
}

class CuentaRepository extends RepositorioBase {
  async buscarPorCorreo(correo) {
    const filas = await this.sql`
      select id, correo, nombre, google_id, foto_url, fecha_creacion, ultimo_ingreso
      from authentication.cuenta
      where correo = ${correo}`;
    return filas.length ? aCuenta(filas[0]) : null;
  }

  async buscarPorId(id) {
    const filas = await this.sql`
      select id, correo, nombre, google_id, foto_url, fecha_creacion, ultimo_ingreso
      from authentication.cuenta
      where id = ${id}`;
    return filas.length ? aCuenta(filas[0]) : null;
  }

  async crear(cuenta) {
    const filas = await this.sql`
      insert into authentication.cuenta (correo, nombre, google_id, foto_url, ultimo_ingreso)
      values (${cuenta.correo}, ${cuenta.nombre}, ${cuenta.googleId}, ${cuenta.fotoUrl}, now())
      returning id, correo, nombre, google_id, foto_url, fecha_creacion, ultimo_ingreso`;
    return aCuenta(filas[0]);
  }

  async registrarIngreso(cuenta) {
    const filas = await this.sql`
      update authentication.cuenta
      set nombre = ${cuenta.nombre}, google_id = ${cuenta.googleId}, foto_url = ${cuenta.fotoUrl}, ultimo_ingreso = now()
      where id = ${cuenta.id}
      returning id, correo, nombre, google_id, foto_url, fecha_creacion, ultimo_ingreso`;
    return aCuenta(filas[0]);
  }
}

module.exports = CuentaRepository;
