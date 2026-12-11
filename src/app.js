// Aplicación Express del microservicio de reportes e IA (no tiene base de datos propia).
const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const reportesRoutes = require('./routes/reportesRoutes');
const manejadorErrores = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
app.use(
  cors({
    origin: env.corsOrigenes === '*' ? '*' : env.corsOrigenes.split(',').map((o) => o.trim()),
    exposedHeaders: ['Content-Disposition'], // para que el frontend lea el nombre del PDF
  }),
);
app.use(express.json({ limit: '10kb' }));

app.get('/', (req, res) => {
  res.json({ servicio: 'srv-reportes', estado: 'activo', mensaje: 'El microservicio de reportes e IA está activo' });
});

app.use('/api/reportes', reportesRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `La ruta ${req.method} ${req.path} no existe` });
});

app.use(manejadorErrores);

module.exports = app;
