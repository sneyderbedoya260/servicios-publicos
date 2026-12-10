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
  puerto: Number(leer('PORT', 3001)),
  databaseUrl: leer('DATABASE_URL'),
  // En Vercel (pooler modo transaction, puerto 6543) no se usan sentencias preparadas.
  dbPrepare: leer('DB_PREPARE', 'true') === 'true',
  jwtSecret: leer('JWT_SECRET'),
  jwtExpiracion: leer('JWT_EXPIRES_IN', '8h'),
  google: {
    clientId: leer('GOOGLE_CLIENT_ID'),
    clientSecret: leer('GOOGLE_CLIENT_SECRET'),
    redirectUri: leer('GOOGLE_REDIRECT_URI'),
  },
  // Dirección del frontend a la que se regresa con el código de un solo uso.
  appRedirectUrl: leer('APP_REDIRECT_URL'),
  corsOrigenes: leer('CORS_ORIGINS', '*'),
};
