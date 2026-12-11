// Campo de formulario reutilizable (input, select o textarea).
export default function Campo({ etiqueta, tipo = 'text', valor, alCambiar, opciones, ...resto }) {
  let control;
  if (tipo === 'select') {
    control = (
      <select value={valor} onChange={(e) => alCambiar(e.target.value)} {...resto}>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    );
  } else if (tipo === 'textarea') {
    control = <textarea value={valor} onChange={(e) => alCambiar(e.target.value)} rows={3} {...resto} />;
  } else if (tipo === 'checkbox') {
    control = <input type="checkbox" checked={valor} onChange={(e) => alCambiar(e.target.checked)} {...resto} />;
  } else {
    control = <input type={tipo} value={valor} onChange={(e) => alCambiar(e.target.value)} {...resto} />;
  }
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      {control}
    </label>
  );
}
