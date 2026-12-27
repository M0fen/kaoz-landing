// El molde en papel, a tamaño real: hojas para pegar o un pliego de plotter, con sus medidas y con qué comprobarlas.
import type { jsPDF } from "jspdf";
import type { Molde } from "./datos";
import { enCm, type PiezaMedida } from "./cotas";
import { PRUEBA, uniones, type Ajuste, type Hoja, type Papel, type Plan } from "./papel";

export type Impreso = { blob: Blob; archivo: string };
const ROJO: [number, number, number] = [196, 22, 28], GRIS: [number, number, number] = [110, 110, 116], AZUL: [number, number, number] = [20, 86, 196];
const limpio = (s: string) => s.replace(/[^\p{L}\p{N} ._,-]/gu, "").replace(/\s+/g, " ").trim();
const pct = (a: Ajuste) => { const f = (n: number) => `${(n * 100).toFixed(1).replace(".", ",")} %`; return Math.abs(a.x - a.y) < 0.0005 ? f(a.x) : `${f(a.x)} a lo ancho y ${f(a.y)} a lo alto`; };
const corregido = (a: Ajuste) => Math.abs(a.x - 1) > 0.0005 || Math.abs(a.y - 1) > 0.0005;
/** Le pide al visor que no toque el tamaño: sin esto, muchos «ajustan a la página» sin avisar. */
export const sinAjustar = (doc: jsPDF) => doc.viewerPreferences({ PrintScaling: "None", PickTrayByPDFSize: true }, true);

/** Una regla de largo exacto. Lleva la misma corrección que el molde: si ella mide bien, el molde también. */
function regla(doc: jsPDF, x: number, y: number, largo: number, a: Ajuste, parada = false) {
  const k = parada ? a.y : a.x, t = (mm: number, alto: number) => (parada ? doc.line(x, y + mm * k, x - alto, y + mm * k) : doc.line(x + mm * k, y, x + mm * k, y - alto));
  doc.setDrawColor(0).setLineWidth(0.3);
  if (parada) doc.line(x, y, x, y + largo * k); else doc.line(x, y, x + largo * k, y);
  for (let mm = 10; mm < largo; mm += 10) t(mm, mm % 50 ? 1.6 : 3);
  doc.setLineWidth(0.4); t(0, 5); t(largo, 5);
}

/** El dibujo dentro de un recuadro de la hoja, sin salirse. */
async function pedazo(doc: jsPDF, el: Element, m: Molde, p: Plan, h: Hoja, x: number, y: number, w: number, alto: number) {
  doc.saveGraphicsState();
  // El dibujo hereda la letra que esté puesta: sin esto, las notas salen en negrita
  doc.setFont("helvetica", "normal").rect(x, y, w, alto, null).clip().discardPath();
  await doc.svg(el, { x: x - h.x * p.ajuste.x, y: y - h.y * p.ajuste.y, width: m.ancho * p.ajuste.x, height: m.alto * p.ajuste.y });
  doc.restoreGraphicsState();
}

/** Un renglón parado, centrado en y. jsPDF solo sabe centrar los acostados. */
const parado = (doc: jsPDF, t: string, x: number, y: number) => doc.text(t, x, y + doc.getTextWidth(t) / 2, { angle: 90 });

function tijeras(doc: jsPDF, x: number, y: number, parada: boolean) {
  // Dos ojos y dos hojas, mirando hacia donde va el corte
  const q = (a: number, b: number): [number, number] => (parada ? [x + b, y + a] : [x + a, y + b]), linea = (a: [number, number], b: [number, number]) => doc.line(...a, ...b);
  doc.setLineDashPattern([], 0).setLineWidth(0.3).setDrawColor(0).setFillColor(255, 255, 255);
  doc.circle(...q(-2.2, -1.1), 0.9, "FD").circle(...q(-2.2, 1.1), 0.9, "FD");
  linea(q(-1.4, -0.7), q(2.4, 0.9)); linea(q(-1.4, 0.7), q(2.4, -0.9));
}

/** Medio rombo a cada lado de la unión: bien pegadas las dos hojas, queda uno entero con su letra repetida. */
function rombo(doc: jsPDF, x: number, y: number, hacia: "izq" | "der" | "arr" | "aba", letra: string) {
  const R = 5, [dx, dy] = { izq: [-1, 0], der: [1, 0], arr: [0, -1], aba: [0, 1] }[hacia], pts = dx ? [[0, -R], [dx * R, R], [-dx * R, R]] : [[-R, 0], [R, dy * R], [R, -dy * R]];
  doc.setFillColor(214, 226, 247).setDrawColor(...AZUL).setLineWidth(0.25).lines(pts, x, y, [1, 1], "FD", true);
  doc.setFont("helvetica", "bold").setFontSize(letra.length > 1 ? 6.5 : 8).setTextColor(...AZUL).text(letra, x + dx * 2, y + dy * 2.1 + 1.05, { align: "center" });
}

/** El molde ya viene como va en el papel: si el plan lo acuesta, llega acostado. */
export async function pdfMolde({ molde, plan, nombre, piezas, notas = [] }: { molde: Molde; plan: Plan; nombre: string; piezas: PiezaMedida[]; notas?: [string, string][] }): Promise<Impreso> {
  const [{ jsPDF }] = await Promise.all([import("jspdf"), import("svg2pdf.js")]), { papel, ajuste, hojas } = plan;
  const m = molde, el = new DOMParser().parseFromString(m.svg, "image/svg+xml").documentElement as unknown as SVGSVGElement;
  // svg2pdf necesita el SVG en el documento para leer sus estilos
  const caja = document.createElement("div");
  caja.style.cssText = "position:fixed;left:-99999px;top:0;width:10px;height:10px;overflow:hidden";
  caja.appendChild(el);
  document.body.appendChild(caja);
  try {
    const UW = papel.w - 2 * papel.mx, UH = papel.rollo ? m.alto * ajuste.y : papel.h - 2 * papel.my, W = papel.w, H = papel.rollo ? UH + 2 * papel.my : papel.h, { mx: X, my: Y } = papel;
    const hoja: [number, number] = [W, H], sentido = W > H ? "l" : "p", doc = new jsPDF({ unit: "mm", format: hoja, orientation: sentido, compress: true });
    sinAjustar(doc);
    doc.setProperties({ title: nombre, creator: "Taller Doble Eme" });
    if (papel.rollo) {
      for (const h of hojas) {
        if (h.n > 1) doc.addPage(hoja, sentido);
        await pedazo(doc, el, m, plan, h, X, Y, UW, UH);
        doc.setFont("helvetica", "bold").setFontSize(13).setTextColor(0, 0, 0).text(nombre, X, 9);
        doc.setFont("helvetica", "normal").setFontSize(9).text(`Imprimir al 100 %, sin ajustar al papel.${hojas.length > 1 ? ` Tira ${h.n} de ${hojas.length}.` : ""} Estas dos reglas deben medir 20 cm.`, X, 14.5);
        regla(doc, X, 21, 200, ajuste);
        if (UH >= 200) regla(doc, 9, Y, 200, ajuste, true);
      }
      return { blob: doc.output("blob"), archivo: `${limpio(nombre)}, plotter ${papel.w / 10} cm.pdf` };
    }

    portada(doc, plan, nombre, W);
    await mapa(doc, el, m, plan, W, H, piezas, notas);

    const letras = uniones(plan), P = 7;
    for (const h of hojas) {
      doc.addPage(hoja, sentido);
      const izq = letras.get(`${h.col - 1},${h.fila},1`), der = letras.get(`${h.col},${h.fila},1`), arr = letras.get(`${h.col},${h.fila - 1},0`), aba = letras.get(`${h.col},${h.fila},0`), vecina = (c: number, f: number) => hojas.find((q) => q.col === h.col + c && q.fila === h.fila + f)?.n;
      // Pestañas: ahí se monta la hoja que sigue. El dibujo continúa debajo para que no queden huecos
      doc.setFillColor(238, 238, 240);
      if (der) doc.rect(X + UW, Y, P, UH, "F");
      if (aba) doc.rect(X, Y + UH, UW, P, "F");
      doc.setTextColor(205, 205, 210).setFont("helvetica", "bold").setFontSize(30).text(String(h.n), X + 3, Y + 12);
      await pedazo(doc, el, m, plan, h, X, Y, UW + (der ? P : 0), UH + (aba ? P : 0));
      doc.setFont("helvetica", "normal").setFontSize(7).setTextColor(...GRIS);
      if (der) parado(doc, `Aquí encima va la hoja ${vecina(1, 0)}`, X + UW + 4.4, Y + UH / 2);
      if (aba) doc.text(`Aquí encima va la hoja ${vecina(0, 1)}`, X + UW / 2, Y + UH + 4.4, { align: "center" });
      // El marco: se corta por donde hay tijeras; lo demás solo guía
      const orilla = (x1: number, y1: number, x2: number, y2: number, corta: boolean) => doc.setDrawColor(corta ? 0 : 110).setLineWidth(corta ? 0.25 : 0.18).setLineDashPattern(corta ? [2.4, 1.4] : [], 0).line(x1, y1, x2, y2);
      orilla(X, Y, X, Y + UH, Boolean(izq)); orilla(X, Y, X + UW, Y, Boolean(arr)); orilla(X + UW, Y, X + UW, Y + UH, false); orilla(X, Y + UH, X + UW, Y + UH, false);
      doc.setLineDashPattern([], 0);
      if (izq) tijeras(doc, X, Y + UH * 0.5, true);
      if (arr) tijeras(doc, X + UW * 0.5, Y, false);
      for (const t of [0.22, 0.78]) {
        if (izq) rombo(doc, X, Y + UH * t, "der", izq);
        if (der) rombo(doc, X + UW, Y + UH * t, "izq", der);
        if (arr) rombo(doc, X + UW * t, Y, "aba", arr);
        if (aba) rombo(doc, X + UW * t, Y + UH, "arr", aba);
      }
      // Cada hoja trae su regla: así se sabe si a mitad de camino la impresora cambió el tamaño
      doc.setTextColor(0, 0, 0).setFont("helvetica", "bold").setFontSize(10).text(`Hoja ${h.n} de ${hojas.length}`, X, Y - 3.2);
      doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...GRIS).text(doc.splitTextToSize(nombre, UW - 96)[0], X + 27, Y - 3.2);
      regla(doc, X + UW - 50 * ajuste.x, Y - 2.4, 50, ajuste);
      doc.setTextColor(0, 0, 0).text("5 cm", X + UW - 50 * ajuste.x - 2, Y - 3.2, { align: "right" });
    }
    return { blob: doc.output("blob"), archivo: `${limpio(nombre)}, ${hojas.length} hojas ${papel.nombre.toLowerCase()}${corregido(ajuste) ? ", para mi impresora" : ""}.pdf` };
  } finally {
    caja.remove();
  }
}

const M = 12.7, FILA = 5.4;
const cabenEnPortada = (H: number, piezas: PiezaMedida[], notas: [string, string][]) => Math.min(piezas.length + notas.length, Math.floor((H - M - 218) / FILA));
/** Primera hoja: con qué se comprueba la escala, cómo se arma y cuánto mide cada pieza. */
function portada(doc: jsPDF, plan: Plan, nombre: string, W: number) {
  const { ajuste: a, hojas, papel } = plan, lado = 100, x = W - M - lado * a.x, ancho = x - M - 8;
  doc.setTextColor(0, 0, 0).setFont("helvetica", "bold").setFontSize(22).text(doc.splitTextToSize(nombre, W - 2 * M)[0], M, 21);
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(...GRIS).text(`Molde a tamaño real en ${hojas.length} ${hojas.length === 1 ? "hoja" : "hojas"} ${papel.nombre.toLowerCase()}. Doble Eme, ${new Date().toLocaleDateString("es-CO", { dateStyle: "long", timeZone: "America/Bogota" })}`, M, 27);
  // El cuadro lleva la misma corrección que el molde
  const y = 34, q = lado * a.x, r = lado * a.y;
  doc.setDrawColor(0).setLineWidth(0.4).rect(x, y, q, r, "S").setLineWidth(0.25);
  for (let mm = 10; mm < lado; mm += 10) { const t = mm % 50 ? 2 : 4; doc.line(x + mm * a.x, y, x + mm * a.x, y + t).line(x, y + mm * a.y, x + t, y + mm * a.y); }
  doc.setTextColor(0, 0, 0).setFont("helvetica", "bold").setFontSize(15).text("10 × 10 cm", x + q / 2, y + r / 2 - 6, { align: "center" });
  doc.setFont("helvetica", "normal").setFontSize(10).text(doc.splitTextToSize("Mide este cuadro con una regla dura. Si no da 10 cm por los dos lados, no cortes tela: vuelve a la pantalla de imprimir y haz la prueba de la impresora.", 70 * a.x), x + q / 2, y + r / 2 + 1, { align: "center" });
  const pasos = ["Imprime esta hoja primero, al 100 % o «tamaño real», y mide el cuadro.", "Si da 10 × 10, imprime las demás igual: mismo aparato y mismo papel.", ...(hojas.length > 1 ? ["En cada hoja recorta solo la orilla que tiene tijeras y pégala encima de la pestaña gris de su vecina.", "Va bien cuando los medios rombos con la misma letra forman uno entero."] : []), "Antes de cortar, mide dos lados de una pieza y compáralos con sus números. Son de la línea continua."];
  let yy = y + 3;
  doc.setFontSize(10.5);
  pasos.forEach((t, i) => { const l = doc.splitTextToSize(t, ancho - 7) as string[]; doc.setFont("helvetica", "bold").text(String(i + 1), M, yy).setFont("helvetica", "normal").text(l, M + 7, yy); yy += l.length * 4.7 + 3; });
  if (corregido(a)) doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...ROJO).text(doc.splitTextToSize(`Este PDF sale al ${pct(a)} para compensar tu impresora. En otra saldría de otro tamaño.`, ancho), M, yy + 1);
}

/** El mapa de armado y la lista de medidas, en lo que queda de la portada; si no caben todas, sigue en otra hoja. */
async function mapa(doc: jsPDF, el: Element, m: Molde, plan: Plan, W: number, H: number, piezas: PiezaMedida[], notas: [string, string][]) {
  const filas = cabenEnPortada(H, piezas, notas), alto = H - M - (filas > 0 ? (filas + 2) * FILA + 2 : 0) - 142, x0 = plan.ox, y0 = plan.oy, tw = plan.tw, th = plan.th, k = Math.min((W - 2 * M) / (plan.cols * tw), alto / (plan.filas * th)), px = M, py = 142;
  doc.setFont("helvetica", "normal");
  await doc.svg(el, { x: px - x0 * k, y: py - y0 * k, width: m.ancho * k, height: m.alto * k });
  doc.setDrawColor(...ROJO).setTextColor(...ROJO).setFont("helvetica", "bold").setFontSize(Math.max(8, Math.min(15, tw * k * 0.9))).setLineWidth(0.3);
  for (const h of plan.hojas) doc.rect(px + (h.x - x0) * k, py + (h.y - y0) * k, tw * k, th * k, "S").text(String(h.n), px + (h.x - x0) * k + 1.5, py + (h.y - y0) * k + Math.min(6, th * k * 0.4));
  type Fila = [string, string, string];
  const todas: Fila[] = [...piezas.map((p): Fila => [`${p.n}. ${p.nombre || "Pieza"}`, `${enCm(p.ancho)} × ${enCm(p.alto)} cm`, p.corte ? `${enCm(p.corte[0])} × ${enCm(p.corte[1])} cm` : ""]), ...notas.map(([a, b]): Fila => [a, b, ""])];
  let y = H - M - filas * FILA, i = 0;
  const cabeza = () => { doc.setTextColor(...GRIS).setFont("helvetica", "normal").setFontSize(9).text("Pieza", M, y - 3).text("Ancho × alto", M + 92, y - 3).text(piezas.some((p) => p.corte) ? "Con el margen" : "", M + 142, y - 3); doc.setDrawColor(200).setLineWidth(0.2).line(M, y - 1.4, W - M, y - 1.4); };
  if (filas > 0) cabeza();
  for (const f of todas) {
    if (i === filas) { doc.addPage([W, H], W > H ? "l" : "p"); y = M + 10; cabeza(); }
    doc.setTextColor(0, 0, 0).setFontSize(10).setFont("helvetica", "normal").text(doc.splitTextToSize(f[0], 88)[0], M, y + 3).setFont("helvetica", "bold").text(f[1], M + 92, y + 3).setFont("helvetica", "normal").text(f[2], M + 142, y + 3);
    y += FILA; i++;
  }
}

/** Una sola hoja con dos líneas de largo conocido: lo que midan en el papel dice cuánto encoge la impresora. */
export async function pdfPrueba(papel: Papel, a: Ajuste): Promise<Impreso> {
  const { jsPDF } = await import("jspdf"), doc = new jsPDF({ unit: "mm", format: [papel.w, papel.h], compress: true }), W = papel.w, xv = W - M - 6;
  sinAjustar(doc);
  doc.setProperties({ title: "Prueba de impresora", creator: "Taller Doble Eme" });
  doc.setFont("helvetica", "bold").setFontSize(22).text("Prueba de impresora", M, 21);
  doc.setFont("helvetica", "normal").setFontSize(10.5).setTextColor(...GRIS).text(corregido(a) ? `Papel ${papel.nombre.toLowerCase()}, con la corrección puesta: ahora sí deben dar justo.` : `Papel ${papel.nombre.toLowerCase()}.`, M, 27.5);
  doc.setTextColor(0, 0, 0).setFontSize(12).setFont("helvetica", "bold").text("Línea acostada: 15 cm", M, 40);
  regla(doc, M, 49, PRUEBA.x, a);
  regla(doc, xv, 49, PRUEBA.y, a, true);
  parado(doc, "Línea parada: 20 cm", xv - 8, 49 + (PRUEBA.y * a.y) / 2);
  let y = 66;
  ["Imprime esta hoja como vas a imprimir el molde: desde el mismo aparato, con la misma app y en el mismo papel.", "Mide las dos líneas de punta a punta con una regla dura. La cinta métrica se estira.", "Escribe las dos medidas en la pantalla de imprimir. Si no dan 15 y 20, el taller agranda o encoge el molde para que en tu papel salga exacto."].forEach((t, i) => {
    const l = doc.splitTextToSize(t, W - 2 * M - 42) as string[];
    doc.setFontSize(12).setFont("helvetica", "bold").text(String(i + 1), M, y).setFont("helvetica", "normal").text(l, M + 8, y);
    y += l.length * 5.6 + 5;
  });
  doc.setFontSize(12).text("La acostada me dio  ____________  cm", M, y + 10).text("La parada me dio  ____________  cm", M, y + 24);
  return { blob: doc.output("blob"), archivo: `Prueba de impresora, ${papel.nombre.toLowerCase()}.pdf` };
}
