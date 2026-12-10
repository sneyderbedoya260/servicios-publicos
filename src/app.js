// Aplicación Express del microservicio de autenticación.
// Capas: rutas -> middleware -> controladores -> services -> repositorios/modelos.
const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const manejadorErrores = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: env.corsOrigenes === '*' ? '*' : env.corsOrigenes.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '50kb' }));

app.get('/', (req, res) => {
  res.json({ servicio: 'srv-autenticacion', estado: 'activo', mensaje: 'El microservicio de autenticación está activo' });
});

app.use('/api/auth', authRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `La ruta ${req.method} ${req.path} no existe` });
});

app.use(manejadorErrores);

module.exports = app;
