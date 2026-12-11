// Controladores de consumos y facturas.
const ConsumoService = require('../services/ConsumoService');

const servicio = new ConsumoService();

async function listarPorServicio(req, res, next) {
  try {
    res.json(await servicio.listarPorServicio(req.params.servicioId));
  } catch (err) {
    next(err);
  }
}

async function crear(req, res, next) {
  try {
    res.status(201).json(await servicio.crear(req.body, req.usuario));
  } catch (err) {
    next(err);
  }
}

async function actualizar(req, res, next) {
  try {
    res.json(await servicio.actualizar(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
}

async function eliminar(req, res, next) {
  try {
    await servicio.eliminar(req.params.id);
    res.json({ mensaje: 'Consumo eliminado' });
  } catch (err) {
    next(err);
  }
}

// ---------- Facturas ----------

async function listarFacturasDeCliente(req, res, next) {
  try {
    res.json(await servicio.listarFacturasDeCliente(req.params.clienteId));
  } catch (err) {
    next(err);
  }
}

async function obtenerFactura(req, res, next) {
  try {
    res.json(await servicio.obtenerFactura(req.params.id));
  } catch (err) {
    next(err);
  }
}

async function crearFactura(req, res, next) {
  try {
    res.status(201).json(await servicio.crearFactura(req.body, req.usuario));
  } catch (err) {
    next(err);
  }
}

async function pagarFactura(req, res, next) {
  try {
    res.json(await servicio.pagarFactura(req.params.id, req.usuario));
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listarPorServicio,
  crear,
  actualizar,
  eliminar,
  listarFacturasDeCliente,
  obtenerFactura,
  crearFactura,
  pagarFactura,
};
