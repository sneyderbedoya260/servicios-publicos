// Lista desplegable de clientes activos, reutilizada en varias pantallas.
import { useEffect, useState } from 'react';
import { listarClientes } from '../api/serviciosApi';

export default function SelectorCliente({ valor, alCambiar, alError, etiqueta = 'Cliente' }) {
  const [clientes, setClientes] = useState([]);

  useEffect(() => {
    listarClientes()
      .then(setClientes)
      .catch((err) => alError?.(err.message));
  }, []);

  return (
    <label className="campo">
      <span>{etiqueta}</span>
      <select value={valor} onChange={(e) => alCambiar(e.target.value)}>
        <option value="">-- Seleccione un cliente --</option>
        {clientes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre} ({c.documento})
          </option>
        ))}
      </select>
    </label>
  );
}
