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

class ErrorConflicto extends ErrorApp {
  constructor(mensaje) {
    super(mensaje, 409);
  }
}

class ErrorServicioExterno extends ErrorApp {
  constructor(mensaje = 'Un servicio externo no respondió', estado = 503) {
    super(mensaje, estado);
  }
}

module.exports = { ErrorApp, ErrorValidacion, ErrorNoAutorizado, ErrorNoEncontrado, ErrorConflicto, ErrorServicioExterno };
