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
  puerto: Number(leer('PORT', 3002)),
  jwtSecret: leer('JWT_SECRET'),
  // Dirección pública HTTPS del microservicio de servicios públicos (sin / al final)
  serviciosApiUrl: (leer('SERVICIOS_API_URL', 'http://localhost:3000') || '').replace(/\/+$/, ''),
  serviciosTimeoutMs: Number(leer('SERVICIOS_TIMEOUT_MS', 30000)),
  // API de IA generativa (Google Gemini). La llave solo vive en variables de entorno.
  ia: {
    url: (leer('IA_API_URL', 'https://generativelanguage.googleapis.com/v1beta') || '').replace(/\/+$/, ''),
    modelo: leer('IA_MODELO', 'gemini-3.5-flash-lite'),
    llave: leer('IA_API_KEY'),
    timeoutMs: Number(leer('IA_TIMEOUT_MS', 25000)),
  },
  corsOrigenes: leer('CORS_ORIGINS', '*'),
};
