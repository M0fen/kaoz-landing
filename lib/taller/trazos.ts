// Geometría de la mesa de dibujo. Todo en milímetros.
import type { Molde, Trazo } from "./datos";
import { CAJA_SELLO, SELLO } from "./sello";

export type P = [number, number];
const d2 = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]), r1 = (n: number) => Math.round(n * 10) / 10;
export const esCaja = (e: Trazo) => e.t === "foto" || e.t === "elipse" || e.t === "sello";
/** Alto de la letra de una nota, en mm. */
export const letra = (e: Trazo) => e.z ?? 5;
export const cerrado = (e: Trazo) => e.t === "pieza" || e.t === "elipse";
/** Gira m alrededor de c, en grados a la derecha, como el rotate de SVG. */
export const gira = (m: P, c: P, a: number): P => { const r = (a * Math.PI) / 180, k = Math.cos(r), s = Math.sin(r), x = m[0] - c[0], y = m[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; };
const esquinas = (c: number[]): P[] => [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]];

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
  if (e.t === "sello") return esquinas(marco(e)).map((m) => gira(m, pivote(e), e.a ?? 0));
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
/** Hacia qué lado se recorre un contorno: al reflejarlo, cambia. */
export const sentido = (e: Trazo) => Math.sign(area(puntos(e))) || 1;

// ---------- Lo que gira: etiquetas y sellos ----------
/** Lo que ocupa un renglón en la letra de las notas, en altos de letra. */
const renglon = (s: string) => [...s].reduce((n, c) => n + (/[ijlftrI.,:;'!|()[\]\s-]/.test(c) ? 0.29 : /[mwMW%@—]/.test(c) ? 0.85 : /\p{Lu}/u.test(c) ? 0.7 : 0.54), 0);
/** El recuadro de una nota o de un sello, como si estuvieran derechos. */
export function marco(e: Trazo): [number, number, number, number] {
  if (e.t !== "nota") return [e.p[0], e.p[1], e.p[0] + e.p[2], e.p[1] + e.p[3]];
  const z = letra(e), l = (e.s ?? "").split("\n");
  return [e.p[0], e.p[1] - 0.8 * z, e.p[0] + Math.max(1, ...l.map(renglon)) * z, e.p[1] + ((l.length - 1) * 1.2 + 0.26) * z];
}
const pivote = (e: Trazo): P => (e.t === "nota" ? [e.p[0], e.p[1]] : [e.p[0] + e.p[2] / 2, e.p[1] + e.p[3] / 2]);
export const centroDe = (e: Trazo): P => { const c = marco(e); return gira([(c[0] + c[2]) / 2, (c[1] + c[3]) / 2], pivote(e), e.a ?? 0); };
/** Un ángulo entre −180 y 180, con una décima. */
export const vuelta = (a: number) => { const v = Math.round(((((a % 360) + 540) % 360) - 180) * 10) / 10; return v === -180 ? 180 : v || 0; };
/** La misma nota o el mismo sello, con su centro en c y girado a grados. */
export function ponerEn(e: Trazo, c: P, a = e.a ?? 0): Trazo {
  const m = marco(e), g = vuelta(a), q = { ...e };
  if (g) q.a = g; else delete q.a;
  if (e.t !== "nota") return { ...q, p: [c[0] - e.p[2] / 2, c[1] - e.p[3] / 2, e.p[2], e.p[3]].map(r1) };
  return { ...q, p: gira([c[0] + e.p[0] - (m[0] + m[2]) / 2, c[1] + e.p[1] - (m[1] + m[3]) / 2], c, g).map(r1) };
}
/** Lo que se le aparta a una nota para tocarla y para el papel: más holgado que su letra. */
const holgado = (e: Trazo): [number, number, number, number] => { const z = letra(e) / 5, l = (e.s ?? "").split("\n"); return [e.p[0], e.p[1] - 6 * z, e.p[0] + Math.max(...l.map((x) => x.length), 1) * 3 * z, e.p[1] + (l.length * 6 - 4) * z]; };
const recuadro = (q: P[], m = 0): [number, number, number, number] => { const x = q.map((a) => a[0]), y = q.map((a) => a[1]); return [Math.min(...x) - m, Math.min(...y) - m, Math.max(...x) + m, Math.max(...y) + m]; };
/** Las cuatro esquinas del recuadro, giradas con lo que encierran. */
const rincones = (e: Trazo): P[] => (e.t === "sello" ? puntos(e) : e.t === "nota" ? esquinas(holgado(e)).map((m) => (e.a ? gira(m, pivote(e), e.a) : m)) : esquinas(caja(e)));

export function caja(e: Trazo): [number, number, number, number] {
  return e.t === "nota" ? (e.a ? recuadro(rincones(e)) : holgado(e)) : recuadro(puntos(e), e.m ?? 0);
}

export function distancia(e: Trazo, m: P): number {
  if (e.t === "nota" || e.t === "foto" || e.t === "sello") { const c = e.t === "nota" ? holgado(e) : marco(e), [x, y] = e.a ? gira(m, pivote(e), -e.a) : m; return x >= c[0] && x <= c[2] && y >= c[1] && y <= c[3] ? 0 : 99; }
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
export function transformar(e: Trazo, como: "espejo" | "girar" | "copiar", eje?: P): Trazo {
  // Con eje, varios elementos giran o se reflejan juntos alrededor del mismo punto (una pieza con sus marcas)
  const c = caja({ ...e, m: 0 }), cx = eje?.[0] ?? (c[0] + c[2]) / 2, cy = eje?.[1] ?? (c[1] + c[3]) / 2;
  if (como === "copiar") return { ...e, id: `${Date.now()}${Math.round(Math.random() * 999)}`, p: esCaja(e) ? [e.p[0] + 15, e.p[1] + 15, e.p[2], e.p[3]] : e.p.map((n) => n + 15) };
  // Una etiqueta gira con su pieza; al reflejarla cambia de sitio, pero se sigue pudiendo leer
  if (e.t === "nota" || e.t === "sello") { const [x, y] = eje ? centroDe(e) : [cx, cy], a = e.a ?? 0; return como === "girar" ? ponerEn(e, eje ? [cx - (y - cy), cy + (x - cx)] : centroDe(e), a + 90) : ponerEn(e, eje ? [2 * cx - x, y] : centroDe(e), -a); }
  if (esCaja(e)) { const mx = e.p[0] + e.p[2] / 2, my = e.p[1] + e.p[3] / 2; return como === "girar" ? { ...e, p: [cx - (my - cy) - e.p[3] / 2, cy + (mx - cx) - e.p[2] / 2, e.p[3], e.p[2]] } : { ...e, p: [2 * cx - mx - e.p[2] / 2, e.p[1], e.p[2], e.p[3]] }; }
  return { ...e, p: e.p.map((n, i) => (como === "espejo" ? (i % 2 ? n : 2 * cx - n) : i % 2 ? cy + (e.p[i - 1] - cx) : cx - (e.p[i + 1] - cy))) };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const GROSOR = [0, 0.35, 0.6, 1.1];
/** El transform que lleva el dibujo del sello a su sitio, su tamaño y su giro. */
export const alSello = (e: Trazo) => { const [x, y, w, h] = CAJA_SELLO, [cx, cy] = pivote(e); return `translate(${f(cx)} ${f(cy)}) rotate(${e.a ?? 0}) scale(${(e.p[2] / w).toFixed(5)} ${(e.p[3] / h).toFixed(5)}) translate(${-(x + w / 2)} ${-(y + h / 2)})`; };

/** Un elemento como SVG a escala (el mismo dibujo para PDF, imagen y SVG). */
export function comoSvg(e: Trazo): string {
  if (e.t === "foto") return `<image x="${f(e.p[0])}" y="${f(e.p[1])}" width="${f(e.p[2])}" height="${f(e.p[3])}" preserveAspectRatio="none" opacity="${e.o ?? 1}" href="${e.s}"/>`;
  if (e.t === "nota") return `<text x="${f(e.p[0])}" y="${f(e.p[1])}" font-family="Helvetica, Arial, sans-serif" font-size="${letra(e)}" fill="${e.c}" stroke="none"${e.a ? ` transform="rotate(${e.a} ${f(e.p[0])} ${f(e.p[1])})"` : ""}>${(e.s ?? "").split("\n").map((l, i) => `<tspan x="${f(e.p[0])}" dy="${i ? letra(e) * 1.2 : 0}">${esc(l)}</tspan>`).join("")}</text>`;
  if (e.t === "sello") return `<path d="${SELLO}" fill="${e.c}" stroke="none" transform="${alSello(e)}"/>`;
  // Las medidas puestas las escribe quien sabe a qué tamaño se van a leer
  if (e.f === "medida") return "";
  const w = GROSOR[e.w ?? 2], m = margen(e), fl = flechas(e);
  return `<path d="${camino(e)}" stroke="${e.c}" stroke-width="${w}"${e.g ? ' stroke-dasharray="3 2"' : ""}/>${m ? `<path d="${m}" stroke="${e.c}" stroke-width=".3" stroke-dasharray="2.5 1.5"/>` : ""}${fl ? `<path d="${fl}" fill="${e.c}" stroke="none"/>` : ""}`;
}

/** Junta el molde base y lo dibujado en un solo SVG a escala. encima: lo que va sobre todo lo demás, sabiendo cuánto mide el dibujo de ancho. */
export function componer(nombre: string, base: Molde | null, els: Trazo[], firma = "", encima?: (ancho: number) => string): Molde | null {
  let x0 = base ? 0 : Infinity, y0 = base ? 0 : Infinity, x1 = base ? base.ancho : -Infinity, y1 = base ? base.alto : -Infinity;
  for (const e of els) { const c = caja(e); x0 = Math.min(x0, c[0]); y0 = Math.min(y0, c[1]); x1 = Math.max(x1, c[2]); y1 = Math.max(y1, c[3]); }
  if (!Number.isFinite(x0)) return null;
  if (!base || x0 < 0 || y0 < 0 || x1 > base.ancho || y1 > base.alto) { x0 -= 10; y0 -= 10; x1 += 10; y1 += 10; }
  const w = x1 - x0, h = y1 - y0, orden = [...els.filter((e) => e.t === "foto"), ...els.filter((e) => e.t !== "foto")];
  const marca = firma ? `<text x="${f(x1 - 3)}" y="${f(y1 - 3)}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="3.2" fill="#77777c" stroke="none">${esc(firma)}</text>` : "";
  const capa = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${orden.map(comoSvg).join("")}${marca}</g>${encima?.(w) ?? ""}`;
  const raiz = `width="${f(w)}" height="${f(h)}" viewBox="${f(x0)} ${f(y0)} ${f(w)} ${f(h)}"`;
  // Las fotos van debajo de los trazos y encima del molde base
  const svg = base
    ? base.svg.replace(/<svg([^>]*?)\swidth="[^"]*"\sheight="[^"]*"([^>]*?)viewBox="[^"]*"/, `<svg$1 ${raiz}$2`).replace(/<\/svg>\s*$/, `${capa}</svg>`)
    : `<svg xmlns="http://www.w3.org/2000/svg" ${raiz}>${capa}</svg>`;
  return { nombre, svg, ancho: w, alto: h };
}

/** ¿El punto m cae dentro del contorno q? */
export const dentro = (q: P[], m: P) => { let d = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > m[1] !== q[j][1] > m[1] && m[0] < ((q[j][0] - q[i][0]) * (m[1] - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) d = !d; return d; };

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
  const dib = els.filter((e) => e.t !== "foto" && e.f !== "medida"), grupo = new Map<string, Trazo[]>(), sueltos: Trazo[] = [];
  // Primero los grupos que ya vienen armados (moldes base vueltos editables): manda su contorno más grande
  const porK = new Map<string, Trazo[]>();
  for (const e of dib) if (e.k) porK.set(e.k, [...(porK.get(e.k) ?? []), e]);
  const armados = new Set<string>();
  for (const g of porK.values()) {
    const cabeza = g.filter(cerrado).sort((a, b) => areaDe(b) - areaDe(a))[0];
    if (!cabeza) continue;
    grupo.set(cabeza.id, [cabeza, ...g.filter((e) => e.id !== cabeza.id)]);
    for (const e of g) armados.add(e.id);
  }
  const libres = dib.filter((e) => !armados.has(e.id)), cerr = [...libres.filter(cerrado), ...[...grupo.values()].map((g) => g[0])].sort((a, b) => areaDe(a) - areaDe(b));
  const centro = (e: Trazo): P => { const c = caja({ ...e, m: 0 }); return [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2]; };
  // Una pieza cerrada dentro de otra más grande es un detalle de esa (un bolsillo marcado, un ojal), no otra pieza
  // Un piquete va montado en el borde: es de esa pieza aunque su centro caiga una décima por fuera
  const madre = (e: Trazo) => cerr.find((c) => c.id !== e.id && areaDe(c) > (cerrado(e) ? areaDe(e) : 0) && (dentro(puntos(c), centro(e)) || (e.f === "piquete" && distancia({ ...c, m: 0 }, centro(e)) < 2)));
  for (const c of libres.filter(cerrado)) if (!madre(c)) grupo.set(c.id, [c]);
  for (const e of libres) {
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
    for (const e of g) { for (const [x, y] of rincones(e)) { const X = cx + (x - cx) * Math.cos(r) - (y - cy) * Math.sin(r), Y = cy + (x - cx) * Math.sin(r) + (y - cy) * Math.cos(r); x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); } }
    x0 -= 4; y0 -= 4; x1 += 4; y1 += 4;
    return { nombre: "", ancho: x1 - x0, alto: y1 - y0, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${f(x1 - x0)}" height="${f(y1 - y0)}" viewBox="${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(y1 - y0)}"><g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${giro.toFixed(2)} ${f(cx)} ${f(cy)})">${g.map(comoSvg).join("")}</g></svg>` };
  }
}

/** Una copia del grupo con ids nuevos, corrida para que su centro quede en m. */
export function copiaEn(g: Trazo[], m: P): Trazo[] {
  const c = caja({ ...g[0], m: 0 }), dx = m[0] - (c[0] + c[2]) / 2, dy = m[1] - (c[1] + c[3]) / 2, k = g.length > 1 ? `c${Date.now().toString(36)}${Math.round(Math.random() * 999)}` : undefined;
  return g.map((e, i) => ({ ...e, ...(k ? { k } : {}), id: `${Date.now()}${i}${Math.round(Math.random() * 999)}`, p: esCaja(e) ? [e.p[0] + dx, e.p[1] + dy, e.p[2], e.p[3]] : e.p.map((n, j) => Math.round((n + (j % 2 ? dy : dx)) * 10) / 10) }));
}

/**
 * El borde de un trazo que queda bajo el punto m, para casar costuras: en una pieza es el lado entre dos esquinas
 * (se extiende mientras el contorno no quiebre más de 28°); en lo demás, el trazo entero.
 */
export function bordeEn(e: Trazo, m: P): { p: P[]; l: number; ini: number; fin: number } {
  const q = puntos(e);
  if (!cerrado(e) && e.n && q.length > 2) {
    // Una línea editada por puntos se cose por tramos: el que va de un quiebre al otro
    let cual = 0, min = Infinity;
    for (let i = 0; i < q.length - 1; i++) { const d = distancia({ ...e, t: "linea", p: [...q[i], ...q[i + 1]] }, m); if (d < min) { min = d; cual = i; } }
    const ini = e.n.filter((i) => i <= cual).at(-1) ?? 0, fin = e.n.find((i) => i > cual) ?? q.length - 1, p = q.slice(ini, fin + 1);
    return { p, l: p.reduce((s, a, i) => (i ? s + d2(a, p[i - 1]) : 0), 0), ini, fin: fin - 1 };
  }
  if (!cerrado(e) || q.length < 3) return { p: q, l: largo(e), ini: 0, fin: q.length - 2 };
  const n = q.length, seg = (i: number): [P, P] => [q[((i % n) + n) % n], q[(((i + 1) % n) + n) % n]];
  let cual = 0, min = Infinity;
  for (let i = 0; i < n; i++) { const [a, b] = seg(i), l = d2(a, b) || 1, t = Math.max(0, Math.min(1, ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / (l * l))), d = d2(m, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); if (d < min) { min = d; cual = i; } }
  const quiebre = (i: number) => { const [a, b] = seg(i), [, c] = seg(i + 1), u = Math.atan2(b[1] - a[1], b[0] - a[0]), w = Math.atan2(c[1] - b[1], c[0] - b[0]); let d = Math.abs(u - w); if (d > Math.PI) d = 2 * Math.PI - d; return d > (28 * Math.PI) / 180; };
  let ini = cual, fin = cual, pasos = 0;
  while (pasos++ < n && !quiebre(ini - 1) && ((ini - 1 - fin) % n + n) % n !== 0) ini--;
  while (pasos++ < 2 * n && !quiebre(fin) && ((fin + 1 - ini) % n + n) % n !== 0) fin++;
  const out: P[] = [seg(ini)[0]];
  for (let i = ini; i <= fin; i++) out.push(seg(i)[1]);
  return { p: out, l: out.reduce((s, a, i) => (i ? s + d2(a, out[i - 1]) : 0), 0), ini, fin };
}

// ---------- Transformaciones de patronaje (sobre piezas hechas punto por punto) ----------
/** El lado de la pieza más cercano a m: índice del primer punto y el punto más cercano sobre ese lado. */
function ladoEn(q: P[], m: P) {
  let i0 = 0, min = Infinity, pie: P = q[0];
  for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], l = d2(a, b) || 1, t = Math.max(0, Math.min(1, ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / (l * l))), c: P = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], d = d2(m, c); if (d < min) { min = d; i0 = i; pie = c; } }
  return { i: i0, pie };
}
/** Hacia adentro de la pieza, perpendicular al tramo a→b. */
function adentro(q: P[], a: P, b: P, desde: P): P {
  const l = d2(a, b) || 1, n: P = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  return dentro(q, [desde[0] + n[0] * 2, desde[1] + n[1] * 2]) ? n : [-n[0], -n[1]];
}

/** El trazo sin sus puntos marcados: para cuando p se arma de nuevo y esos lugares ya no valen. */
export const sinPuntos = (e: Trazo): Trazo => { const q = { ...e }; delete q.n; delete q.v; return q; };

/** Media pieza → pieza entera: se refleja sobre el lado tocado, que es el doblez. */
export function desdoblar(e: Trazo, m: P): Trazo {
  const q = puntos(e), n = q.length, { i } = ladoEn(q, m), a = q[i], b = q[(i + 1) % n], l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
  const espejo = (p: P): P => { const t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l2, x = a[0] + t * (b[0] - a[0]), y = a[1] + t * (b[1] - a[1]); return [2 * x - p[0], 2 * y - p[1]]; };
  // De b se da la vuelta hasta a; de ahí se vuelve por el reflejo
  const ida: P[] = [];
  for (let k = 1; k <= n; k++) ida.push(q[(i + k) % n]);
  const entera = [...ida, ...ida.slice(1, -1).reverse().map(espejo)], pieza = { ...sinPuntos(e), p: entera.flat().map(r1) };
  if (!e.n || !e.v) return pieza;
  // Sus puntos se repiten en el reflejo. Los dos del doblez dejan de ser esquina si por ahí la línea sigue derecho
  const doble = (v: number[]) => v.map((j) => (j - i - 1 + n) % n).filter((k) => k > 0 && k < n - 1).flatMap((k) => [k, 2 * n - 2 - k]), orden = (v: number[]) => v.sort((x, y) => x - y);
  const sigue = [[0, i + 2], [n - 1, i - 1]].filter(([k, vecino]) => quiebreEn(entera, k) < (e.n!.includes((vecino + n) % n) ? 1 : 12)).map(([k]) => k);
  return { ...pieza, n: orden([...doble(e.n), ...[0, n - 1].filter((k) => !sigue.includes(k))]), v: orden([...doble(e.v), ...sigue]) };
}

/** Una pinza sobre el lado tocado: dos patas y su eje, del ancho y largo dados. Son marcas; el contorno no cambia. */
export function pinza(e: Trazo, m: P, ancho: number, hondo: number): Trazo[] {
  const q = puntos(e), n = q.length, { i, pie } = ladoEn(q, m), a = q[i], b = q[(i + 1) % n], l = d2(a, b) || 1, d: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], nn = adentro(q, a, b, pie);
  const p1: P = [pie[0] - (d[0] * ancho) / 2, pie[1] - (d[1] * ancho) / 2], p2: P = [pie[0] + (d[0] * ancho) / 2, pie[1] + (d[1] * ancho) / 2], punta: P = [pie[0] + nn[0] * hondo, pie[1] + nn[1] * hondo];
  const linea = (u: P, v: P, g = false): Trazo => ({ id: `${Date.now()}${Math.round(Math.random() * 9999)}`, t: "linea", c: e.c, p: [...u, ...v].map(r1), ...(g ? { g: true, w: 1 } : {}) });
  return [linea(p1, punta), linea(p2, punta), linea(pie, punta, true)];
}

/** Abrir para dar vuelo: el borde tocado (el ruedo) crece los milímetros pedidos y el borde opuesto queda igual, como cortar y abrir en muchos puntos. */
export function darVuelo(e: Trazo, m: P, extra: number): { pieza: Trazo; mapa: (p: P) => P } | null {
  const q0 = puntos(e), ruedo = bordeEn(e, m).p, A = ruedo[0], B = ruedo[ruedo.length - 1], L = d2(A, B);
  if (L < 10) return null;
  const d: P = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], medio = ruedo[Math.floor(ruedo.length / 2)], nn = adentro(q0, A, B, ruedo.length > 2 ? [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] : medio);
  const st = (p: P): P => [(p[0] - A[0]) * d[0] + (p[1] - A[1]) * d[1], (p[0] - A[0]) * nn[0] + (p[1] - A[1]) * nn[1]];
  const T = Math.max(...q0.map((p) => st(p)[1]));
  if (T < 10) return null;
  const giro = Math.min(2.6, extra / T), R = L / giro - 0, fino: P[] = [];
  // Cada lado se parte en tramos de un centímetro para que pueda curvarse
  for (let i = 0; i < q0.length; i++) { const a = q0[i], b = q0[(i + 1) % q0.length], k = Math.max(1, Math.ceil(d2(a, b) / 10)); for (let j = 0; j < k; j++) fino.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]); }
  const mapa = (p: P): P => {
    const [s_, t] = st(p), fi = (s_ / L - 0.5) * giro, r = R + (T - t), x = r * Math.sin(fi), y = R + T - r * Math.cos(fi);
    return [A[0] + d[0] * (L / 2 + x) + nn[0] * y, A[1] + d[1] * (L / 2 + x) + nn[1] * y];
  };
  if (e.n?.length) {
    // Tramo por tramo, para que sus quiebres queden donde estaban
    const p: P[] = [], n: number[] = [], N = q0.length;
    e.n.forEach((ini, j) => {
      const cuantos = ((e.n![(j + 1) % e.n!.length] - ini + N) % N) || N, tramo: P[] = [];
      for (let i = 0; i < cuantos; i++) { const a = q0[(ini + i) % N], b = q0[(ini + i + 1) % N], k = Math.max(1, Math.ceil(d2(a, b) / 10)); for (let g = 0; g < k; g++) tramo.push([a[0] + ((b[0] - a[0]) * g) / k, a[1] + ((b[1] - a[1]) * g) / k]); }
      tramo.push(q0[(ini + cuantos) % N]);
      n.push(p.length); p.push(...simplificar(tramo.map(mapa), 0.25).slice(0, -1));
    });
    return { pieza: { ...e, p: p.flat().map(r1), n, v: [] }, mapa };
  }
  const nuevo = fino.map(mapa), limpio = simplificar([...nuevo, nuevo[0]], 0.25).slice(0, -1);
  return { pieza: { ...sinPuntos(e), p: limpio.flat().map(r1) }, mapa };
}

/** Un contorno a lápiz o un círculo, convertido en pieza de puntos: así se le puede dar margen, desdoblar, poner pinzas o abrir. */
export function aPieza(e: Trazo): Trazo | null {
  let q = e.t === "elipse" ? Array.from({ length: 48 }, (_, i): P => [e.p[0] + e.p[2] / 2 + (Math.cos((i * Math.PI) / 24) * e.p[2]) / 2, e.p[1] + e.p[3] / 2 + (Math.sin((i * Math.PI) / 24) * e.p[3]) / 2]) : simplificar(puntos(e), 0.6);
  if (e.t !== "elipse" && q.length > 3 && d2(q[0], q[q.length - 1]) < 8) q = q.slice(0, -1);
  if (q.length < 3) return null;
  const { g: _g, f: _f, ...resto } = sinPuntos(e);
  void _g; void _f;
  return { ...resto, t: "pieza", p: q.flat().map(r1), ...(e.g ? { g: true } : {}) };
}

/** Curva un lado de la pieza para que pase por el punto m (sisa, escote, cadera). El lado va de esquina a esquina y se puede volver a curvar. */
export function curvarLado(e: Trazo, lado: { ini: number; fin: number }, m: P): Trazo {
  const q = puntos(e), n = q.length, en = (i: number) => q[((i % n) + n) % n], a = en(lado.ini), b = en(lado.fin + 1), c: P = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2];
  const pasos = Math.max(6, Math.min(14, Math.round((d2(a, m) + d2(m, b)) / 30))), curva: P[] = [];
  for (let i = 1; i < pasos; i++) { const t = i / pasos, u = 1 - t; curva.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
  // La pieza se recorre desde el final del lado hasta su comienzo, y ahí entra la curva nueva
  const resto: P[] = [];
  for (let i = lado.fin + 1; ; i++) { resto.push(en(i)); if (((i - lado.ini) % n + n) % n === 0) break; if (resto.length > n) break; }
  const pieza = { ...sinPuntos(e), p: [...resto, ...curva].flat().map(r1) };
  if (!e.n || !e.v) return pieza;
  const quedan = (v: number[]) => v.map((i) => (((i - lado.fin - 1) % n) + n) % n).filter((k) => k < resto.length), puestos = quedan(e.n);
  return { ...pieza, n: [...new Set([0, resto.length - 1, ...puestos])].sort((x, y) => x - y), v: quedan(e.v).filter((k) => k > 0 && k < resto.length - 1).sort((x, y) => x - y) };
}

/** Lleva un elemento a un ancho y alto exactos (su recuadro), dejando quieta la esquina de arriba a la izquierda. Una línea toma el largo pedido. */
export function aMedida(e: Trazo, ancho: number | null, alto: number | null, largoLinea: number | null = null): Trazo {
  if (largoLinea && e.t === "linea" && e.p.length === 4) { const l = Math.hypot(e.p[2] - e.p[0], e.p[3] - e.p[1]) || 1, f = largoLinea / l; return { ...e, p: [e.p[0], e.p[1], e.p[0] + (e.p[2] - e.p[0]) * f, e.p[1] + (e.p[3] - e.p[1]) * f].map(r1) }; }
  const c = caja({ ...e, m: 0 }), w = c[2] - c[0], h = c[3] - c[1];
  let fx = ancho && w > 0.5 ? ancho / w : 1, fy = alto && h > 0.5 ? alto / h : 1;
  if (e.t === "foto") { const f = ancho ? fx : fy; fx = f; fy = f; }
  if (e.t === "nota" || e.t === "sello") return e;
  if (esCaja(e)) return { ...e, p: [e.p[0], e.p[1], e.p[2] * fx, e.p[3] * fy].map(r1) };
  return { ...e, p: e.p.map((v, i) => (i % 2 ? c[1] + (v - c[1]) * fy : c[0] + (v - c[0]) * fx)).map(r1) };
}

/** Tallas vecinas de una pieza: crece o se encoge en ancho y largo desde su centro, una copia por talla. Es un escalado proporcional. */
export function escalar(e: Trazo, dAncho: number, dLargo: number, arriba: number, abajo: number, fijo: [number, number] = [0.5, 0.5]): Trazo[] {
  // El punto fijo es el que no se mueve entre tallas: 0 a 1 a lo ancho y a lo alto del recuadro de la pieza
  const c = caja({ ...e, m: 0 }), w = c[2] - c[0] || 1, h = c[3] - c[1] || 1, cx = c[0] + w * fijo[0], cy = c[1] + h * fijo[1], out: Trazo[] = [];
  for (let k = -abajo; k <= arriba; k++) {
    if (!k) continue;
    const fx = (w + k * dAncho) / w, fy = (h + k * dLargo) / h, id = `${Date.now()}${k + 50}${Math.round(Math.random() * 999)}`, color = k > 0 ? "#1456c4" : "#0d8a4f";
    if (fx <= 0.2 || fy <= 0.2) continue;
    const x0 = cx + (c[0] - cx) * fx, y0 = cy + (c[1] - cy) * fy, p = esCaja(e) ? [x0, y0, w * fx, h * fy] : e.p.map((n, i) => (i % 2 ? cy + (n - cy) * fy : cx + (n - cx) * fx));
    out.push({ ...e, id, c: color, g: true, w: 1, p: p.map(r1) });
    out.push({ id: `${id}n`, t: "nota", c: color, s: `Talla ${k > 0 ? "+" : "−"}${Math.abs(k)}`, p: [r1(x0 + 3), r1(y0 + 8 + (k + abajo) * 6)] });
  }
  return out;
}

/** Cuánto gira el contorno en el punto i, en grados. Más de 28 es una esquina. */
export function quiebreEn(q: P[], i: number) {
  const n = q.length, a = q[(i - 1 + n) % n], b = q[i], c = q[(i + 1) % n];
  let d = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(c[1] - b[1], c[0] - b[0]));
  if (d > Math.PI) d = 2 * Math.PI - d;
  return (d * 180) / Math.PI;
}

/** Los puntos que se pueden agarrar: en una pieza, las esquinas siempre; los de una curva, solo si a este acercamiento caben sin amontonarse. */
export function asasDe(e: Trazo, minMm: number): { i: number; p: P }[] {
  // Etiquetas, sellos y piquetes se agarran por el cuerpo y tienen sus propias asas: girar y tamaño
  if (e.t === "sello" || e.f === "piquete" || (e.f === "medida" && e.p.length < 4)) return [];
  if (esCaja(e)) return [{ i: 0, p: [e.p[0] + e.p[2], e.p[1] + e.p[3]] }];
  if (e.t !== "linea" && e.t !== "curva" && e.t !== "pieza") return [];
  const q = puntos({ ...e, t: "linea" }), n = q.length, todas = q.map((p, i) => ({ i, p }));
  // Editada por puntos: los suyos y nada más
  if (e.n && e.v) return [...e.n, ...e.v].sort((x, y) => x - y).map((i) => todas[i]);
  return e.t !== "pieza" || n < 4 ? todas : todas.filter(({ i }) => quiebreEn(q, i) > 28 || (d2(q[i], q[(i - 1 + n) % n]) >= minMm && d2(q[i], q[(i + 1) % n]) >= minMm));
}

/** Una pieza llevada a otro ancho o alto, con todo lo suyo (pinzas, hilo, margen que vino del molde) en la misma proporción. */
export function grupoAMedida(g: Trazo[], ancho: number | null, alto: number | null): Trazo[] {
  const [e, ...resto] = g, n = aMedida(e, ancho, alto), a = caja({ ...e, m: 0 }), b = caja({ ...n, m: 0 });
  const fx = (b[2] - b[0]) / (a[2] - a[0] || 1), fy = (b[3] - b[1]) / (a[3] - a[1] || 1), x = (v: number) => a[0] + (v - a[0]) * fx, y = (v: number) => a[1] + (v - a[1]) * fy;
  // Las marcas van con la pieza sin deformarse: una etiqueta, un sello o un piquete siguen de su tamaño
  const suelta = (q: Trazo): Trazo | null => {
    if (q.t === "nota" || q.t === "sello") { const [u, v] = centroDe(q); return ponerEn(q, [x(u), y(v)]); }
    if (q.f !== "piquete") return null;
    const A: P = [x(q.p[0]), y(q.p[1])], B: P = [x(q.p[2]), y(q.p[3])], k = d2([q.p[0], q.p[1]], [q.p[2], q.p[3]]) / (d2(A, B) || 1) / 2, m: P = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], u: P = [(B[0] - A[0]) * k, (B[1] - A[1]) * k];
    return { ...q, p: [m[0] - u[0], m[1] - u[1], m[0] + u[0], m[1] + u[1]].map(r1) };
  };
  return [n, ...resto.map((q) => suelta(q) ?? ({ ...q, p: (esCaja(q) ? [x(q.p[0]), y(q.p[1]), q.p[2] * fx, q.p[3] * fy] : q.p.map((v, i) => (i % 2 ? y(v) : x(v)))).map(r1) }))];
}
