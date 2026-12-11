// Llamadas al microservicio de autenticación.
import { solicitar, URLS } from './http';

// El inicio de sesión empieza con una redirección del navegador a Google (pasando por el backend).
export function irAGoogle() {
  window.location.href = `${URLS.auth}/api/auth/google`;
}

export function canjearCodigo(codigo) {
  return solicitar('auth', '/api/auth/oauth/token', { metodo: 'POST', cuerpo: { codigo } });
}

export function obtenerPerfil() {
  return solicitar('auth', '/api/auth/perfil');
}
