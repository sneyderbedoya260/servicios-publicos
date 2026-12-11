// Reglas de validación reutilizables. Si un dato no cumple, se lanza un 400 indicando el campo.
const { ErrorValidacion } = require('./errores');

const TIPOS_SERVICIO = ['Acueducto', 'Energía', 'Gas'];
const TIPOS_PQRS = ['Petición', 'Queja', 'Reclamo', 'Sugerencia'];

function sinTildes(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Fecha de hoy en Colombia, como AAAA-MM-DD
function hoyColombia() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

function idPositivo(valor, campo = 'id') {
  const numero = Number(valor);
  if (valor === null || valor === undefined || valor === '' || !Number.isInteger(numero) || numero <= 0 || numero > 2147483647) {
    throw new ErrorValidacion(campo, `El campo ${campo} debe ser un número entero positivo`);
  }
  return numero;
}

function textoObligatorio(valor, campo, maximo) {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ErrorValidacion(campo, `El campo ${campo} es obligatorio`);
  }
  const texto = valor.trim();
  if (texto.length > maximo) {
    throw new ErrorValidacion(campo, `El campo ${campo} no puede superar ${maximo} caracteres`);
  }
  return texto;
}

function textoOpcional(valor, campo, maximo) {
  if (valor === null || valor === undefined || (typeof valor === 'string' && valor.trim() === '')) return null;
  return textoObligatorio(String(valor), campo, maximo);
}

function documento(valor) {
  const texto = textoObligatorio(valor === undefined || valor === null ? valor : String(valor), 'documento', 15);
  if (!/^[0-9]{5,15}$/.test(texto)) {
    throw new ErrorValidacion('documento', 'El documento debe tener solo números (entre 5 y 15 dígitos)');
  }
  return texto;
}

function telefonoOpcional(valor) {
  const texto = textoOpcional(valor, 'telefono', 20);
  if (texto && !/^[0-9+\-\s]{7,20}$/.test(texto)) {
    throw new ErrorValidacion('telefono', 'El teléfono solo puede tener números, espacios, + o -');
  }
  return texto;
}

function correoOpcional(valor) {
  const texto = textoOpcional(valor, 'correo', 120);
  if (texto && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(texto)) {
    throw new ErrorValidacion('correo', 'El correo no tiene un formato válido');
  }
  return texto ? texto.toLowerCase() : null;
}

function tipoServicio(valor) {
  if (typeof valor !== 'string') {
    throw new ErrorValidacion('tipo', 'El tipo de servicio es obligatorio (Acueducto, Energía o Gas)');
  }
  const encontrado = TIPOS_SERVICIO.find((tipo) => sinTildes(tipo) === sinTildes(valor.trim()));
  if (!encontrado) {
    throw new ErrorValidacion('tipo', 'El tipo de servicio debe ser Acueducto, Energía o Gas');
  }
  return encontrado;
}

function tipoPqrs(valor) {
  if (typeof valor !== 'string') {
    throw new ErrorValidacion('tipo', 'El tipo de PQRS es obligatorio (Petición, Queja, Reclamo o Sugerencia)');
  }
  const encontrado = TIPOS_PQRS.find((tipo) => sinTildes(tipo) === sinTildes(valor.trim()));
  if (!encontrado) {
    throw new ErrorValidacion('tipo', 'El tipo de PQRS debe ser Petición, Queja, Reclamo o Sugerencia');
  }
  return encontrado;
}

function numeroPositivo(valor, campo, maximo = 9999999999) {
  const numero = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (typeof numero !== 'number' || !Number.isFinite(numero) || numero <= 0) {
    throw new ErrorValidacion(campo, `El campo ${campo} debe ser un número positivo`);
  }
  if (numero > maximo) {
    throw new ErrorValidacion(campo, `El campo ${campo} no puede ser mayor que ${maximo}`);
  }
  return Math.round(numero * 100) / 100;
}

function fechaNoFutura(valor, campo) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    throw new ErrorValidacion(campo, `El campo ${campo} debe ser una fecha con formato AAAA-MM-DD`);
  }
  const fecha = new Date(`${valor}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
    throw new ErrorValidacion(campo, `El campo ${campo} no es una fecha válida`);
  }
  if (valor > hoyColombia()) {
    throw new ErrorValidacion(campo, `El campo ${campo} no puede ser una fecha futura`);
  }
  if (valor < '2000-01-01') {
    throw new ErrorValidacion(campo, `El campo ${campo} es demasiado antiguo`);
  }
  return valor;
}

function periodo(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(valor)) {
    throw new ErrorValidacion('periodo', 'El periodo debe tener el formato AAAA-MM (por ejemplo 2026-11)');
  }
  if (valor > hoyColombia().slice(0, 7)) {
    throw new ErrorValidacion('periodo', 'El periodo no puede ser un mes futuro');
  }
  if (valor < '2000-01') {
    throw new ErrorValidacion('periodo', 'El periodo es demasiado antiguo');
  }
  return valor;
}

module.exports = {
  TIPOS_SERVICIO,
  TIPOS_PQRS,
  hoyColombia,
  idPositivo,
  textoObligatorio,
  textoOpcional,
  documento,
  telefonoOpcional,
  correoOpcional,
  tipoServicio,
  tipoPqrs,
  numeroPositivo,
  fechaNoFutura,
  periodo,
};
