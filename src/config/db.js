// Patrón Singleton: una sola conexión (pool) a Supabase para todo el servicio.
const postgres = require('postgres');
const env = require('./env');

class BaseDeDatos {
  static #instancia = null;
  #sql;

  constructor() {
    if (!env.databaseUrl) {
      throw new Error('Falta la variable de entorno DATABASE_URL');
    }
    this.#sql = postgres(env.databaseUrl, {
      ssl: 'require', // conexión cifrada con Supabase
      prepare: env.dbPrepare, // false en Vercel (pooler en modo transaction)
      max: 3,
      idle_timeout: 20,
      connect_timeout: 15,
    });
  }

  static obtenerInstancia() {
    if (!BaseDeDatos.#instancia) {
      BaseDeDatos.#instancia = new BaseDeDatos();
    }
    return BaseDeDatos.#instancia;
  }

  get sql() {
    return this.#sql;
  }
}

module.exports = BaseDeDatos;
