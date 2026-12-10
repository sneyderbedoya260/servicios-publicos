// SQL del state de OAuth y de los códigos de un solo uso.
// Se guardan en la base de datos (no en memoria) porque el servicio corre en varias instancias.
const RepositorioBase = require('./RepositorioBase');

class OauthRepository extends RepositorioBase {
  async guardarEstado(estado, minutos) {
    await this.sql`
      insert into authentication.oauth_estado (estado, vence)
      values (${estado}, now() + make_interval(mins => ${minutos}))`;
  }

  // Borra el state y dice si existía y no había vencido (solo sirve una vez).
  async consumirEstado(estado) {
    const filas = await this.sql`
      delete from authentication.oauth_estado
      where estado = ${estado}
      returning vence > now() as vigente`;
    return filas.length > 0 && filas[0].vigente === true;
  }

  async guardarCodigo(codigo, cuentaId, minutos) {
    await this.sql`
      insert into authentication.codigo_sesion (codigo, cuenta_id, vence)
      values (${codigo}, ${cuentaId}, now() + make_interval(mins => ${minutos}))`;
  }

  // Marca el código como usado en una sola sentencia: si ya se usó o venció no devuelve nada.
  async consumirCodigo(codigo) {
    const filas = await this.sql`
      update authentication.codigo_sesion
      set usado = true, fecha_uso = now()
      where codigo = ${codigo} and usado = false and vence > now()
      returning cuenta_id`;
    return filas.length ? filas[0].cuenta_id : null;
  }

  // Limpieza de registros viejos (no afecta el flujo si falla).
  async limpiarVencidos() {
    await this.sql`delete from authentication.oauth_estado where vence < now() - interval '1 day'`;
    await this.sql`delete from authentication.codigo_sesion where vence < now() - interval '1 day'`;
  }
}

module.exports = OauthRepository;
