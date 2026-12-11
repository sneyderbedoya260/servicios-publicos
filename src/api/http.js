// Todas las llamadas HTTP pasan por aquí: agrega el token, interpreta los errores
// del backend y los convierte en mensajes legibles (nunca se muestra el JSON crudo).

export const URLS = {
  auth: (import.meta.env.VITE_AUTH_URL || 'http://localhost:3001').replace(/\/+$/, ''),
  servicios: (import.meta.env.VITE_SERVICIOS_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  reportes: (import.meta.env.VITE_REPORTES_URL || 'http://localhost:3002').replace(/\/+$/, ''),
};

const CLAVE_TOKEN = 'token';

export function obtenerToken() {
  return localStorage.getItem(CLAVE_TOKEN);
}

export function guardarToken(token) {
  localStorage.setItem(CLAVE_TOKEN, token);
}

export function borrarToken() {
  localStorage.removeItem(CLAVE_TOKEN);
}

// La App registra aquí qué hacer cuando el backend responde 401 (sesión vencida).
let alPerderSesion = () => {};
export function cuandoSeVenzaLaSesion(funcion) {
  alPerderSesion = funcion;
}

export class ErrorApi extends Error {
  constructor(mensaje, estado, campo = null) {
    super(mensaje);
    this.estado = estado;
    this.campo = campo;
  }
}

const MENSAJES = {
  400: 'Los datos enviados no son válidos.',
  401: 'Su sesión no es válida o venció. Inicie sesión de nuevo.',
  404: 'El registro no existe.',
  409: 'La operación no se puede realizar porque el registro está duplicado o relacionado con otros datos.',
  500: 'Ocurrió un error interno en el servidor.',
  502: 'Un servicio del que dependemos respondió con error. Intente más tarde.',
  503: 'Un servicio del que dependemos no está disponible. Intente más tarde.',
};

export async function solicitar(base, ruta, { metodo = 'GET', cuerpo, archivo = false } = {}) {
  const token = obtenerToken();
  let respuesta;
  try {
    respuesta = await fetch(`${URLS[base]}${ruta}`, {
      method: metodo,
      headers: {
        ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi('No fue posible conectar con el servidor. Revise su conexión e intente de nuevo.', 0);
  }

  if (!respuesta.ok) {
    let datos = {};
    try {
      datos = await respuesta.json();
    } catch {
      /* la respuesta no era JSON */
    }
    let mensaje = datos.error || MENSAJES[respuesta.status] || `Error ${respuesta.status}`;
    if (datos.campo) mensaje = `${mensaje} (campo: ${datos.campo})`;
    if (respuesta.status === 401 && token) alPerderSesion(mensaje);
    throw new ErrorApi(mensaje, respuesta.status, datos.campo);
  }

  if (archivo) {
    const blob = await respuesta.blob();
    const disposicion = respuesta.headers.get('Content-Disposition') || '';
    const nombre = /filename="([^"]+)"/.exec(disposicion)?.[1] || 'reporte.pdf';
    return { blob, nombre };
  }
  return respuesta.json();
}
