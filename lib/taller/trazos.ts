// Geometría de la mesa de dibujo. Todo en milímetros.
import type { Molde, Trazo } from "./datos";

export type P = [number, number];
const d2 = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const esCaja = (e: Trazo) => e.t === "foto" || e.t === "elipse";
export const cerrado = (e: Trazo) => e.t === "pieza" || e.t === "elipse";

/** Puntos por los que pasa el trazo (curvas y elipses se muestrean). */
export function puntos(e: Trazo): P[] {
  const p = e.p;
  if (e.t === "curva" && p.length >= 6) {
    const c: P = [2 * p[2] - (p[0] + p[4]) / 2, 2 * p[3] - (p[1] + p[5]) / 2], out: P[] = [];
    for (let i = 0; i <= 32; i++) { const t = i / 32, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * c[0] + t * t * p[4], u * u * p[1] + 2 * u * t * c[1] + t * t * p[5]]); }
    return out;
  }
  if (e.t === "elipse") return Array.from({ length: 64 }, (_, i): P => [p[0] + p[2] / 2 + (Math.cos((i * Math.PI) / 32) * p[2]) / 2, p[1] + p[3] / 2 + (Math.sin((i * Math.PI) / 32) * p[3]) / 2]);
  if (e.t === "foto") return [[p[0], p[1]], [p[0] + p[2], p[1]], [p[0] + p[2], p[1] + p[3]], [p[0], p[1] + p[3]]];
  const out: P[] = [];
  for (let i = 0; i + 1 < p.length; i += 2) out.push([p[i], p[i + 1]]);
  return out;
}

const f = (n: number) => n.toFixed(1);
const poli = (q: P[], cierra: boolean) => `M${q.map((a) => `${f(a[0])} ${f(a[1])}`).join("L")}${cierra ? "Z" : ""}`;

export function camino(e: Trazo): string {
  const p = e.p;
  if (e.t === "curva" && p.length >= 6) return `M${f(p[0])} ${f(p[1])}Q${f(2 * p[2] - (p[0] + p[4]) / 2)} ${f(2 * p[3] - (p[1] + p[5]) / 2)} ${f(p[4])} ${f(p[5])}`;
  const q = puntos(e);
  if (cerrado(e)) return poli(q, true);
  if (q.length < 3 || e.t === "linea") return poli(q, false);
  // Trazo a mano: curvas suaves por los puntos medios
  let d = `M${f(q[0][0])} ${f(q[0][1])}`;
  for (let i = 1; i < q.length - 1; i++) d += `Q${f(q[i][0])} ${f(q[i][1])} ${f((q[i][0] + q[i + 1][0]) / 2)} ${f((q[i][1] + q[i + 1][1]) / 2)}`;
  return `${d}L${f(q[q.length - 1][0])} ${f(q[q.length - 1][1])}`;
}

/** Puntas de flecha del hilo de la tela. */
export function flechas(e: Trazo): string {
  if (e.f !== "hilo" || e.p.length < 4) return "";
  const a: P = [e.p[0], e.p[1]], b: P = [e.p[2], e.p[3]], l = d2(a, b) || 1, d: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: P = [-d[1], d[0]];
  const punta = (o: P, s: number) => poli([o, [o[0] - d[0] * 5 * s + n[0] * 1.8, o[1] - d[1] * 5 * s + n[1] * 1.8], [o[0] - d[0] * 5 * s - n[0] * 1.8, o[1] - d[1] * 5 * s - n[1] * 1.8]], true);
  return punta(b, 1) + punta(a, -1);
}

const area = (q: P[]) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** Contorno paralelo hacia afuera: el margen de costura de una pieza cerrada. */
export function margen(e: Trazo): string {
  if (!e.m || !cerrado(e)) return "";
  const l = puntos(e), n = l.length, s = Math.sign(area(l)) || 1, d = e.m, out: P[] = [];
  if (n < 3) return "";
  for (let i = 0; i < n; i++) {
    const b = l[i], a = l[(i - 1 + n) % n], c = l[(i + 1) % n], l1 = d2(a, b) || 1, l2 = d2(b, c) || 1;
    const e1: P = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], e2: P = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2], n1: P = [e1[1] * s, -e1[0] * s], n2: P = [e2[1] * s, -e2[0] * s];
    const pp = e1[0] * e2[0] + e1[1] * e2[1], cruz = (e1[0] * e2[1] - e1[1] * e2[0]) * s;
    if (cruz > 0 && Math.sqrt(2 / Math.max(1e-6, 1 + pp)) > 2.5) out.push([b[0] + n1[0] * d + e1[0] * d, b[1] + n1[1] * d + e1[1] * d], [b[0] + n2[0] * d - e2[0] * d, b[1] + n2[1] * d - e2[1] * d]);
    else { const k = d / Math.max(0.25, 1 + pp); out.push([b[0] + (n1[0] + n2[0]) * k, b[1] + (n1[1] + n2[1]) * k]); }
  }
  return poli(out, true);
}

export const largo = (e: Trazo) => { const q = puntos(e); return q.reduce((s, a, i) => (i ? s + d2(a, q[i - 1]) : 0), 0) + (cerrado(e) && q.length > 2 ? d2(q[0], q[q.length - 1]) : 0); };
export const areaDe = (e: Trazo) => Math.abs(area(puntos(e)));

export function caja(e: Trazo): [number, number, number, number] {
  if (e.t === "nota") return [e.p[0], e.p[1] - 6, e.p[0] + Math.max(...(e.s ?? "").split("\n").map((x) => x.length), 1) * 3, e.p[1] + (e.s ?? "").split("\n").length * 6 - 4];
  const q = puntos(e), x = q.map((a) => a[0]), y = q.map((a) => a[1]), m = e.m ?? 0;
  return [Math.min(...x) - m, Math.min(...y) - m, Math.max(...x) + m, Math.max(...y) + m];
}

export function distancia(e: Trazo, m: P): number {
  if (e.t === "nota" || e.t === "foto") { const c = caja(e); return m[0] >= c[0] && m[0] <= c[2] && m[1] >= c[1] && m[1] <= c[3] ? 0 : 99; }
  const q = puntos(e);
  if (cerrado(e)) q.push(q[0]);
  let min = Infinity;
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], l = d2(a, b) || 1, t = Math.max(0, Math.min(1, ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / (l * l)));
    min = Math.min(min, d2(m, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]));
  }
  return q.length === 1 ? d2(m, q[0]) : min;
}

/** El punto del trazo más cercano a m, con la dirección del trazo ahí. Para poner piquetes. */
export function alTrazo(e: Trazo, m: P): { p: P; n: P } {
  const q = puntos(e);
  if (cerrado(e)) q.push(q[0]);
  let mejor = { p: q[0], n: [0, 1] as P }, min = Infinity;
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], l = d2(a, b) || 1, t = Math.max(0, Math.min(1, ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / (l * l)));
    const c: P = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], d = d2(m, c);
    if (d < min) { min = d; mejor = { p: c, n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }; }
  }
  return mejor;
}

/** Quita puntos de más de un trazo a mano sin cambiarle la forma (Ramer-Douglas-Peucker). */
export function simplificar(q: P[], eps: number): P[] {
  if (q.length < 3) return q;
  const a = q[0], b = q[q.length - 1], l = d2(a, b);
  let peor = 0, k = 0;
  for (let i = 1; i < q.length - 1; i++) {
    // Si el trazo vuelve a donde empezó (un contorno cerrado), se mide contra ese punto
    const d = l < 0.5 ? d2(q[i], a) : Math.abs((b[0] - a[0]) * (a[1] - q[i][1]) - (a[0] - q[i][0]) * (b[1] - a[1])) / l;
    if (d > peor) { peor = d; k = i; }
  }
  return peor <= eps ? [a, b] : [...simplificar(q.slice(0, k + 1), eps).slice(0, -1), ...simplificar(q.slice(k), eps)];
}

/** Mueve, refleja o gira un elemento alrededor del centro de su caja. */
export function transformar(e: Trazo, como: "espejo" | "girar" | "copiar"): Trazo {
  const c = caja({ ...e, m: 0 }), cx = (c[0] + c[2]) / 2, cy = (c[1] + c[3]) / 2;
  if (como === "copiar") return { ...e, id: `${Date.now()}${Math.round(Math.random() * 999)}`, p: esCaja(e) ? [e.p[0] + 15, e.p[1] + 15, e.p[2], e.p[3]] : e.p.map((n) => n + 15) };
  if (esCaja(e)) return como === "girar" ? { ...e, p: [cx - e.p[3] / 2, cy - e.p[2] / 2, e.p[3], e.p[2]] } : e;
  return { ...e, p: e.p.map((n, i) => (como === "espejo" ? (i % 2 ? n : 2 * cx - n) : i % 2 ? cy + (e.p[i - 1] - cx) : cx - (e.p[i + 1] - cy))) };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const GROSOR = [0, 0.35, 0.6, 1.1];

/** Un elemento como SVG a escala (el mismo dibujo para PDF, imagen y SVG). */
export function comoSvg(e: Trazo): string {
  if (e.t === "foto") return `<image x="${f(e.p[0])}" y="${f(e.p[1])}" width="${f(e.p[2])}" height="${f(e.p[3])}" preserveAspectRatio="none" opacity="${e.o ?? 1}" href="${e.s}"/>`;
  if (e.t === "nota") return `<text x="${f(e.p[0])}" y="${f(e.p[1])}" font-family="Helvetica, Arial, sans-serif" font-size="5" fill="${e.c}" stroke="none">${(e.s ?? "").split("\n").map((l, i) => `<tspan x="${f(e.p[0])}" dy="${i ? 6 : 0}">${esc(l)}</tspan>`).join("")}</text>`;
  const w = GROSOR[e.w ?? 2], m = margen(e), fl = flechas(e);
  return `<path d="${camino(e)}" stroke="${e.c}" stroke-width="${w}"${e.g ? ' stroke-dasharray="3 2"' : ""}/>${m ? `<path d="${m}" stroke="${e.c}" stroke-width=".3" stroke-dasharray="2.5 1.5"/>` : ""}${fl ? `<path d="${fl}" fill="${e.c}" stroke="none"/>` : ""}`;
}

/** Junta el molde base y lo dibujado en un solo SVG a escala. */
export function componer(nombre: string, base: Molde | null, els: Trazo[], firma = ""): Molde | null {
  let x0 = base ? 0 : Infinity, y0 = base ? 0 : Infinity, x1 = base ? base.ancho : -Infinity, y1 = base ? base.alto : -Infinity;
  for (const e of els) { const c = caja(e); x0 = Math.min(x0, c[0]); y0 = Math.min(y0, c[1]); x1 = Math.max(x1, c[2]); y1 = Math.max(y1, c[3]); }
  if (!Number.isFinite(x0)) return null;
  if (!base || x0 < 0 || y0 < 0 || x1 > base.ancho || y1 > base.alto) { x0 -= 10; y0 -= 10; x1 += 10; y1 += 10; }
  const w = x1 - x0, h = y1 - y0, orden = [...els.filter((e) => e.t === "foto"), ...els.filter((e) => e.t !== "foto")];
  const marca = firma ? `<text x="${f(x1 - 3)}" y="${f(y1 - 3)}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="3.2" fill="#77777c" stroke="none">${esc(firma)}</text>` : "";
  const capa = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${orden.map(comoSvg).join("")}${marca}</g>`;
  const raiz = `width="${f(w)}" height="${f(h)}" viewBox="${f(x0)} ${f(y0)} ${f(w)} ${f(h)}"`;
  // Las fotos van debajo de los trazos y encima del molde base
  const svg = base
    ? base.svg.replace(/<svg([^>]*?)\swidth="[^"]*"\sheight="[^"]*"([^>]*?)viewBox="[^"]*"/, `<svg$1 ${raiz}$2`).replace(/<\/svg>\s*$/, `${capa}</svg>`)
    : `<svg xmlns="http://www.w3.org/2000/svg" ${raiz}>${capa}</svg>`;
  return { nombre, svg, ancho: w, alto: h };
}

const dentro = (q: P[], m: P) => { let d = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > m[1] !== q[j][1] > m[1] && m[0] < ((q[j][0] - q[i][0]) * (m[1] - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) d = !d; return d; };

/**
 * Para el plano de corte: cada pieza cerrada con lo que tiene adentro (notas, piquetes, hilo) sale como un molde aparte,
 * enderezada para que su flecha de hilo quede a plomo. Lo demás (trazos sueltos) se devuelve junto.
 */
export function porPiezas(els: Trazo[]): { piezas: Molde[]; sueltos: Trazo[] } {
  const { grupos, sueltos } = gruposDe(els);
  return { piezas: grupos.map(moldeDe), sueltos };
}

/** Cada pieza cerrada con lo que tiene adentro; lo que no cae en ninguna queda suelto. */
export function gruposDe(els: Trazo[]): { grupos: Trazo[][]; sueltos: Trazo[] } {
  const dib = els.filter((e) => e.t !== "foto"), cerr = dib.filter(cerrado).sort((a, b) => areaDe(a) - areaDe(b));
  const centro = (e: Trazo): P => { const c = caja({ ...e, m: 0 }); return [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2]; };
  const grupo = new Map<string, Trazo[]>(), sueltos: Trazo[] = [];
  // Una pieza cerrada dentro de otra más grande es un detalle de esa (un bolsillo marcado, un ojal), no otra pieza
  const madre = (e: Trazo) => cerr.find((c) => c.id !== e.id && areaDe(c) > (cerrado(e) ? areaDe(e) : 0) && dentro(puntos(c), centro(e)));
  for (const c of cerr) if (!madre(c)) grupo.set(c.id, [c]);
  for (const e of dib) {
    if (grupo.has(e.id)) continue;
    let m = madre(e);
    while (m && !grupo.has(m.id)) m = madre(m);
    if (m) grupo.get(m.id)!.push(e); else sueltos.push(e);
  }
  return { grupos: [...grupo.values()], sueltos };
}

function moldeDe(g: Trazo[]): Molde {
  {
    const hilo = g.find((e) => e.f === "hilo");
    let giro = hilo ? (Math.atan2(hilo.p[2] - hilo.p[0], hilo.p[3] - hilo.p[1]) * 180) / Math.PI : 0;
    if (giro > 90) giro -= 180; else if (giro <= -90) giro += 180;
    const c0 = caja(g[0]), cx = (c0[0] + c0[2]) / 2, cy = (c0[1] + c0[3]) / 2, r = (giro * Math.PI) / 180;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const e of g) { const c = caja(e); for (const [x, y] of [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]]) { const X = cx + (x - cx) * Math.cos(r) - (y - cy) * Math.sin(r), Y = cy + (x - cx) * Math.sin(r) + (y - cy) * Math.cos(r); x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); } }
    x0 -= 4; y0 -= 4; x1 += 4; y1 += 4;
    return { nombre: "", ancho: x1 - x0, alto: y1 - y0, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${f(x1 - x0)}" height="${f(y1 - y0)}" viewBox="${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(y1 - y0)}"><g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${giro.toFixed(2)} ${f(cx)} ${f(cy)})">${g.map(comoSvg).join("")}</g></svg>` };
  }
}

/** Una copia del grupo con ids nuevos, corrida para que su centro quede en m. */
export function copiaEn(g: Trazo[], m: P): Trazo[] {
  const c = caja({ ...g[0], m: 0 }), dx = m[0] - (c[0] + c[2]) / 2, dy = m[1] - (c[1] + c[3]) / 2;
  return g.map((e, i) => ({ ...e, id: `${Date.now()}${i}${Math.round(Math.random() * 999)}`, p: esCaja(e) ? [e.p[0] + dx, e.p[1] + dy, e.p[2], e.p[3]] : e.p.map((n, j) => Math.round((n + (j % 2 ? dy : dx)) * 10) / 10) }));
}

/**
 * El borde de un trazo que queda bajo el punto m, para casar costuras: en una pieza es el lado entre dos esquinas
 * (se extiende mientras el contorno no quiebre más de 28°); en lo demás, el trazo entero.
 */
export function bordeEn(e: Trazo, m: P): { p: P[]; l: number } {
  const q = puntos(e);
  if (!cerrado(e) || q.length < 3) return { p: q, l: largo(e) };
  const n = q.length, seg = (i: number): [P, P] => [q[((i % n) + n) % n], q[(((i + 1) % n) + n) % n]];
  let cual = 0, min = Infinity;
  for (let i = 0; i < n; i++) { const [a, b] = seg(i), l = d2(a, b) || 1, t = Math.max(0, Math.min(1, ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / (l * l))), d = d2(m, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); if (d < min) { min = d; cual = i; } }
  const quiebre = (i: number) => { const [a, b] = seg(i), [, c] = seg(i + 1), u = Math.atan2(b[1] - a[1], b[0] - a[0]), w = Math.atan2(c[1] - b[1], c[0] - b[0]); let d = Math.abs(u - w); if (d > Math.PI) d = 2 * Math.PI - d; return d > (28 * Math.PI) / 180; };
  let ini = cual, fin = cual, pasos = 0;
  while (pasos++ < n && !quiebre(ini - 1) && ((ini - 1 - fin) % n + n) % n !== 0) ini--;
  while (pasos++ < 2 * n && !quiebre(fin) && ((fin + 1 - ini) % n + n) % n !== 0) fin++;
  const out: P[] = [seg(ini)[0]];
  for (let i = ini; i <= fin; i++) out.push(seg(i)[1]);
  return { p: out, l: out.reduce((s, a, i) => (i ? s + d2(a, out[i - 1]) : 0), 0) };
}
