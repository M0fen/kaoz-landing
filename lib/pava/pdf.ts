// PDF de moldes a tamaño real: hojas carta para pegar, o una sola hoja para plotter.
import type { jsPDF } from "jspdf";
import type { P2, Pava } from "./motor";
import { HOJA, acomodar, piezas, type Estilo, type Pliego, type Trazo } from "./moldes";

const [TW, TH] = HOJA.util;
const MX = (HOJA.ancho - TW) / 2, MY = (HOJA.alto - TH) / 2;
const ROJO: [number, number, number] = [196, 22, 28];
const LINEA: Record<Estilo, { w: number; c: [number, number, number]; guion?: number[] }> = {
  corte: { w: 0.05, c: [0, 0, 0] },
  costura: { w: 0.022, c: [0, 0, 0], guion: [0.22, 0.13] },
  recorte: { w: 0.032, c: ROJO, guion: [0.28, 0.13] },
  pespunte: { w: 0.012, c: [165, 165, 168] },
  doblez: { w: 0.03, c: [0, 0, 0], guion: [0.07, 0.13] },
  fina: { w: 0.022, c: [0, 0, 0] },
  gruesa: { w: 0.045, c: [0, 0, 0] },
  guia: { w: 0.015, c: [120, 120, 124] },
  relleno: { w: 0, c: [0, 0, 0] },
};

function pintar(doc: jsPDF, trazos: Trazo[], aPagina: (p: P2) => P2) {
  for (const t of trazos) {
    if (t.k === "linea") {
      const s = LINEA[t.e], pts = t.pts.map(aPagina);
      doc.setDrawColor(...s.c).setFillColor(...s.c).setLineWidth(s.w || 0.01).setLineDashPattern(s.guion ?? [], 0);
      doc.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], t.e === "relleno" ? "F" : "S", Boolean(t.cerrar));
      continue;
    }
    doc.setFont("helvetica", t.negrita ? "bold" : "normal").setFontSize(t.tam);
    const ancho = doc.getTextWidth(t.t), ang = ((t.ang ?? 0) * Math.PI) / 180, p = aPagina(t.p);
    const x = p[0] - (ancho / 2) * Math.cos(ang), y = p[1] + (ancho / 2) * Math.sin(ang);
    if (t.fondo && !t.ang) {
      const alto = t.tam * 0.0353;
      doc.setFillColor(255, 255, 255).rect(x - 0.08, y - alto * 0.85, ancho + 0.16, alto * 1.15, "F");
    }
    doc.setTextColor(...(t.color === "rojo" ? ROJO : t.color === "gris" ? ([95, 95, 100] as [number, number, number]) : ([0, 0, 0] as [number, number, number])));
    doc.text(t.t, x, y, { angle: t.ang ?? 0 });
  }
  doc.setLineDashPattern([], 0).setTextColor(0, 0, 0);
}

function mapa(doc: jsPDF, pl: Pliego, x0: number, y0: number, ancho: number) {
  const k = ancho / pl.ancho, a = (p: P2): P2 => [x0 + p[0] * k, y0 + (pl.alto - p[1]) * k];
  doc.setFillColor(232, 232, 230).setDrawColor(0, 0, 0).setLineWidth(0.03);
  for (const l of pl.contornos) { const pts = l.map(a); doc.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], "FD", true); }
  doc.setDrawColor(...ROJO).setTextColor(...ROJO).setFont("helvetica", "bold").setFontSize(22).setLineWidth(0.03);
  for (const h of pl.hojas) {
    const e = a([h.col * TW, (h.fila + 1) * TH]);
    doc.rect(e[0], e[1], TW * k, TH * k, "S").text(String(h.n), e[0] + 0.25, e[1] + 0.95);
  }
  doc.setTextColor(0, 0, 0);
  return y0 + pl.alto * k;
}

const n1 = (x: number) => x.toFixed(1).replace(".", ",");

export async function descargar(H: Pava, nombre: string, formato: "carta" | "plotter") {
  const { jsPDF } = await import("jspdf");
  const ps = piezas(H, nombre), archivo = `Pava ${nombre} T${String(H.P.cabeza).replace(".", ",")} ${formato}.pdf`.replace(/[^\p{L}\p{N} ._,-]/gu, "");
  if (formato === "plotter") {
    const pl = acomodar(ps, true), doc = new jsPDF({ unit: "cm", format: [pl.ancho, pl.alto], orientation: pl.ancho > pl.alto ? "l" : "p" });
    pintar(doc, pl.trazos, (p) => [p[0] + 0.5, pl.alto - p[1] - 0.5]);
    doc.setFont("helvetica", "normal").setFontSize(8).text(`${nombre}, talla ${H.P.cabeza}. Hoja única de ${n1(pl.ancho)} × ${n1(pl.alto)} cm, escala 1:1`, 0.6, pl.alto - 0.25);
    doc.save(archivo);
    return;
  }
  const pl = acomodar(ps), doc = new jsPDF({ unit: "cm", format: "letter" }), P = H.P, m = H.medidas;
  // Portada: mapa de armado y medidas
  doc.setFont("helvetica", "bold").setFontSize(26).text(nombre, MX, 2.2);
  doc.setFont("helvetica", "normal").setFontSize(11).text(`Pava de ala en espiral. Moldes a tamaño real, talla ${String(P.cabeza).replace(".", ",")}`, MX, 2.95);
  doc.setFontSize(10);
  [
    "Imprimir todas las hojas al 100 %, sin ajustar a la página.",
    "Medir el cuadro de 5 cm que va dentro del plato antes de cortar tela.",
    "Recortar cada hoja por el marco y pegarla con su vecina casando las letras del borde.",
    "El molde es asimétrico: volteado, la pava sale al revés.",
  ].forEach((t, i) => doc.text(`${i + 1}.  ${t}`, MX, 4.1 + i * 0.55));
  const fin = mapa(doc, pl, MX, 6.9, Math.min(10.5, (16.5 * pl.ancho) / pl.alto));
  const filas: [string, string][] = [
    ["Contorno de cabeza", `${n1(P.cabeza)} cm`],
    ["Costura entre ala y copa", `${n1(m.contorno)} cm`],
    ["Alto de copa, del lado corto al largo", `${n1(P.copaMin)} a ${n1(P.copaMax)} cm`],
    ["Ancho del ala, de donde nace al filo", `${n1(P.alaMin)} a ${n1(P.alaMax)} cm`],
    ["Ala montada sobre sí misma", `${n1(P.traslape)} cm`],
    ["Pespunte del ala, un solo hilo", `${n1(m.pespunte / 100)} m, cada ${n1(P.paso * 10)} mm`],
  ];
  doc.setFontSize(10);
  filas.forEach(([a, b], i) => {
    const y = 7.4 + i * 1.15;
    doc.setFont("helvetica", "normal").text(a, 12.4, y).setFont("helvetica", "bold").text(b, 12.4, y + 0.45);
  });
  doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(95, 95, 100).text(`Línea continua: corte. Guiones: costura. Rojo: recorte del ala, después de pespuntar. F frente, D derecha, A atrás, I izquierda, X corte.`, MX, Math.max(fin, 12.5) + 0.8, { maxWidth: TW });
  doc.setTextColor(0, 0, 0);
  // Hojas
  for (const h of pl.hojas) {
    doc.addPage();
    pintar(doc, pl.trazos, (p) => [MX + p[0] - h.col * TW, MY + (h.fila + 1) * TH - p[1]]);
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, HOJA.ancho, MY, "F").rect(0, MY + TH, HOJA.ancho, MY, "F").rect(0, 0, MX, HOJA.alto, "F").rect(MX + TW, 0, MX, HOJA.alto, "F");
    doc.setDrawColor(120, 120, 124).setLineWidth(0.018).rect(MX, MY, TW, TH, "S");
    doc.setFont("helvetica", "bold").setFontSize(10).text(`Hoja ${h.n} de ${pl.hojas.length}`, MX, MY - 0.25);
    doc.setFont("helvetica", "normal").setFontSize(8).text(`${nombre}, talla ${String(P.cabeza).replace(".", ",")}. Imprimir al 100 %, sin ajustar a la página`, MX + 3, MY - 0.25);
  }
  doc.save(archivo);
}
