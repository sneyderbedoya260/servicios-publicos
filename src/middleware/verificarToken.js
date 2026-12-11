// Middleware de autenticación: verifica el JWT del encabezado Authorization.
// Responde 401 si falta, es falso o expiró.
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { ErrorNoAutorizado } = require('../utils/errores');

function verificarToken(req, res, next) {
  try {
    const encabezado = req.headers.authorization || '';
    const [tipo, token] = encabezado.split(' ');
    if (tipo !== 'Bearer' || !token) {
      throw new ErrorNoAutorizado('Falta el token de acceso (Authorization: Bearer <token>)');
    }
    const datos = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    req.usuario = { id: datos.id, correo: datos.correo };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ErrorNoAutorizado('El token expiró, inicie sesión de nuevo'));
    }
    if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
      return next(new ErrorNoAutorizado('El token no es válido'));
    }
    next(err);
  }
}

module.exports = verificarToken;
