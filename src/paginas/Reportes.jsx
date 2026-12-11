// Pantalla de reportes: pide y descarga los tres PDF del microservicio de reportes e IA.
import { useEffect, useState } from 'react';
import Campo from '../components/Campo';
import SelectorCliente from '../components/SelectorCliente';
import { listarFacturas } from '../api/serviciosApi';
import { descargarFactura, descargarConsumos, descargarPqrs } from '../api/reportesApi';

export default function Reportes({ avisar }) {
  const [clienteFactura, setClienteFactura] = useState('');
  const [facturas, setFacturas] = useState([]);
  const [facturaId, setFacturaId] = useState('');
  const [clienteConsumos, setClienteConsumos] = useState('');
  const [cargando, setCargando] = useState('');

  useEffect(() => {
    setFacturaId('');
    setFacturas([]);
    if (clienteFactura) listarFacturas(clienteFactura).then(setFacturas).catch((e) => avisar('error', e.message));
  }, [clienteFactura]);

  async function ejecutar(nombre, funcion) {
    setCargando(nombre);
    avisar('info', 'Generando el PDF... (el texto de IA puede tardar unos segundos)');
    try {
      const archivo = await funcion();
      avisar('exito', `Descargado: ${archivo}`);
    } catch (err) {
      avisar('error', err.message);
    } finally {
      setCargando('');
    }
  }

  return (
    <section>
      <h2>Reportes en PDF</h2>

      <div className="formulario">
        <h3>1. Factura</h3>
        <SelectorCliente valor={clienteFactura} alCambiar={setClienteFactura} alError={(m) => avisar('error', m)} />
        <Campo
          etiqueta="Factura"
          tipo="select"
          valor={facturaId}
          alCambiar={setFacturaId}
          opciones={[
            { valor: '', texto: facturas.length ? '-- Seleccione una factura --' : 'El cliente no tiene facturas' },
            ...facturas.map((f) => ({ valor: f.id, texto: `N.° ${f.id} - periodo ${f.periodo} - ${f.estado}` })),
          ]}
        />
        <button type="button" disabled={!facturaId || cargando} onClick={() => ejecutar('factura', () => descargarFactura(facturaId))}>
          {cargando === 'factura' ? 'Generando...' : 'Descargar factura'}
        </button>
      </div>

      <div className="formulario">
        <h3>2. Historial de consumos (con clima y análisis sugerido por IA)</h3>
        <SelectorCliente valor={clienteConsumos} alCambiar={setClienteConsumos} alError={(m) => avisar('error', m)} />
        <button type="button" disabled={!clienteConsumos || cargando} onClick={() => ejecutar('consumos', () => descargarConsumos(clienteConsumos))}>
          {cargando === 'consumos' ? 'Generando...' : 'Descargar historial'}
        </button>
      </div>

      <div className="formulario">
        <h3>3. PQRS (con borradores de respuesta sugeridos por IA)</h3>
        <button type="button" disabled={!!cargando} onClick={() => ejecutar('pqrs', descargarPqrs)}>
          {cargando === 'pqrs' ? 'Generando...' : 'Descargar reporte de PQRS'}
        </button>
      </div>
    </section>
  );
}
