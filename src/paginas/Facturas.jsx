// Pantalla de facturas: generar una factura desde un consumo, marcarla como pagada y descargar su PDF.
// El valor lo calcula el servidor; aquí solo se elige el consumo.
import { useEffect, useRef, useState } from 'react';
import Campo from '../components/Campo';
import Tabla from '../components/Tabla';
import SelectorCliente from '../components/SelectorCliente';
import * as api from '../api/serviciosApi';
import { descargarFactura } from '../api/reportesApi';

const pesos = (v) => `$ ${Number(v).toLocaleString('es-CO')}`;

export default function Facturas({ avisar }) {
  const [clienteId, setClienteId] = useState('');
  const [facturas, setFacturas] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [consumosSinFactura, setConsumosSinFactura] = useState([]);
  const [consumoId, setConsumoId] = useState('');
  const [cargando, setCargando] = useState(false);
  const [generando, setGenerando] = useState(false);
  // Cliente elegido ahora: si cambia mientras se carga, se descarta la respuesta vieja.
  const clienteActual = useRef('');
  clienteActual.current = clienteId;

  async function cargar(id = clienteId) {
    if (!id) {
      setFacturas([]);
      setConsumosSinFactura([]);
      return;
    }
    setCargando(true);
    try {
      const [lista, servs] = await Promise.all([api.listarFacturas(id), api.listarServiciosDeCliente(id)]);
      if (String(clienteActual.current) !== String(id)) return;
      setFacturas(lista);
      setServicios(servs);
      const facturados = new Set(lista.map((f) => f.consumoId));
      const pendientes = [];
      for (const s of servs) {
        const consumos = await api.listarConsumos(s.id);
        consumos.filter((c) => !facturados.has(c.id)).forEach((c) => pendientes.push({ ...c, tipo: s.tipo, unidad: s.unidad }));
      }
      if (String(clienteActual.current) !== String(id)) return;
      setConsumosSinFactura(pendientes);
      // Conserva la selección si ese consumo sigue pendiente (la lista se recarga en segundo plano).
      setConsumoId((actual) => (pendientes.some((c) => String(c.id) === String(actual)) ? actual : ''));
    } catch (err) {
      avisar('error', err.message);
    } finally {
      setCargando(false);
    }
  }
  useEffect(() => {
    cargar(clienteId);
  }, [clienteId]);

  async function generar(e) {
    e.preventDefault();
    if (!consumoId) {
      avisar('error', 'Seleccione el consumo que desea facturar.');
      return;
    }
    setGenerando(true);
    try {
      const factura = await api.crearFactura(Number(consumoId));
      avisar('exito', `Factura N.° ${factura.id} generada por ${pesos(factura.valorTotal)}`);
      setConsumoId('');
      await cargar();
    } catch (err) {
      avisar('error', err.message);
    } finally {
      setGenerando(false);
    }
  }

  async function pagar(factura) {
    try {
      await api.pagarFactura(factura.id);
      avisar('exito', `Factura N.° ${factura.id} marcada como pagada`);
      cargar();
    } catch (err) {
      avisar('error', err.message);
    }
  }

  async function pdf(factura) {
    try {
      avisar('info', 'Generando el PDF...');
      const nombre = await descargarFactura(factura.id);
      avisar('exito', `Descargado: ${nombre}`);
    } catch (err) {
      avisar('error', err.message);
    }
  }

  const tipoDe = (f) => servicios.find((s) => s.id === f.servicioId)?.tipo || f.servicioId;

  return (
    <section>
      <h2>Facturas</h2>
      <SelectorCliente valor={clienteId} alCambiar={setClienteId} alError={(m) => avisar('error', m)} />
      {clienteId && (
        <>
          <form onSubmit={generar} className="formulario">
            <h3>Generar factura</h3>
            <Campo
              etiqueta="Consumo sin facturar"
              tipo="select"
              valor={consumoId}
              alCambiar={setConsumoId}
              opciones={[
                { valor: '', texto: cargando ? 'Cargando consumos...' : consumosSinFactura.length ? '-- Seleccione un consumo --' : 'No hay consumos pendientes de facturar' },
                ...consumosSinFactura.map((c) => ({ valor: c.id, texto: `${c.tipo} - periodo ${c.periodo} - ${c.cantidad} ${c.unidad}` })),
              ]}
            />
            <div className="acciones">
              <button type="submit" disabled={!consumoId || cargando || generando}>
                {generando ? 'Generando...' : 'Generar factura (el valor lo calcula el servidor)'}
              </button>
            </div>
          </form>

          <Tabla
            filas={facturas}
            columnas={[
              { titulo: 'N.°', valor: (f) => f.id },
              { titulo: 'Servicio', valor: tipoDe },
              { titulo: 'Periodo', valor: (f) => f.periodo },
              { titulo: 'Consumo', valor: (f) => `${f.consumo} ${f.unidad}` },
              { titulo: 'Valor total', valor: (f) => pesos(f.valorTotal) },
              { titulo: 'Estado', valor: (f) => (f.estado === 'pagada' ? 'Pagada' : `Pendiente (vence ${f.fechaVencimiento})`) },
              {
                titulo: 'Acciones',
                valor: (f) => (
                  <>
                    {f.estado === 'pendiente' && <button type="button" onClick={() => pagar(f)}>Marcar pagada</button>}{' '}
                    <button type="button" className="secundario" onClick={() => pdf(f)}>PDF</button>
                  </>
                ),
              },
            ]}
          />
        </>
      )}
    </section>
  );
}
