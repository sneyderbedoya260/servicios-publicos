// Pantalla de clientes: listar, crear, editar y eliminar (borrado lógico).
import { useEffect, useState } from 'react';
import Campo from '../components/Campo';
import Tabla from '../components/Tabla';
import * as api from '../api/serviciosApi';

const VACIO = { documento: '', nombre: '', direccion: '', ciudad: '', telefono: '', correo: '' };

export default function Clientes({ avisar }) {
  const [clientes, setClientes] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editandoId, setEditandoId] = useState(null);

  const cargar = () => api.listarClientes().then(setClientes).catch((e) => avisar('error', e.message));
  useEffect(() => {
    cargar();
  }, []);

  const cambiar = (campo) => (valor) => setForm({ ...form, [campo]: valor });

  async function guardar(e) {
    e.preventDefault();
    try {
      if (editandoId) {
        await api.actualizarCliente(editandoId, form);
        avisar('exito', 'Cliente actualizado');
      } else {
        await api.crearCliente(form);
        avisar('exito', 'Cliente creado');
      }
      setForm(VACIO);
      setEditandoId(null);
      cargar();
    } catch (err) {
      avisar('error', err.message);
    }
  }

  function editar(cliente) {
    setEditandoId(cliente.id);
    setForm({
      documento: cliente.documento,
      nombre: cliente.nombre,
      direccion: cliente.direccion,
      ciudad: cliente.ciudad,
      telefono: cliente.telefono || '',
      correo: cliente.correo || '',
    });
  }

  async function eliminar(cliente) {
    if (!window.confirm(`¿Eliminar al cliente ${cliente.nombre}?`)) return;
    try {
      await api.eliminarCliente(cliente.id);
      avisar('exito', 'Cliente eliminado');
      cargar();
    } catch (err) {
      avisar('error', err.message);
    }
  }

  return (
    <section>
      <h2>Clientes</h2>
      <form onSubmit={guardar} className="formulario">
        <h3>{editandoId ? `Editar cliente N.° ${editandoId}` : 'Nuevo cliente'}</h3>
        <Campo etiqueta="Documento" valor={form.documento} alCambiar={cambiar('documento')} />
        <Campo etiqueta="Nombre" valor={form.nombre} alCambiar={cambiar('nombre')} />
        <Campo etiqueta="Dirección" valor={form.direccion} alCambiar={cambiar('direccion')} />
        <Campo etiqueta="Ciudad (se usa para consultar el clima)" valor={form.ciudad} alCambiar={cambiar('ciudad')} />
        <Campo etiqueta="Teléfono (opcional)" valor={form.telefono} alCambiar={cambiar('telefono')} />
        <Campo etiqueta="Correo (opcional)" valor={form.correo} alCambiar={cambiar('correo')} />
        <div className="acciones">
          <button type="submit">{editandoId ? 'Guardar cambios' : 'Crear cliente'}</button>
          {editandoId && (
            <button type="button" className="secundario" onClick={() => { setEditandoId(null); setForm(VACIO); }}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      <Tabla
        filas={clientes}
        columnas={[
          { titulo: 'N.°', valor: (c) => c.id },
          { titulo: 'Documento', valor: (c) => c.documento },
          { titulo: 'Nombre', valor: (c) => c.nombre },
          { titulo: 'Dirección', valor: (c) => c.direccion },
          { titulo: 'Ciudad', valor: (c) => c.ciudad },
          { titulo: 'Teléfono', valor: (c) => c.telefono || '-' },
          { titulo: 'Correo', valor: (c) => c.correo || '-' },
          {
            titulo: 'Acciones',
            valor: (c) => (
              <>
                <button type="button" className="secundario" onClick={() => editar(c)}>Editar</button>{' '}
                <button type="button" className="peligro" onClick={() => eliminar(c)}>Eliminar</button>
              </>
            ),
          },
        ]}
      />
    </section>
  );
}
