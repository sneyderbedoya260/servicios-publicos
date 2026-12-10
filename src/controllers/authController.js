// Controladores: reciben req/res, llaman al service y responden. No tienen SQL.
const env = require('../config/env');
const AuthService = require('../services/AuthService');
const { ErrorOAuth, ErrorValidacion } = require('../utils/errores');

const servicio = new AuthService();

// Arma la dirección de regreso al frontend con los parámetros indicados.
function urlDeRegreso(parametros) {
  const url = new URL(env.appRedirectUrl);
  Object.entries(parametros).forEach(([clave, valor]) => url.searchParams.set(clave, valor));
  return url.toString();
}

async function irAGoogle(req, res, next) {
  try {
    const url = await servicio.iniciarLogin();
    res.redirect(url);
  } catch (err) {
    next(err);
  }
}

async function callbackGoogle(req, res, next) {
  if (!env.appRedirectUrl) {
    return next(new Error('Falta la variable de entorno APP_REDIRECT_URL'));
  }
  try {
    const codigo = await servicio.procesarCallback(req.query);
    // Se regresa con un código de un solo uso; el JWT nunca viaja en la URL.
    res.redirect(urlDeRegreso({ codigo }));
  } catch (err) {
    if (err instanceof ErrorOAuth) {
      return res.redirect(urlDeRegreso({ error: err.codigo, mensaje: err.message }));
    }
    console.error('Error en el callback de Google:', err);
    const mensaje = err.estado === 502 ? err.message : 'No fue posible completar el inicio de sesión. Intente de nuevo.';
    res.redirect(urlDeRegreso({ error: 'error_interno', mensaje }));
  }
}

async function canjearToken(req, res, next) {
  try {
    const resultado = await servicio.canjearCodigo(req.body?.codigo);
    res.status(200).json(resultado);
  } catch (err) {
    next(err);
  }
}

// Ruta para probar sin el frontend: muestra el código recibido.
function mostrarResultado(req, res, next) {
  try {
    const { codigo, error, mensaje } = req.query;
    if (error) {
      return res.status(400).json({ error: mensaje || 'Error en el inicio de sesión', codigo: error });
    }
    if (!codigo) throw new ErrorValidacion('codigo', 'No se recibió ningún código');
    res.status(200).json({
      mensaje: 'Código de un solo uso recibido. Cámbielo por el JWT antes de 5 minutos.',
      codigo,
      siguientePaso: 'POST /api/auth/oauth/token con el cuerpo {"codigo": "..."}',
    });
  } catch (err) {
    next(err);
  }
}

async function perfil(req, res, next) {
  try {
    const datos = await servicio.obtenerPerfil(req.usuario.id);
    res.status(200).json(datos);
  } catch (err) {
    next(err);
  }
}

module.exports = { irAGoogle, callbackGoogle, canjearToken, mostrarResultado, perfil };
