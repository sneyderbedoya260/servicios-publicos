// Punto de entrada con npm start (local o Render). Toma el puerto de la variable PORT.
const app = require('./app');
const env = require('./config/env');

app.listen(env.puerto, () => {
  console.log(`srv-autenticacion escuchando en http://localhost:${env.puerto}`);
});
