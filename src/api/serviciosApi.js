// Llamadas al microservicio de gestión de servicios públicos.
import { solicitar } from './http';

const s = (ruta, opciones) => solicitar('servicios', ruta, opciones);

// Clientes
export const listarClientes = () => s('/api/clientes');
export const obtenerCliente = (id) => s(`/api/clientes/${id}`);
export const crearCliente = (datos) => s('/api/clientes', { metodo: 'POST', cuerpo: datos });
export const actualizarCliente = (id, datos) => s(`/api/clientes/${id}`, { metodo: 'PUT', cuerpo: datos });
export const eliminarCliente = (id) => s(`/api/clientes/${id}`, { metodo: 'DELETE' });

// Servicios contratados
export const listarServiciosDeCliente = (clienteId) => s(`/api/servicios/cliente/${clienteId}`);
export const crearServicio = (datos) => s('/api/servicios', { metodo: 'POST', cuerpo: datos });
export const actualizarServicio = (id, datos) => s(`/api/servicios/${id}`, { metodo: 'PUT', cuerpo: datos });
export const eliminarServicio = (id) => s(`/api/servicios/${id}`, { metodo: 'DELETE' });

// Consumos
export const listarConsumos = (servicioId) => s(`/api/consumos/servicio/${servicioId}`);
export const crearConsumo = (datos) => s('/api/consumos', { metodo: 'POST', cuerpo: datos });
export const eliminarConsumo = (id) => s(`/api/consumos/${id}`, { metodo: 'DELETE' });

// Facturas
export const listarFacturas = (clienteId) => s(`/api/facturas/cliente/${clienteId}`);
export const crearFactura = (consumoId) => s('/api/facturas', { metodo: 'POST', cuerpo: { consumoId } });
export const pagarFactura = (id) => s(`/api/facturas/${id}/pagar`, { metodo: 'PUT' });

// PQRS
export const listarPqrs = () => s('/api/pqrs');
export const crearPqrs = (datos) => s('/api/pqrs', { metodo: 'POST', cuerpo: datos });
export const actualizarPqrs = (id, datos) => s(`/api/pqrs/${id}`, { metodo: 'PUT', cuerpo: datos });
export const responderPqrs = (id, respuesta) => s(`/api/pqrs/${id}/responder`, { metodo: 'PUT', cuerpo: { respuesta } });
export const eliminarPqrs = (id) => s(`/api/pqrs/${id}`, { metodo: 'DELETE' });
