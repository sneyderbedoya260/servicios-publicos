const { Router } = require('express');
const verificarToken = require('../middleware/verificarToken');
const controlador = require('../controllers/authController');

const router = Router();

router.get('/google', controlador.irAGoogle);
router.get('/google/callback', controlador.callbackGoogle);
router.post('/oauth/token', controlador.canjearToken);
router.get('/oauth/resultado', controlador.mostrarResultado);
router.get('/perfil', verificarToken, controlador.perfil);

module.exports = router;
