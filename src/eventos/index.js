// Configura el patrón Observador: toma el único sujeto (Singleton) y le suscribe los observadores.
// Los services hacen require('../eventos') y solo llaman a eventos.notificar(...).
const EventosNegocio = require('./EventosNegocio');
const { RegistroAuditoria, AlertaConsumoAlto } = require('./observadores');

const eventos = EventosNegocio.obtenerInstancia();
eventos.suscribir(new RegistroAuditoria());
eventos.suscribir(new AlertaConsumoAlto(30)); // avisa si el consumo sube 30 % o más

module.exports = eventos;
