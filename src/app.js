// Aplicación Express del microservicio de gestión de servicios públicos.
// Capas: rutas -> middleware -> controladores -> services -> repositorios/modelos.
const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const rutas = require('./routes');
const manejadorErrores = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: env.corsOrigenes === '*' ? '*' : env.corsOrigenes.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '50kb' }));

app.get('/', (req, res) => {
  res.json({ servicio: 'srv-servicios', estado: 'activo', mensaje: 'El microservicio de gestión de servicios públicos está activo' });
});

app.use('/api', rutas);

app.use((req, res) => {
  res.status(404).json({ error: `La ruta ${req.method} ${req.path} no existe` });
});

app.use(manejadorErrores);

module.exports = app;
