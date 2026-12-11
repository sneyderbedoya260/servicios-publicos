// Pantalla de consumos: registrar una lectura y ver el dato de clima que trajo la API externa.
import { useEffect, useRef, useState } from 'react';
import Campo from '../components/Campo';
import Tabla from '../components/Tabla';
import SelectorCliente from '../components/SelectorCliente';
import * as api from '../api/serviciosApi';

function hoy() {
  return new Date().toLocaleDateString('en-CA');
}

function mesAnterior() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return d.toLocaleDateString('en-CA').slice(0, 7);
}

const textoClima = (c) =>
  c.clima?.temperaturaPromedio == null ? 'Sin dato' : `${c.clima.temperaturaPromedio} °C / ${c.clima.precipitacionTotal} mm`;

export default function Consumos({ avisar }) {
  const [clienteId, setClienteId] = useState('');
  const [servicios, setServicios] = useState([]);
  const [servicioId, setServicioId] = useState('');
  const [consumos, setConsumos] = useState([]);
  const [form, setForm] = useState({ periodo: mesAnterior(), fechaLectura: hoy(), cantidad: '' });
  const [resultado, setResultado] = useState(null);
  const [guardando, setGuardando] = useState(false);
  // Selección actual: evita que una respuesta vieja (de otro cliente o servicio) pise la lista.
  const actual = useRef({ clienteId: '', servicioId: '' });
  actual.current = { clienteId, servicioId };

  useEffect(() => {
    setServicioId('');
    setServicios([]);
    setResultado(null);
    if (clienteId) {
      api
        .listarServiciosDeCliente(clienteId)
        .then((lista) => {
          if (String(actual.current.clienteId) === String(clienteId)) setServicios(lista);
        })
        .catch((e) => avisar('error', e.message));
    }
  }, [clienteId]);

  const cargar = (id = servicioId) => {
    if (!id) return setConsumos([]);
    api
      .listarConsumos(id)
      .then((lista) => {
        if (String(actual.current.servicioId) === String(id)) setConsumos(lista);
      })
      .catch((e) => avisar('error', e.message));
  };
  useEffect(() => cargar(servicioId), [servicioId]);

  const servicio = servicios.find((s) => String(s.id) === String(servicioId));

  async function registrar(e) {
    e.preventDefault();
    setGuardando(true);
    setResultado(null);
    try {
      const creado = await api.crearConsumo({
        servicioId: Number(servicioId),
        periodo: form.periodo,
        fechaLectura: form.fechaLectura,
        cantidad: form.cantidad === '' ? '' : Number(form.cantidad),
      });
      setResultado(creado);
      avisar('exito', 'Consumo registrado');
      setForm((f) => ({ ...f, cantidad: '' }));
      cargar();
    } catch (err) {
      avisar('error', err.message);
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(consumo) {
    if (!window.confirm(`¿Eliminar el consumo del periodo ${consumo.periodo}?`)) return;
    try {
      await api.eliminarConsumo(consumo.id);
      avisar('exito', 'Consumo eliminado');
      cargar();
    } catch (err) {
      avisar('error', err.message);
    }
  }

  return (
    <section>
      <h2>Consumos (lecturas)</h2>
      <SelectorCliente valor={clienteId} alCambiar={setClienteId} alError={(m) => avisar('error', m)} />
      {clienteId && (
        <Campo
          etiqueta="Servicio"
          tipo="select"
          valor={servicioId}
          alCambiar={setServicioId}
          opciones={[{ valor: '', texto: '-- Seleccione un servicio --' }, ...servicios.map((s) => ({ valor: s.id, texto: `${s.tipo} - ${s.numeroMedidor}${s.activo ? '' : ' (inactivo)'}` }))]}
        />
      )}

      {servicio && (
        <>
          <form onSubmit={registrar} className="formulario">
            <h3>Registrar consumo de {servicio.tipo}</h3>
            <Campo etiqueta="Periodo" tipo="month" valor={form.periodo} alCambiar={(v) => setForm({ ...form, periodo: v })} max={hoy().slice(0, 7)} />
            <Campo etiqueta="Fecha de lectura" tipo="date" valor={form.fechaLectura} alCambiar={(v) => setForm({ ...form, fechaLectura: v })} max={hoy()} />
            <Campo etiqueta={`Consumo (${servicio.unidad})`} tipo="number" step="0.01" min="0" valor={form.cantidad} alCambiar={(v) => setForm({ ...form, cantidad: v })} />
            <div className="acciones">
              <button type="submit" disabled={guardando}>{guardando ? 'Registrando y consultando el clima...' : 'Registrar consumo'}</button>
            </div>
          </form>

          {resultado && (
            <div className="caja">
              <strong>Dato traído por la API REST externa (Open-Meteo) para {resultado.ciudad}, periodo {resultado.periodo}:</strong>
              {resultado.clima.temperaturaPromedio == null ? (
                <p>{resultado.aviso || 'Sin dato de clima.'}</p>
              ) : (
                <ul>
                  <li>Temperatura promedio: {resultado.clima.temperaturaPromedio} °C</li>
                  <li>Precipitación total: {resultado.clima.precipitacionTotal} mm</li>
                  <li>Fuente: {resultado.clima.fuente}</li>
                </ul>
              )}
            </div>
          )}

          <Tabla
            filas={consumos}
            columnas={[
              { titulo: 'Periodo', valor: (c) => c.periodo },
              { titulo: 'Fecha de lectura', valor: (c) => c.fechaLectura },
              { titulo: `Consumo (${servicio.unidad})`, valor: (c) => c.cantidad },
              { titulo: 'Clima (temp. / lluvia)', valor: textoClima },
              { titulo: 'Acciones', valor: (c) => <button type="button" className="peligro" onClick={() => eliminar(c)}>Eliminar</button> },
            ]}
          />
        </>
      )}
    </section>
  );
}
