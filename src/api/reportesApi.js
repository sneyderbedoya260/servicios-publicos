// Llamadas al microservicio de reportes: descargan el PDF.
import { solicitar } from './http';

function descargar({ blob, nombre }) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return nombre;
}

export async function descargarFactura(facturaId) {
  return descargar(await solicitar('reportes', `/api/reportes/factura/${facturaId}`, { archivo: true }));
}

export async function descargarConsumos(clienteId) {
  return descargar(await solicitar('reportes', `/api/reportes/consumos/${clienteId}`, { archivo: true }));
}

export async function descargarPqrs() {
  return descargar(await solicitar('reportes', '/api/reportes/pqrs', { archivo: true }));
}
