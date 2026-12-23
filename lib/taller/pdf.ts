// De un SVG en milímetros a un PDF a tamaño real: hojas carta para pegar o una sola hoja de plotter.
import type { Molde } from "./datos";

const HOJA = [215.9, 279.4], UTIL = [196, 254], MX = (HOJA[0] - UTIL[0]) / 2, MY = (HOJA[1] - UTIL[1]) / 2;
export const hojasDe = (m: { ancho: number; alto: number }) => [Math.ceil(m.ancho / UTIL[0] - 0.01), Math.ceil(m.alto / UTIL[1] - 0.01)];

/** Dibuja el molde pequeño en un lienzo: sirve de mapa y para saber qué hojas quedan en blanco. */
async function miniatura(m: Molde, px: number) {
  const url = URL.createObjectURL(new Blob([m.svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    await new Promise((bien, mal) => { img.onload = bien; img.onerror = mal; img.src = url; });
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(m.ancho * px);
    lienzo.height = Math.round(m.alto * px);
    const c = lienzo.getContext("2d", { willReadFrequently: true })!;
    c.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    return { lienzo, c };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function descargarMolde(m: Molde, formato: "carta" | "plotter") {
  const [{ jsPDF }] = await Promise.all([import("jspdf"), import("svg2pdf.js")]);
  const el = new DOMParser().parseFromString(m.svg, "image/svg+xml").documentElement as unknown as SVGSVGElement;
  // svg2pdf necesita el SVG en el documento para leer sus estilos
  const caja = document.createElement("div");
  caja.style.cssText = "position:fixed;left:-99999px;top:0;width:10px;height:10px;overflow:hidden";
  caja.appendChild(el);
  document.body.appendChild(caja);
  const archivo = `${m.nombre} ${formato}.pdf`.replace(/[^\p{L}\p{N} ._,-]/gu, "");
  try {
    if (formato === "plotter") {
      const doc = new jsPDF({ unit: "mm", format: [m.ancho + 20, m.alto + 20], orientation: m.ancho > m.alto ? "l" : "p" });
      await doc.svg(el, { x: 10, y: 10, width: m.ancho, height: m.alto });
      doc.setFont("helvetica", "normal").setFontSize(8).text(`${m.nombre}. Escala 1:1, ${Math.round(m.ancho / 10)} × ${Math.round(m.alto / 10)} cm`, 10, m.alto + 16);
      doc.save(archivo);
      return;
    }
    // A medio píxel por milímetro una línea fina todavía deja huella: con menos, las hojas que solo traen líneas delgadas se tomaban por vacías
    const [cols, filas] = hojasDe(m), px = 0.5, { lienzo, c } = await miniatura(m, px);
    const hojas: { col: number; fila: number; n: number }[] = [];
    for (let f = 0; f < filas; f++) for (let k = 0; k < cols; k++) {
      const w = Math.max(1, Math.min(lienzo.width - Math.floor(k * UTIL[0] * px), Math.ceil(UTIL[0] * px))), h = Math.max(1, Math.min(lienzo.height - Math.floor(f * UTIL[1] * px), Math.ceil(UTIL[1] * px)));
      const d = c.getImageData(Math.floor(k * UTIL[0] * px), Math.floor(f * UTIL[1] * px), w, h).data;
      let tinta = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 8) tinta++;
      if (tinta > 3) hojas.push({ col: k, fila: f, n: hojas.length + 1 });
    }
    const doc = new jsPDF({ unit: "mm", format: "letter" }), hay = (k: number, f: number) => hojas.find((h) => h.col === k && h.fila === f);
    // Portada con el mapa de armado
    doc.setFont("helvetica", "bold").setFontSize(24).text(m.nombre, MX, 22);
    doc.setFont("helvetica", "normal").setFontSize(10);
    ["Imprimir todas las hojas al 100 %, sin ajustar a la página.", "Medir el cuadro de prueba de esta hoja antes de cortar tela: debe dar 5 cm.", "Recortar cada hoja por el marco y pegarla con su vecina casando las letras del borde."].forEach((t, i) => doc.text(`${i + 1}.  ${t}`, MX, 32 + i * 5.5));
    const k = Math.min(150 / (cols * UTIL[0]), 190 / (filas * UTIL[1]));
    const fondo = document.createElement("canvas");
    fondo.width = lienzo.width; fondo.height = lienzo.height;
    const cf = fondo.getContext("2d")!;
    cf.fillStyle = "#fff"; cf.fillRect(0, 0, fondo.width, fondo.height); cf.drawImage(lienzo, 0, 0);
    doc.addImage(fondo.toDataURL("image/jpeg", 0.8), "JPEG", MX, 56, m.ancho * k, m.alto * k);
    // Cuadro de prueba: si no mide 5 cm, la impresora está cambiando la escala
    doc.setDrawColor(0, 0, 0).setLineWidth(0.25).rect(215.9 - MX - 50, 4, 50, 50);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(0, 0, 0).text(["Cuadro de prueba", "Debe medir 5 × 5 cm.", "Si no, imprime al 100 %."], 215.9 - MX - 47, 10);
    doc.setDrawColor(196, 22, 28).setTextColor(196, 22, 28).setFont("helvetica", "bold").setFontSize(15).setLineWidth(0.3);
    for (const h of hojas) doc.rect(MX + h.col * UTIL[0] * k, 56 + h.fila * UTIL[1] * k, UTIL[0] * k, UTIL[1] * k, "S").text(String(h.n), MX + h.col * UTIL[0] * k + 2, 56 + h.fila * UTIL[1] * k + 7);
    doc.setTextColor(0, 0, 0);
    let letra = 0;
    const letras = new Map<string, string>(), L = "ABCDEFGHJKLMNPQRSTUVWYZ";
    for (const h of hojas) for (const [dc, df] of [[1, 0], [0, 1]]) if (hay(h.col + dc, h.fila + df)) letras.set(`${h.col},${h.fila},${dc}`, L[letra % 23] + (letra++ >= 23 ? Math.floor(letra / 23) : ""));
    for (const h of hojas) {
      doc.addPage();
      await doc.svg(el, { x: MX - h.col * UTIL[0], y: MY - h.fila * UTIL[1], width: m.ancho, height: m.alto });
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, HOJA[0], MY, "F").rect(0, MY + UTIL[1], HOJA[0], MY, "F").rect(0, 0, MX, HOJA[1], "F").rect(MX + UTIL[0], 0, MX, HOJA[1], "F");
      doc.setDrawColor(120, 120, 124).setLineWidth(0.18).rect(MX, MY, UTIL[0], UTIL[1], "S");
      doc.setTextColor(0, 0, 0).setFont("helvetica", "bold").setFontSize(10).text(`Hoja ${h.n} de ${hojas.length}`, MX, MY - 2.5);
      doc.setFont("helvetica", "normal").setFontSize(8).text(`${m.nombre}. Imprimir al 100 %, sin ajustar a la página`, MX + 30, MY - 2.5);
      doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(95, 95, 100);
      const marca = (t: string | undefined, x: number, y: number) => t && doc.text(t, x, y, { align: "center" });
      marca(letras.get(`${h.col},${h.fila},1`), MX + UTIL[0] + 4, MY + UTIL[1] / 2);
      marca(letras.get(`${h.col - 1},${h.fila},1`), MX - 4, MY + UTIL[1] / 2);
      marca(letras.get(`${h.col},${h.fila},0`), MX + UTIL[0] / 2, MY + UTIL[1] + 5);
      marca(letras.get(`${h.col},${h.fila - 1},0`), MX + UTIL[0] / 2, MY - 6.5);
    }
    doc.save(archivo);
  } finally {
    caja.remove();
  }
}
