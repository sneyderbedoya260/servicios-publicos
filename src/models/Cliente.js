// Clase de dominio Cliente: campos privados y setters que validan.
// El estado (1 activo / 0 eliminado) no se toma de lo que envíe el cliente.
const validar = require('../utils/validaciones');

class Cliente {
  #id = null;
  #documento;
  #nombre;
  #direccion;
  #ciudad;
  #telefono = null;
  #correo = null;
  #estado = 1;
  #cuentaId = null;
  #fechaRegistro = null;

  constructor({ documento, nombre, direccion, ciudad, telefono = null, correo = null }) {
    this.documento = documento;
    this.nombre = nombre;
    this.direccion = direccion;
    this.ciudad = ciudad;
    this.telefono = telefono;
    this.correo = correo;
  }

  // Crea la entidad desde una fila de la base de datos (datos ya confiables).
  static desdeFila(fila) {
    const cliente = new Cliente(fila);
    cliente.#id = fila.id;
    cliente.#estado = fila.estado;
    cliente.#cuentaId = fila.cuenta_id;
    cliente.#fechaRegistro = fila.fecha_registro;
    return cliente;
  }

  get id() { return this.#id; }
  get estado() { return this.#estado; }
  get fechaRegistro() { return this.#fechaRegistro; }

  get cuentaId() { return this.#cuentaId; }
  set cuentaId(valor) { this.#cuentaId = validar.idPositivo(valor, 'cuentaId'); }

  get documento() { return this.#documento; }
  set documento(valor) { this.#documento = validar.documento(valor); }

  get nombre() { return this.#nombre; }
  set nombre(valor) { this.#nombre = validar.textoObligatorio(valor, 'nombre', 100); }

  get direccion() { return this.#direccion; }
  set direccion(valor) { this.#direccion = validar.textoObligatorio(valor, 'direccion', 150); }

  get ciudad() { return this.#ciudad; }
  set ciudad(valor) { this.#ciudad = validar.textoObligatorio(valor, 'ciudad', 60); }

  get telefono() { return this.#telefono; }
  set telefono(valor) { this.#telefono = validar.telefonoOpcional(valor); }

  get correo() { return this.#correo; }
  set correo(valor) { this.#correo = validar.correoOpcional(valor); }

  toJSON() {
    return {
      id: this.#id,
      documento: this.#documento,
      nombre: this.#nombre,
      direccion: this.#direccion,
      ciudad: this.#ciudad,
      telefono: this.#telefono,
      correo: this.#correo,
      estado: this.#estado,
      fechaRegistro: this.#fechaRegistro,
    };
  }
}

module.exports = Cliente;
