// Rutas del microservicio. Todas exigen token (middleware verificarToken).
const { Router } = require('express');
const verificarToken = require('../middleware/verificarToken');
const clientes = require('../controllers/clienteController');
const consumos = require('../controllers/consumoController');
const pqrs = require('../controllers/pqrsController');

const router = Router();
router.use(verificarToken);

// Clientes
router.get('/clientes', clientes.listar);
router.get('/clientes/:id', clientes.obtener);
router.post('/clientes', clientes.crear);
router.put('/clientes/:id', clientes.actualizar);
router.delete('/clientes/:id', clientes.eliminar);

// Servicios contratados
router.get('/servicios', clientes.listarServicios);
router.get('/servicios/cliente/:clienteId', clientes.listarServiciosDeCliente);
router.post('/servicios', clientes.crearServicio);
router.put('/servicios/:id', clientes.actualizarServicio);
router.delete('/servicios/:id', clientes.eliminarServicio);

// Consumos
router.get('/consumos/servicio/:servicioId', consumos.listarPorServicio);
router.post('/consumos', consumos.crear);
router.put('/consumos/:id', consumos.actualizar);
router.delete('/consumos/:id', consumos.eliminar);

// Facturas
router.get('/facturas/cliente/:clienteId', consumos.listarFacturasDeCliente);
router.get('/facturas/:id', consumos.obtenerFactura);
router.post('/facturas', consumos.crearFactura);
router.put('/facturas/:id/pagar', consumos.pagarFactura);

// PQRS
router.get('/pqrs', pqrs.listar);
router.get('/pqrs/:id', pqrs.obtener);
router.post('/pqrs', pqrs.crear);
router.put('/pqrs/:id', pqrs.actualizar);
router.put('/pqrs/:id/responder', pqrs.responder);
router.delete('/pqrs/:id', pqrs.eliminar);

module.exports = router;
