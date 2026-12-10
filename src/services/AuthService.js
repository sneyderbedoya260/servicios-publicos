// Lógica del inicio de sesión con Google y de la emisión del JWT.
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const Cuenta = require('../models/Cuenta');
const CuentaRepository = require('../repositories/CuentaRepository');
const OauthRepository = require('../repositories/OauthRepository');
const GoogleOAuthAdapter = require('../adapters/GoogleOAuthAdapter');
const { ErrorOAuth, ErrorNoAutorizado, ErrorNoEncontrado, ErrorValidacion } = require('../utils/errores');

const MINUTOS_STATE = 10;
const MINUTOS_CODIGO = 5; // el código de un solo uso vence en 5 minutos
const REGEX_CODIGO = /^[a-f0-9]{64}$/;

class AuthService {
  #cuentas = new CuentaRepository();
  #oauth = new OauthRepository();
  #google = new GoogleOAuthAdapter();

  // 1. Genera un state aleatorio, lo guarda y arma la URL de Google.
  async iniciarLogin() {
    const state = crypto.randomBytes(32).toString('hex');
    await this.#oauth.guardarEstado(state, MINUTOS_STATE);
    this.#oauth.limpiarVencidos().catch((err) => console.error('No se pudo limpiar registros vencidos:', err.message));
    return this.#google.construirUrlAutorizacion(state);
  }

  // 2. Google regresa: se valida el state, se obtiene el correo y se crea un código de un solo uso.
  async procesarCallback({ code, state, error }) {
    if (error) {
      if (error === 'access_denied') {
        throw new ErrorOAuth('cancelado', 'Se canceló el inicio de sesión con Google.');
      }
      throw new ErrorOAuth('error_google', `Google devolvió un error: ${String(error).slice(0, 60)}`);
    }
    if (!state || typeof state !== 'string' || !(await this.#oauth.consumirEstado(state))) {
      throw new ErrorOAuth('state_invalido', 'La solicitud de inicio de sesión no es válida o venció (state). Intente de nuevo.');
    }
    if (!code || typeof code !== 'string') {
      throw new ErrorOAuth('sin_codigo', 'Google no envió el código de autorización.');
    }

    const perfil = await this.#google.obtenerPerfil(code);
    if (!perfil.correo) {
      throw new ErrorOAuth('sin_correo', 'Google no entregó un correo electrónico; no es posible iniciar sesión.');
    }
    if (!perfil.correoVerificado) {
      throw new ErrorOAuth('correo_no_verificado', 'El correo de la cuenta de Google no está verificado.');
    }

    const cuenta = await this.#crearOReutilizarCuenta(perfil);
    const codigo = crypto.randomBytes(32).toString('hex');
    await this.#oauth.guardarCodigo(codigo, cuenta.id, MINUTOS_CODIGO);
    return codigo;
  }

  // El correo identifica la cuenta: si existe se reutiliza, si no se crea.
  async #crearOReutilizarCuenta(perfil) {
    const datos = new Cuenta({
      correo: perfil.correo,
      nombre: perfil.nombre,
      googleId: perfil.googleId,
      fotoUrl: perfil.fotoUrl,
    });
    const existente = await this.#cuentas.buscarPorCorreo(datos.correo);
    if (existente) {
      existente.nombre = datos.nombre;
      existente.googleId = datos.googleId;
      existente.fotoUrl = datos.fotoUrl;
      return this.#cuentas.registrarIngreso(existente);
    }
    return this.#cuentas.crear(datos);
  }

  // 3. El cliente cambia el código de un solo uso por el JWT.
  async canjearCodigo(codigo) {
    if (typeof codigo !== 'string' || codigo.trim() === '') {
      throw new ErrorValidacion('codigo', 'El campo codigo es obligatorio');
    }
    if (!REGEX_CODIGO.test(codigo.trim())) {
      throw new ErrorNoAutorizado('El código es inválido, ya se usó o venció');
    }
    const cuentaId = await this.#oauth.consumirCodigo(codigo.trim());
    if (!cuentaId) {
      throw new ErrorNoAutorizado('El código es inválido, ya se usó o venció');
    }
    const cuenta = await this.#cuentas.buscarPorId(cuentaId);
    if (!cuenta) throw new ErrorNoAutorizado('La cuenta ya no existe');

    if (!env.jwtSecret) throw new Error('Falta la variable de entorno JWT_SECRET');
    const token = jwt.sign({ id: cuenta.id, correo: cuenta.correo }, env.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: env.jwtExpiracion,
    });
    return { token, tipo: 'Bearer', expiraEn: env.jwtExpiracion, cuenta: cuenta.toPerfil() };
  }

  async obtenerPerfil(cuentaId) {
    const cuenta = await this.#cuentas.buscarPorId(cuentaId);
    if (!cuenta) throw new ErrorNoEncontrado('La cuenta no existe');
    return cuenta.toPerfil();
  }
}

module.exports = AuthService;
