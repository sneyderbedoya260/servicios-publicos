// Pantalla de servicios contratados de un cliente: listar, crear, editar y eliminar.
import { useEffect, useState } from 'react';
import Campo from '../components/Campo';
import Tabla from '../components/Tabla';
import SelectorCliente from '../components/SelectorCliente';
import * as api from '../api/serviciosApi';

const TIPOS = [
  { valor: 'Acueducto', texto: 'Acueducto' },
  { valor: 'Energía', texto: 'Energía' },
  { valor: 'Gas', texto: 'Gas' },
];
const VACIO = { tipo: 'Acueducto', numeroMedidor: '', activo: true };

export default function Servicios({ avisar }) {
  const [clienteId, setClienteId] = useState('');
  const [servicios, setServicios] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editandoId, setEditandoId] = useState(null);

  const cargar = (id = clienteId) => {
    if (!id) return setServicios([]);
    api.listarServiciosDeCliente(id).then(setServicios).catch((e) => avisar('error', e.message));
  };
  useEffect(() => {
    cargar(clienteId);
    setEditandoId(null);
    setForm(VACIO);
  }, [clienteId]);

  async function guardar(e) {
    e.preventDefault();
    try {
      if (editandoId) {
        await api.actualizarServicio(editandoId, form);
        avisar('exito', 'Servicio actualizado');
      } else {
        await api.crearServicio({ ...form, clienteId: Number(clienteId) });
        avisar('exito', 'Servicio contratado creado');
      }
      setForm(VACIO);
      setEditandoId(null);
      cargar();
    } catch (err) {
      avisar('error', err.message);
    }
  }

  async function eliminar(servicio) {
    if (!window.confirm(`¿Eliminar el servicio de ${servicio.tipo}?`)) return;
    try {
      await api.eliminarServicio(servicio.id);
      avisar('exito', 'Servicio eliminado');
      cargar();
    } catch (err) {
      avisar('error', err.message);
    }
  }

  return (
    <section>
      <h2>Servicios contratados</h2>
      <SelectorCliente valor={clienteId} alCambiar={setClienteId} alError={(m) => avisar('error', m)} />

      {clienteId && (
        <>
          <form onSubmit={guardar} className="formulario">
            <h3>{editandoId ? `Editar servicio N.° ${editandoId}` : 'Nuevo servicio'}</h3>
            <Campo etiqueta="Tipo" tipo="select" opciones={TIPOS} valor={form.tipo} alCambiar={(v) => setForm({ ...form, tipo: v })} />
            <Campo etiqueta="Número de medidor" valor={form.numeroMedidor} alCambiar={(v) => setForm({ ...form, numeroMedidor: v })} />
            <Campo etiqueta="Activo" tipo="checkbox" valor={form.activo} alCambiar={(v) => setForm({ ...form, activo: v })} />
            <div className="acciones">
              <button type="submit">{editandoId ? 'Guardar cambios' : 'Crear servicio'}</button>
              {editandoId && (
                <button type="button" className="secundario" onClick={() => { setEditandoId(null); setForm(VACIO); }}>
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <Tabla
            filas={servicios}
            columnas={[
              { titulo: 'N.°', valor: (s) => s.id },
              { titulo: 'Tipo', valor: (s) => s.tipo },
              { titulo: 'Medidor', valor: (s) => s.numeroMedidor },
              { titulo: 'Unidad', valor: (s) => s.unidad },
              { titulo: 'Estado', valor: (s) => (s.activo ? 'Activo' : 'Inactivo') },
              { titulo: 'Desde', valor: (s) => s.fechaInicio },
              {
                titulo: 'Acciones',
                valor: (s) => (
                  <>
                    <button type="button" className="secundario" onClick={() => { setEditandoId(s.id); setForm({ tipo: s.tipo, numeroMedidor: s.numeroMedidor, activo: s.activo }); }}>
                      Editar
                    </button>{' '}
                    <button type="button" className="peligro" onClick={() => eliminar(s)}>Eliminar</button>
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
