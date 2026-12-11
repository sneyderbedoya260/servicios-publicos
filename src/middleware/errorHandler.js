// Manejador de errores centralizado: traduce cualquier error a un código HTTP.
// El cliente nunca recibe la traza ni el SQL; el detalle solo se registra en el servidor.
const { ErrorApp } = require('../utils/errores');

function manejadorErrores(err, req, res, next) {
  if (err instanceof ErrorApp) {
    if (err.estado >= 500) console.error(`[${req.method} ${req.originalUrl}]`, err.message);
    const cuerpo = { error: err.message };
    if (err.campo) cuerpo.campo = err.campo;
    return res.status(err.estado).json(cuerpo);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }

  // Cuerpo demasiado grande u otro problema al leer el cuerpo de la petición
  if (err.type === 'entity.too.large') {
    return res.status(400).json({ error: 'Los datos enviados son demasiado grandes' });
  }
  if (err.type && err.status >= 400 && err.status < 500) {
    return res.status(400).json({ error: 'No se pudo leer el cuerpo de la petición' });
  }

  // Errores conocidos de PostgreSQL (el detalle queda en el registro del servidor)
  switch (err.code) {
    case '23505':
      console.error('Duplicado:', err.detail);
      return res.status(409).json({ error: 'El registro ya existe (dato duplicado)' });
    case '23503':
      console.error('Referencia:', err.detail);
      return res.status(409).json({ error: 'El registro está relacionado con otros datos o hace referencia a uno inexistente' });
    case '22P02':
    case '22003':
    case '22007':
    case '22008':
      return res.status(400).json({ error: 'Uno de los datos enviados no tiene el formato correcto' });
    case '23514':
      return res.status(400).json({ error: 'Uno de los datos enviados no cumple las reglas de la base de datos' });
    default:
      break;
  }

  console.error(`[${req.method} ${req.originalUrl}] Error no previsto:`, err);
  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = manejadorErrores;
