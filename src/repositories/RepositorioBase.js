// Patrón Repository: cada entidad aísla su SQL detrás de una clase con la misma base.
// La conexión se pide al Singleton solo cuando se necesita.
const BaseDeDatos = require('../config/db');

class RepositorioBase {
  get sql() {
    return BaseDeDatos.obtenerInstancia().sql;
  }
}

module.exports = RepositorioBase;
