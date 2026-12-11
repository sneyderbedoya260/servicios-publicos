// Lee las variables de entorno en un solo lugar.
// En local vienen del archivo .env; en producción, del panel de Vercel.
require('dotenv').config({ quiet: true });

// Una variable vacía cuenta como no definida.
function leer(nombre, porDefecto = undefined) {
  const valor = process.env[nombre];
  if (valor === undefined || valor.trim() === '') return porDefecto;
  return valor.trim();
}

module.exports = {
  puerto: Number(leer('PORT', 3000)),
  databaseUrl: leer('DATABASE_URL'),
  // En Vercel (pooler modo transaction, puerto 6543) no se usan sentencias preparadas.
  dbPrepare: leer('DB_PREPARE', 'true') === 'true',
  jwtSecret: leer('JWT_SECRET'),
  // API REST externa gratuita (Open-Meteo, no exige llave)
  climaApiUrl: leer('CLIMA_API_URL', 'https://archive-api.open-meteo.com/v1/archive'),
  geocodingApiUrl: leer('GEOCODING_API_URL', 'https://geocoding-api.open-meteo.com/v1/search'),
  climaTimeoutMs: Number(leer('CLIMA_TIMEOUT_MS', 4000)),
  corsOrigenes: leer('CORS_ORIGINS', '*'),
};
