// Tabla reutilizable. columnas: [{ titulo, valor: (fila) => contenido }]
export default function Tabla({ columnas, filas, vacio = 'Sin registros' }) {
  if (!filas || filas.length === 0) return <p className="vacio">{vacio}</p>;
  return (
    <table>
      <thead>
        <tr>
          {columnas.map((c) => (
            <th key={c.titulo}>{c.titulo}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {filas.map((fila, i) => (
          <tr key={fila.id ?? i}>
            {columnas.map((c) => (
              <td key={c.titulo}>{c.valor(fila)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
