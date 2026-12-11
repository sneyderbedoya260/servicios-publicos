// Muestra un mensaje de éxito o de error de forma legible.
export default function Mensaje({ mensaje, alCerrar }) {
  if (!mensaje) return null;
  return (
    <div className={`mensaje ${mensaje.tipo}`}>
      <span>{mensaje.texto}</span>
      {alCerrar && (
        <button type="button" className="enlace" onClick={alCerrar}>
          cerrar
        </button>
      )}
    </div>
  );
}
