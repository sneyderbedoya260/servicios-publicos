// Pantalla de PQRS: listar, crear, editar, responder y eliminar.
import { useEffect, useState } from 'react';
import Campo from '../components/Campo';
import Tabla from '../components/Tabla';
import SelectorCliente from '../components/SelectorCliente';
import * as api from '../api/serviciosApi';

const TIPOS = ['Petición', 'Queja', 'Reclamo', 'Sugerencia'].map((t) => ({ valor: t, texto: t }));
const VACIO = { clienteId: '', tipo: 'Petición', asunto: '', descripcion: '' };

export default function Pqrs({ avisar }) {
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [respondiendo, setRespondiendo] = useState(null);
  const [respuesta, setRespuesta] = useState('');

  const cargar = () => api.listarPqrs().then(setLista).catch((e) => avisar('error', e.message));
  useEffect(() => {
    cargar();
  }, []);

  async function guardar(e) {
    e.preventDefault();
    const datos = { ...form, clienteId: form.clienteId ? Number(form.clienteId) : '' };
    try {
      if (editandoId) {
        await api.actualizarPqrs(editandoId, datos);
        avisar('exito', 'PQRS actualizada');
      } else {
        await api.crearPqrs(datos);
        avisar('exito', 'PQRS registrada (estado: abierta)');
      }
      setForm(VACIO);
      setEditandoId(null);
      cargar();
    } catch (err) {
      avisar('error', err.message);
    }
  }

  async function enviarRespuesta(e) {
    e.preventDefault();
    try {
      await api.responderPqrs(respondiendo.id, respuesta);
      avisar('exito', `PQRS N.° ${respondiendo.id} respondida`);
      setRespondiendo(null);
      setRespuesta('');
      cargar();
    } catch (err) {
      avisar('error', err.message);
    }
  }

  async function eliminar(p) {
    if (!window.confirm(`¿Eliminar la PQRS N.° ${p.id}?`)) return;
    try {
      await api.eliminarPqrs(p.id);
      avisar('exito', 'PQRS eliminada');
      cargar();
    } catch (err) {
      avisar('error', err.message);
    }
  }

  return (
    <section>
      <h2>PQRS</h2>
      <form onSubmit={guardar} className="formulario">
        <h3>{editandoId ? `Editar PQRS N.° ${editandoId}` : 'Nueva PQRS'}</h3>
        <SelectorCliente valor={form.clienteId} alCambiar={(v) => setForm({ ...form, clienteId: v })} alError={(m) => avisar('error', m)} />
        <Campo etiqueta="Tipo" tipo="select" opciones={TIPOS} valor={form.tipo} alCambiar={(v) => setForm({ ...form, tipo: v })} />
        <Campo etiqueta="Asunto" valor={form.asunto} alCambiar={(v) => setForm({ ...form, asunto: v })} />
        <Campo etiqueta="Descripción" tipo="textarea" valor={form.descripcion} alCambiar={(v) => setForm({ ...form, descripcion: v })} />
        <div className="acciones">
          <button type="submit">{editandoId ? 'Guardar cambios' : 'Registrar PQRS'}</button>
          {editandoId && (
            <button type="button" className="secundario" onClick={() => { setEditandoId(null); setForm(VACIO); }}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      {respondiendo && (
        <form onSubmit={enviarRespuesta} className="formulario">
          <h3>Responder PQRS N.° {respondiendo.id}: {respondiendo.asunto}</h3>
          <p>{respondiendo.descripcion}</p>
          <Campo etiqueta="Respuesta" tipo="textarea" valor={respuesta} alCambiar={setRespuesta} />
          <div className="acciones">
            <button type="submit">Registrar respuesta</button>
            <button type="button" className="secundario" onClick={() => setRespondiendo(null)}>Cancelar</button>
          </div>
        </form>
      )}

      <Tabla
        filas={lista}
        columnas={[
          { titulo: 'N.°', valor: (p) => p.id },
          { titulo: 'Cliente', valor: (p) => p.clienteNombre },
          { titulo: 'Tipo', valor: (p) => p.tipo },
          { titulo: 'Asunto', valor: (p) => p.asunto },
          { titulo: 'Estado', valor: (p) => (p.estado === 'abierta' ? 'Abierta' : 'Respondida') },
          { titulo: 'Fecha', valor: (p) => new Date(p.fechaCreacion).toLocaleDateString('es-CO') },
          {
            titulo: 'Acciones',
            valor: (p) => (
              <>
                {p.estado === 'abierta' && (
                  <>
                    <button type="button" className="secundario" onClick={() => { setEditandoId(p.id); setForm({ clienteId: String(p.clienteId), tipo: p.tipo, asunto: p.asunto, descripcion: p.descripcion }); }}>
                      Editar
                    </button>{' '}
                    <button type="button" onClick={() => { setRespondiendo(p); setRespuesta(''); }}>Responder</button>{' '}
                  </>
                )}
                <button type="button" className="peligro" onClick={() => eliminar(p)}>Eliminar</button>
              </>
            ),
          },
        ]}
      />
    </section>
  );
}
