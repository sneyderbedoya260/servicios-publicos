// Errores propios del servicio. El manejador central los traduce a códigos HTTP.
class ErrorApp extends Error {
  constructor(mensaje, estado = 500, campo = null) {
    super(mensaje);
    this.name = this.constructor.name;
    this.estado = estado;
    this.campo = campo;
  }
}

class ErrorValidacion extends ErrorApp {
  constructor(campo, mensaje) {
    super(mensaje, 400, campo);
  }
}

class ErrorNoAutorizado extends ErrorApp {
  constructor(mensaje = 'No tiene una sesión válida') {
    super(mensaje, 401);
  }
}

class ErrorNoEncontrado extends ErrorApp {
  constructor(mensaje = 'Registro no encontrado') {
    super(mensaje, 404);
  }
}

class ErrorServicioExterno extends ErrorApp {
  constructor(mensaje = 'Un servicio externo no respondió', estado = 502) {
    super(mensaje, estado);
  }
}

// Error del flujo OAuth: se devuelve al frontend con un código corto y un mensaje claro.
class ErrorOAuth extends ErrorApp {
  constructor(codigo, mensaje) {
    super(mensaje, 400);
    this.codigo = codigo;
  }
}

module.exports = {
  ErrorApp,
  ErrorValidacion,
  ErrorNoAutorizado,
  ErrorNoEncontrado,
  ErrorServicioExterno,
  ErrorOAuth,
};
