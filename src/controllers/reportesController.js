// Controladores de reportes: validan la entrada, llaman a la fachada y envían el PDF.
const ReportesFacade = require('../services/ReportesFacade');
const { ErrorValidacion } = require('../utils/errores');

const fachada = new ReportesFacade();

function idPositivo(valor, campo) {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero <= 0 || numero > 2147483647) {
    throw new ErrorValidacion(campo, `El parámetro ${campo} debe ser un número entero positivo`);
  }
  return numero;
}

function token(req) {
  return req.headers.authorization.split(' ')[1];
}

// El PDF solo se envía cuando está completo; si algo falla antes, se responde JSON con el error.
function enviarPdf(res, { pdf, nombreArchivo }) {
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${nombreArchivo}"`,
    'Content-Length': pdf.length,
  });
  res.status(200).send(pdf);
}

async function factura(req, res, next) {
  try {
    const id = idPositivo(req.params.facturaId, 'facturaId');
    enviarPdf(res, await fachada.generarReporteFactura(id, req.usuario, token(req)));
  } catch (err) {
    next(err);
  }
}

async function consumos(req, res, next) {
  try {
    const id = idPositivo(req.params.clienteId, 'clienteId');
    enviarPdf(res, await fachada.generarReporteConsumos(id, req.usuario, token(req)));
  } catch (err) {
    next(err);
  }
}

async function pqrs(req, res, next) {
  try {
    enviarPdf(res, await fachada.generarReportePqrs(req.usuario, token(req)));
  } catch (err) {
    next(err);
  }
}

module.exports = { factura, consumos, pqrs };
