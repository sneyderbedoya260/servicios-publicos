// Componente principal: maneja la sesión (JWT en localStorage) y la navegación por pestañas.
import { useEffect, useRef, useState } from 'react';
import Mensaje from './components/Mensaje';
import Clientes from './paginas/Clientes';
import Servicios from './paginas/Servicios';
import Consumos from './paginas/Consumos';
import Facturas from './paginas/Facturas';
import Pqrs from './paginas/Pqrs';
import Reportes from './paginas/Reportes';
import { irAGoogle, canjearCodigo, obtenerPerfil } from './api/authApi';
import { obtenerToken, guardarToken, borrarToken, cuandoSeVenzaLaSesion } from './api/http';

const PESTANAS = [
  { id: 'clientes', titulo: 'Clientes', Componente: Clientes },
  { id: 'servicios', titulo: 'Servicios contratados', Componente: Servicios },
  { id: 'consumos', titulo: 'Consumos', Componente: Consumos },
  { id: 'facturas', titulo: 'Facturas', Componente: Facturas },
  { id: 'pqrs', titulo: 'PQRS', Componente: Pqrs },
  { id: 'reportes', titulo: 'Reportes PDF', Componente: Reportes },
];

export default function App() {
  const [token, setToken] = useState(obtenerToken());
  const [perfil, setPerfil] = useState(null);
  const [pestana, setPestana] = useState('clientes');
  const [mensaje, setMensaje] = useState(null);
  const [entrando, setEntrando] = useState(false);
  const procesado = useRef(false);

  const avisar = (tipo, texto) => setMensaje({ tipo, texto });

  function cerrarSesion(texto) {
    borrarToken();
    setToken(null);
    setPerfil(null);
    if (texto) avisar('error', texto);
  }

  useEffect(() => {
    cuandoSeVenzaLaSesion((texto) => cerrarSesion(texto));
  }, []);

  // Regreso desde Google: la URL trae un código de un solo uso (nunca el JWT) o un error.
  useEffect(() => {
    if (procesado.current) return;
    procesado.current = true;
    const parametros = new URLSearchParams(window.location.search);
    const codigo = parametros.get('codigo');
    const error = parametros.get('error');
    if (!codigo && !error) return;
    window.history.replaceState({}, '', window.location.pathname);
    if (error) {
      avisar('error', parametros.get('mensaje') || 'No fue posible iniciar sesión con Google');
      return;
    }
    setEntrando(true);
    canjearCodigo(codigo)
      .then((respuesta) => {
        guardarToken(respuesta.token);
        setToken(respuesta.token);
        avisar('exito', `Bienvenido(a), ${respuesta.cuenta.nombre}`);
      })
      .catch((err) => avisar('error', err.message))
      .finally(() => setEntrando(false));
  }, []);

  useEffect(() => {
    if (token) obtenerPerfil().then(setPerfil).catch((err) => avisar('error', err.message));
  }, [token]);

  if (!token) {
    return (
      <main className="login">
        <h1>Servicios Públicos Domiciliarios</h1>
        <p>Gestión de clientes, servicios, consumos, facturas y PQRS (acueducto, energía y gas).</p>
        <Mensaje mensaje={mensaje} alCerrar={() => setMensaje(null)} />
        <button type="button" onClick={irAGoogle} disabled={entrando}>
          {entrando ? 'Entrando...' : 'Iniciar sesión con Google'}
        </button>
        <p>
          <a href="/privacidad.html">Política de privacidad</a>
        </p>
      </main>
    );
  }

  const Actual = PESTANAS.find((p) => p.id === pestana).Componente;
  return (
    <>
      <header>
        <strong>Servicios Públicos Domiciliarios</strong>
        <span>
          {perfil ? `${perfil.nombre} (${perfil.correo})` : 'Cargando perfil...'}{' '}
          <button type="button" className="secundario" onClick={() => cerrarSesion()}>
            Cerrar sesión
          </button>
        </span>
      </header>
      <nav>
        {PESTANAS.map((p) => (
          <button key={p.id} type="button" className={p.id === pestana ? 'activa' : 'secundario'} onClick={() => { setPestana(p.id); setMensaje(null); }}>
            {p.titulo}
          </button>
        ))}
      </nav>
      <main>
        <Mensaje mensaje={mensaje} alCerrar={() => setMensaje(null)} />
        <Actual avisar={avisar} />
      </main>
    </>
  );
}
