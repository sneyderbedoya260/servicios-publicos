// Clase de dominio Cuenta: campos privados (#) y setters que validan.
const { ErrorValidacion } = require('../utils/errores');

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

class Cuenta {
  #id = null;
  #correo;
  #nombre;
  #googleId = null;
  #fotoUrl = null;
  #fechaCreacion = null;
  #ultimoIngreso = null;

  constructor({ id = null, correo, nombre, googleId = null, fotoUrl = null, fechaCreacion = null, ultimoIngreso = null }) {
    this.id = id;
    this.correo = correo;
    this.nombre = nombre;
    this.googleId = googleId;
    this.fotoUrl = fotoUrl;
    this.#fechaCreacion = fechaCreacion;
    this.#ultimoIngreso = ultimoIngreso;
  }

  get id() {
    return this.#id;
  }

  set id(valor) {
    if (valor === null || valor === undefined) {
      this.#id = null;
      return;
    }
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero <= 0) {
      throw new ErrorValidacion('id', 'El identificador de la cuenta debe ser un entero positivo');
    }
    this.#id = numero;
  }

  get correo() {
    return this.#correo;
  }

  // El correo viene de Google, no se le pide al usuario; igual se valida el formato.
  set correo(valor) {
    if (typeof valor !== 'string' || !REGEX_CORREO.test(valor.trim())) {
      throw new ErrorValidacion('correo', 'El correo entregado por Google no tiene un formato válido');
    }
    if (valor.trim().length > 150) {
      throw new ErrorValidacion('correo', 'El correo supera los 150 caracteres');
    }
    this.#correo = valor.trim().toLowerCase();
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    let texto = typeof valor === 'string' ? valor.trim() : '';
    if (texto === '') texto = this.#correo ? this.#correo.split('@')[0] : 'Usuario';
    this.#nombre = texto.slice(0, 120); // tamaño de la columna
  }

  get googleId() {
    return this.#googleId;
  }

  set googleId(valor) {
    this.#googleId = valor ? String(valor).slice(0, 60) : null;
  }

  get fotoUrl() {
    return this.#fotoUrl;
  }

  set fotoUrl(valor) {
    this.#fotoUrl = typeof valor === 'string' && valor.length <= 500 ? valor : null;
  }

  // Lo que se muestra en el perfil: sin datos internos (googleId).
  toPerfil() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      fotoUrl: this.#fotoUrl,
      fechaCreacion: this.#fechaCreacion,
      ultimoIngreso: this.#ultimoIngreso,
    };
  }
}

module.exports = Cuenta;
