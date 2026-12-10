// Patrón Adapter: habla con Google (OAuth 2.0, flujo Authorization Code) y convierte
// su respuesta al formato propio del dominio: { googleId, correo, correoVerificado, nombre, fotoUrl }.
const env = require('../config/env');
const { ErrorServicioExterno, ErrorOAuth } = require('../utils/errores');

const URL_AUTORIZACION = 'https://accounts.google.com/o/oauth2/v2/auth';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const URL_USERINFO = 'https://openidconnect.googleapis.com/v1/userinfo';

class GoogleOAuthAdapter {
  #verificarConfiguracion() {
    if (!env.google.clientId || !env.google.clientSecret || !env.google.redirectUri) {
      throw new Error('Faltan GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET o GOOGLE_REDIRECT_URI');
    }
  }

  construirUrlAutorizacion(state) {
    this.#verificarConfiguracion();
    const url = new URL(URL_AUTORIZACION);
    url.searchParams.set('client_id', env.google.clientId);
    url.searchParams.set('redirect_uri', env.google.redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile'); // solo lo necesario
    url.searchParams.set('state', state);
    url.searchParams.set('prompt', 'select_account');
    return url.toString();
  }

  async obtenerPerfil(codigoGoogle) {
    this.#verificarConfiguracion();
    let tokens;
    try {
      const respuesta = await fetch(URL_TOKEN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: codigoGoogle,
          client_id: env.google.clientId,
          client_secret: env.google.clientSecret,
          redirect_uri: env.google.redirectUri,
          grant_type: 'authorization_code',
        }),
        signal: AbortSignal.timeout(10000),
      });
      tokens = await respuesta.json();
      if (!respuesta.ok) {
        console.error('Google rechazó el código:', tokens.error, tokens.error_description);
        throw new ErrorOAuth('codigo_google_invalido', 'Google no aceptó el código de autorización. Intente iniciar sesión de nuevo.');
      }
    } catch (err) {
      if (err instanceof ErrorOAuth) throw err;
      console.error('Error al pedir el token a Google:', err.message);
      throw new ErrorServicioExterno('Google no respondió al validar el inicio de sesión', 502);
    }

    let datos;
    try {
      const respuesta = await fetch(URL_USERINFO, {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!respuesta.ok) throw new Error(`userinfo respondió ${respuesta.status}`);
      datos = await respuesta.json();
    } catch (err) {
      console.error('Error al pedir el perfil a Google:', err.message);
      throw new ErrorServicioExterno('Google no entregó los datos del perfil', 502);
    }

    // Conversión al formato del dominio
    return {
      googleId: datos.sub || null,
      correo: datos.email || null,
      correoVerificado: datos.email_verified !== false,
      nombre: datos.name || '',
      fotoUrl: datos.picture || null,
    };
  }
}

module.exports = GoogleOAuthAdapter;
