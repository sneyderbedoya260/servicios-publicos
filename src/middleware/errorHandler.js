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

  // JSON mal formado en el cuerpo de la petición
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

  // Errores conocidos de PostgreSQL
  if (err.code === '23505') {
    return res.status(409).json({ error: 'El registro ya existe' });
  }

  console.error(`[${req.method} ${req.originalUrl}] Error no previsto:`, err);
  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = manejadorErrores;
