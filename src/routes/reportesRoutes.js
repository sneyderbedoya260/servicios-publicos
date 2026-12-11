const { Router } = require('express');
const verificarToken = require('../middleware/verificarToken');
const controlador = require('../controllers/reportesController');

const router = Router();
router.use(verificarToken);

router.get('/factura/:facturaId', controlador.factura);
router.get('/consumos/:clienteId', controlador.consumos);
router.get('/pqrs', controlador.pqrs);

module.exports = router;
