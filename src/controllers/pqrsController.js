// Controladores de PQRS.
const PqrsService = require('../services/PqrsService');

const servicio = new PqrsService();

async function listar(req, res, next) {
  try {
    res.json(await servicio.listar());
  } catch (err) {
    next(err);
  }
}

async function obtener(req, res, next) {
  try {
    res.json(await servicio.obtener(req.params.id));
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

async function responder(req, res, next) {
  try {
    res.json(await servicio.responder(req.params.id, req.body, req.usuario));
  } catch (err) {
    next(err);
  }
}

async function eliminar(req, res, next) {
  try {
    await servicio.eliminar(req.params.id);
    res.json({ mensaje: 'PQRS eliminada' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listar, obtener, crear, actualizar, responder, eliminar };
