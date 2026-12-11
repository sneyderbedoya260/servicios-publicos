// Controladores de clientes y servicios contratados (sin SQL: solo req/res y llamado al service).
const ClienteService = require('../services/ClienteService');

const servicio = new ClienteService();

async function listar(req, res, next) {
  try {
    res.json(await servicio.listar());
  } catch (err) {
    next(err);
  }
}

async function obtener(req, res, next) {
  try {
    res.json(await servicio.obtenerConServicios(req.params.id));
  } catch (err) {
    next(err);
  }
}

async function crear(req, res, next) {
  try {
    res.status(201).json(await servicio.crear(req.body, req.usuario.id));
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
    res.json({ mensaje: 'Cliente eliminado (borrado lógico)' });
  } catch (err) {
    next(err);
  }
}

// ---------- Servicios contratados ----------

async function listarServicios(req, res, next) {
  try {
    res.json(await servicio.listarServicios());
  } catch (err) {
    next(err);
  }
}

async function listarServiciosDeCliente(req, res, next) {
  try {
    res.json(await servicio.listarServiciosDeCliente(req.params.clienteId));
  } catch (err) {
    next(err);
  }
}

async function crearServicio(req, res, next) {
  try {
    res.status(201).json(await servicio.crearServicio(req.body));
  } catch (err) {
    next(err);
  }
}

async function actualizarServicio(req, res, next) {
  try {
    res.json(await servicio.actualizarServicio(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
}

async function eliminarServicio(req, res, next) {
  try {
    await servicio.eliminarServicio(req.params.id);
    res.json({ mensaje: 'Servicio contratado eliminado' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listar,
  obtener,
  crear,
  actualizar,
  eliminar,
  listarServicios,
  listarServiciosDeCliente,
  crearServicio,
  actualizarServicio,
  eliminarServicio,
};
