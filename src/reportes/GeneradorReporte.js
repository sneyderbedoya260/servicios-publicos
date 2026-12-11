// Clase base de los reportes PDF (paquete pdfkit instalado con npm).
// Dibuja lo común a los tres: título, fecha y hora, correo de quien lo pidió,
// tablas que pasan de página sin cortar texto y "Página X de Y".
// Cada subclase implementa dibujarContenido() y nombreArchivo().
const PDFDocument = require('pdfkit');

const MARGEN = 50;
const ANCHO_UTIL = 612 - MARGEN * 2; // hoja carta

// Las fuentes estándar del PDF usan la codificación WinAnsi (tildes y eñes sí, emojis no).
const ESPECIALES_WINANSI = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
function limpiarTexto(valor) {
  if (valor === null || valor === undefined) return '';
  return String(valor)
    .replace(/\*\*|__|`/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/\r/g, '')
    .split('')
    .filter((c) => c === '\n' || (c.charCodeAt(0) >= 32 && c.charCodeAt(0) <= 255) || ESPECIALES_WINANSI.includes(c))
    .join('');
}

function fechaHoraColombia(fecha = new Date()) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Bogota',
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(fecha).map((p) => [p.type, p.value]),
  );
  return `${partes.day}/${partes.month}/${partes.year} ${partes.hour}:${partes.minute}`;
}

function fechaCorta(valor) {
  if (!valor) return '';
  const texto = String(valor);
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [a, m, d] = texto.split('-');
    return `${d}/${m}/${a}`;
  }
  return fechaHoraColombia(new Date(texto)).slice(0, 10);
}

function pesos(valor) {
  return `$ ${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(Number(valor) || 0)}`;
}

function numero(valor, decimales = 2) {
  if (valor === null || valor === undefined) return 'Sin dato';
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: decimales }).format(Number(valor));
}

class GeneradorReporte {
  doc;

  titulo() {
    throw new Error('Cada reporte debe definir titulo()');
  }

  nombreArchivo() {
    throw new Error('Cada reporte debe definir nombreArchivo()');
  }

  dibujarContenido() {
    throw new Error('Cada reporte debe definir dibujarContenido()');
  }

  // Paso previo opcional: la subclase guarda lo que necesita para el título y el nombre del archivo.
  preparar() {}

  // Genera el PDF completo en memoria (no se guardan archivos en el servidor).
  generar(datos, correoSolicitante) {
    return new Promise((resolver, rechazar) => {
      try {
        this.preparar(datos);
        this.doc = new PDFDocument({
          size: 'LETTER',
          margins: { top: MARGEN, bottom: 60, left: MARGEN, right: MARGEN },
          bufferPages: true,
          info: { Title: this.titulo(), Author: 'Servicios Públicos Domiciliarios' },
        });
        const partes = [];
        this.doc.on('data', (parte) => partes.push(parte));
        this.doc.on('end', () => resolver(Buffer.concat(partes)));
        this.doc.on('error', rechazar);

        this.#encabezado(correoSolicitante);
        this.dibujarContenido(datos);
        this.#numerarPaginas();
        this.doc.end();
      } catch (err) {
        rechazar(err);
      }
    });
  }

  #encabezado(correo) {
    const d = this.doc;
    d.font('Helvetica-Bold').fontSize(9).fillColor('#555555')
      .text('EMPRESA DE SERVICIOS PÚBLICOS DOMICILIARIOS - ACUEDUCTO, ENERGÍA Y GAS', MARGEN, MARGEN, { width: ANCHO_UTIL });
    d.moveDown(0.3);
    d.font('Helvetica-Bold').fontSize(17).fillColor('#000000').text(limpiarTexto(this.titulo()), { width: ANCHO_UTIL });
    d.moveDown(0.2);
    d.font('Helvetica').fontSize(9).fillColor('#333333')
      .text(`Generado: ${fechaHoraColombia()} (hora de Colombia)`, { width: ANCHO_UTIL })
      .text(`Solicitado por: ${limpiarTexto(correo)}`, { width: ANCHO_UTIL });
    d.moveDown(0.5);
    this.linea();
    d.moveDown(0.5);
    d.fillColor('#000000');
  }

  // "Página X de Y" en todas las páginas, al final, cuando ya se sabe el total.
  #numerarPaginas() {
    const d = this.doc;
    const rango = d.bufferedPageRange();
    for (let i = rango.start; i < rango.start + rango.count; i += 1) {
      d.switchToPage(i);
      const margenInferior = d.page.margins.bottom;
      d.page.margins.bottom = 0; // para que escribir en el pie no cree otra página
      d.font('Helvetica').fontSize(8).fillColor('#555555')
        .text(`Página ${i + 1} de ${rango.count}`, MARGEN, d.page.height - 40, { width: ANCHO_UTIL, align: 'center', lineBreak: false });
      d.page.margins.bottom = margenInferior;
    }
  }

  // ---------- Utilidades para las subclases ----------

  get limiteInferior() {
    return this.doc.page.height - this.doc.page.margins.bottom;
  }

  asegurarEspacio(alto) {
    if (this.doc.y + alto > this.limiteInferior) {
      this.doc.addPage();
    }
  }

  linea() {
    const y = this.doc.y;
    this.doc.save().moveTo(MARGEN, y).lineTo(MARGEN + ANCHO_UTIL, y).lineWidth(0.7).strokeColor('#999999').stroke().restore();
  }

  seccion(texto) {
    this.asegurarEspacio(40);
    this.doc.moveDown(0.6);
    this.doc.font('Helvetica-Bold').fontSize(12).fillColor('#000000').text(limpiarTexto(texto), MARGEN, this.doc.y, { width: ANCHO_UTIL });
    this.doc.moveDown(0.3);
  }

  parrafo(texto, { fuente = 'Helvetica', tamano = 10, color = '#000000', sangria = 0 } = {}) {
    this.doc.font(fuente).fontSize(tamano);
    const limpio = limpiarTexto(texto);
    const alto = Math.min(this.doc.heightOfString(limpio, { width: ANCHO_UTIL - sangria }), 80);
    this.asegurarEspacio(alto);
    this.doc.fillColor(color).text(limpio, MARGEN + sangria, this.doc.y, { width: ANCHO_UTIL - sangria, align: 'left' });
    this.doc.fillColor('#000000');
  }

  // Pares "Etiqueta: valor" en dos columnas.
  datos(pares) {
    pares.forEach(([etiqueta, valor]) => {
      this.doc.font('Helvetica').fontSize(10);
      const alto = this.doc.heightOfString(limpiarTexto(valor) || '-', { width: ANCHO_UTIL - 150 });
      this.asegurarEspacio(alto + 4);
      const y = this.doc.y;
      this.doc.font('Helvetica-Bold').text(limpiarTexto(etiqueta), MARGEN, y, { width: 145 });
      this.doc.font('Helvetica').text(limpiarTexto(valor) || '-', MARGEN + 150, y, { width: ANCHO_UTIL - 150 });
      this.doc.y = Math.max(this.doc.y, y + alto) + 3;
    });
  }

  // Texto sugerido por IA, siempre marcado como tal.
  bloqueIA(texto, generadoPorIa) {
    const etiqueta = generadoPorIa
      ? 'SUGERIDO POR IA (Google Gemini) - Borrador que debe revisar un funcionario antes de enviarse al cliente.'
      : 'TEXTO DE IA NO DISPONIBLE - Mensaje automático del sistema.';
    // La etiqueta y el comienzo del texto van juntos: la etiqueta nunca queda sola al final de una página.
    const ancho = ANCHO_UTIL - 10;
    const altoEtiqueta = this.doc.font('Helvetica-Bold').fontSize(8).heightOfString(etiqueta, { width: ancho });
    const altoTexto = this.doc.font('Helvetica-Oblique').fontSize(10).heightOfString(limpiarTexto(texto), { width: ancho });
    this.asegurarEspacio(altoEtiqueta + Math.min(altoTexto, 80));
    this.parrafo(etiqueta, { fuente: 'Helvetica-Bold', tamano: 8, color: '#8a4b00', sangria: 10 });
    this.parrafo(texto, { fuente: 'Helvetica-Oblique', tamano: 10, color: '#222222', sangria: 10 });
    this.doc.moveDown(0.4);
  }

  // Tabla con encabezado repetido en cada página; las filas altas no se cortan.
  tabla(columnas, filas) {
    const d = this.doc;
    const relleno = 4;
    const dibujarEncabezado = () => {
      d.font('Helvetica-Bold').fontSize(9);
      const alto = Math.max(...columnas.map((c) => d.heightOfString(c.titulo, { width: c.ancho - relleno * 2 }))) + relleno * 2;
      this.asegurarEspacio(alto + 20);
      const y = d.y;
      d.save().rect(MARGEN, y, ANCHO_UTIL, alto).fill('#e6e6e6').restore();
      let x = MARGEN;
      columnas.forEach((c) => {
        d.fillColor('#000000').text(c.titulo, x + relleno, y + relleno, { width: c.ancho - relleno * 2, align: c.alinear || 'left' });
        x += c.ancho;
      });
      d.y = y + alto;
    };

    dibujarEncabezado();
    filas.forEach((fila, indice) => {
      d.font('Helvetica').fontSize(9);
      const textos = fila.map((v) => limpiarTexto(v));
      const alto = Math.max(...textos.map((t, i) => d.heightOfString(t || ' ', { width: columnas[i].ancho - relleno * 2 }))) + relleno * 2;
      if (d.y + alto > this.limiteInferior) {
        d.addPage();
        dibujarEncabezado();
        d.font('Helvetica').fontSize(9);
      }
      const y = d.y;
      if (indice % 2 === 1) d.save().rect(MARGEN, y, ANCHO_UTIL, alto).fill('#f6f6f6').restore();
      let x = MARGEN;
      textos.forEach((t, i) => {
        d.fillColor('#000000').text(t, x + relleno, y + relleno, { width: columnas[i].ancho - relleno * 2, align: columnas[i].alinear || 'left' });
        x += columnas[i].ancho;
      });
      d.y = y + alto;
    });
    d.x = MARGEN;
    d.moveDown(0.4);
  }

  sinRegistros(texto = 'Sin registros') {
    this.parrafo(texto, { fuente: 'Helvetica-Oblique', tamano: 10, color: '#555555' });
    this.doc.moveDown(0.3);
  }
}

module.exports = { GeneradorReporte, ANCHO_UTIL, limpiarTexto, fechaHoraColombia, fechaCorta, pesos, numero };
