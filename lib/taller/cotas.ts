// Las medidas de cada pieza, lado por lado: se ven en la mesa, salen impresas y se comprueban con la regla. Todo en milímetros.
import type { Trazo } from "./datos";
import { crecer, largoDe, leer, tramos, type Crece } from "./puntos";
import { areaDe, caja, cerrado, dentro, distancia, gruposDe, largo, puntos, quiebreEn, sinPuntos, type P } from "./trazos";

/** Un lado va de esquina a esquina. c es su punto medio, u la dirección que lleva ahí, n hacia adentro de la pieza y hondo, cuánta pieza hay hacia ese lado. */
export type Lado = { p: P[]; l: number; c: P; u: P; n: P; hondo: number; cerrado?: boolean };
/** ancho y alto son de la línea por donde se cose; corte, los mismos con el margen puesto. sitio: dónde cabe su rótulo. */
export type PiezaMedida = { n: number; id: string; nombre: string; ancho: number; alto: number; corte: [number, number] | null; lados: Lado[]; sitio: P };

export const enCm = (mm: number) => (Math.round(mm) / 10).toFixed(1).replace(".", ",");

/** De c hacia n, a qué distancia vuelve a salir de la pieza. */
function hondo(q: P[], c: P, n: P): number {
  let min = Infinity;
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length], dx = b[0] - a[0], dy = b[1] - a[1], d = n[0] * dy - n[1] * dx;
    if (Math.abs(d) < 1e-9) continue;
    const t = ((a[0] - c[0]) * dy - (a[1] - c[1]) * dx) / d, s = ((a[0] - c[0]) * n[1] - (a[1] - c[1]) * n[0]) / d;
    if (t > 0.6 && s >= 0 && s <= 1 && t < min) min = t;
  }
  return min;
}

/** Un tramo dibujado, con su largo y dónde se le pone el número: hacia adentro de su pieza o, si es una línea suelta, por el lado de afuera de su curva. */
export function comoLado(p: P[], pieza: P[] | null, vuelta = false): Lado | null {
  const pasos = p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1])), l = pasos.reduce((s, x) => s + x, 0);
  if (l < 0.5) return null;
  let i = 0, van = 0;
  while (i < pasos.length - 1 && van + pasos[i] < l / 2) van += pasos[i++];
  const a = p[i], b = p[i + 1], d = pasos[i] || 1, t = (l / 2 - van) / d, u: P = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], c: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], n: P = [-u[1], u[0]], otro: P = [u[1], -u[0]];
  if (pieza) { const adentro = dentro(pieza, [c[0] + n[0] * 0.8, c[1] + n[1] * 0.8]) ? n : otro; return { p, l, c, u, n: adentro, hondo: hondo(pieza, c, adentro), ...(vuelta ? { cerrado: true } : {}) }; }
  const z = p[p.length - 1], combado = (c[0] - (p[0][0] + z[0]) / 2) * n[0] + (c[1] - (p[0][1] + z[1]) / 2) * n[1];
  return { p, l, c, u, n: Math.abs(combado) > 2 ? (combado > 0 ? n : otro) : n[1] < -0.05 || (Math.abs(n[1]) <= 0.05 && n[0] < 0) ? n : otro, hondo: Infinity, ...(vuelta ? { cerrado: true } : {}) };
}
/** Los lados de una pieza cerrada, de esquina a esquina, como los separa «Casar». */
export function ladosDe(e: Trazo): Lado[] {
  if (e.t !== "pieza") return [];
  const q = puntos(e), n = q.length;
  if (n < 3) return [];
  const esquinas = q.map((_, i) => i).filter((i) => quiebreEn(q, i) > 28), out: (Lado | null)[] = [];
  if (!esquinas.length) out.push(comoLado([...q, q[0]], q, true));
  else esquinas.forEach((i, j) => {
    const fin = esquinas[(j + 1) % esquinas.length], p: P[] = [q[i]];
    for (let k = i; k % n !== fin || p.length < 2; k++) { p.push(q[(k + 1) % n]); if (p.length > n + 1) break; }
    out.push(comoLado(p, q));
  });
  return out.filter((l) => l !== null);
}
/** Los tramos de una línea, o de una pieza mirada punto por punto. Van en el mismo orden que los de su hebra. */
export function tramosDe(e: Trazo): Lado[] {
  const h = leer(e), q = e.t === "pieza" ? puntos(e) : null;
  return h ? tramos(h).map((t) => comoLado(t.p, q, t.cerrado) ?? { p: t.p, l: largoDe(t.p), c: t.p[0], u: [1, 0], n: [0, 1], hondo: Infinity }) : [];
}

/** La línea por donde se cose. Los moldes base traen costura y corte como dos contornos: manda el de adentro. */
function costura(g: Trazo[]): Trazo {
  const a = caja({ ...g[0], m: 0 }), A = areaDe(g[0]);
  const dentroDe = g.slice(1).filter((e) => cerrado(e) && !e.g && areaDe(e) > A * 0.5).filter((e) => { const b = caja({ ...e, m: 0 }); return [b[0] - a[0], b[1] - a[1], a[2] - b[2], a[3] - b[3]].every((d) => d > -0.6 && d < 45); });
  return dentroDe.sort((x, y) => areaDe(y) - areaDe(x))[0] ?? g[0];
}

const RENGLON = /^Pieza: ?(\S.*)$/m;
/** Nombre que ella le puso en la etiqueta, o el rótulo que trae el molde base. */
function nombreDe(g: Trazo[]): string {
  const notas = g.filter((e) => e.t === "nota" && e.s).map((e) => e.s!), suyo = notas.map((s) => s.match(RENGLON)?.[1]).find(Boolean);
  if (suyo) return suyo.trim().slice(0, 28);
  return notas.map((s) => s.split("\n")[0].replace(/^\d+\.? /, "").trim()).find((s) => /^\p{Lu}[\p{L} ,]{2,27}$/u.test(s) && !/^(DOBLE EME|FreeSewing|Nota|Talla|Cortar|Hilo|Al doblez|Centro|Línea|Molde|Casar|El )/i.test(s)) ?? "";
}

/** Un sitio dentro de la pieza donde el rótulo no pise medidas, notas ni, si se puede, líneas; lo más al centro que se pueda. */
function campo(e: Trazo, g: Trazo[], lados: Lado[], w: number, h: number): P {
  const q = puntos(e), c = caja({ ...e, m: 0 }), mx = (c[0] + c[2]) / 2, my = (c[1] + c[3]) / 2, N = 22, sitios: { p: P; d: number }[] = [];
  const otros = g.filter((x) => x.id !== e.id && x.t !== "foto"), rotula = (x: Trazo) => x.t === "nota" || x.t === "sello", notas = otros.filter(rotula).map(caja), lineas = otros.filter((x) => !rotula(x)), letras = lados.map((l) => letrero(l, 14));
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) { const p: P = [c[0] + ((c[2] - c[0]) * i) / N, c[1] + ((c[3] - c[1]) * j) / N]; sitios.push({ p, d: Math.hypot((p[0] - mx) / (c[2] - c[0] || 1), (p[1] - my) / (c[3] - c[1] || 1)) }); }
  sitios.sort((a, b) => a.d - b.d);
  const orilla = (p: P): P[] => [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [0, 0], [-0.5, 0], [0.5, 0]].map(([x, y]) => [p[0] + (x * w) / 2, p[1] + (y * h) / 2]);
  const cabe = ({ p }: { p: P }) => orilla(p).every((m) => dentro(q, m) && !notas.some((b) => m[0] > b[0] - 2 && m[0] < b[2] + 2 && m[1] > b[1] - 2 && m[1] < b[3] + 2)) && !letras.some((t) => Math.abs(t.x - p[0]) < w / 2 + 9 && Math.abs(t.y - p[1]) < h / 2 + 7);
  const van = sitios.filter(cabe), limpio = van.find(({ p }) => orilla(p).every((m) => !lineas.some((x) => distancia(x, m) < h * 0.3)));
  return (limpio ?? van[0] ?? sitios.find(({ p }) => dentro(q, p)))?.p ?? [mx, my];
}

/** Las piezas del dibujo con su número, su nombre y sus medidas. Buscarle sitio al rótulo cuesta: sin él alcanza para medir mientras se arrastra. */
export function medirPiezas(els: Trazo[], conSitio = true): PiezaMedida[] {
  const puestas = els.filter((e) => e.f === "medida" && e.p.length === 4);
  return gruposDe(els).grupos.map((g, i) => {
    const e = costura(g), a = caja({ ...e, m: 0 }), nombre = nombreDe(g), lados = ladosDe(e);
    // El margen de un molde base cortado al doblez viene como línea abierta: también cuenta
    const b = [g[0], ...g.filter((x) => x.g && !cerrado(x) && x.t !== "nota" && x.t !== "foto" && largo(x) > largo(e) * 0.35)].map(caja).reduce((u, c) => [Math.min(u[0], c[0]), Math.min(u[1], c[1]), Math.max(u[2], c[2]), Math.max(u[3], c[3])]);
    const corte: [number, number] | null = b[2] - b[0] - (a[2] - a[0]) > 1 || b[3] - b[1] - (a[3] - a[1]) > 1 ? [b[2] - b[0], b[3] - b[1]] : null;
    return { n: i + 1, id: g[0].id, nombre, ancho: a[2] - a[0], alto: a[3] - a[1], corte, lados, sitio: conSitio ? campo(e, puestas.length ? [...g, ...puestas] : g, lados, Math.min(64, (a[2] - a[0]) * 0.7), Math.min(16, (a[3] - a[1]) * 0.5)) : [0, 0] };
  });
}

/** Los lados que vale la pena rotular: los que dejan leer el número, y si son muchos, los más largos. */
export function rotulables(p: Pick<PiezaMedida, "lados">, minimo: number, cuantos = 14): Lado[] {
  const van = p.lados.filter((l) => l.l >= minimo);
  return van.length <= cuantos ? van : [...van].sort((a, b) => b.l - a.l).slice(0, cuantos);
}

/** Dónde y con qué giro va el número de un lado, separado de su línea. Siempre se lee de izquierda a derecha; si la pieza es tan angosta que chocaría con el de enfrente, va por fuera. */
export function letrero(l: Lado, separa: number): { x: number; y: number; giro: number } {
  if (l.hondo < separa * 3.7) separa = -separa;
  let giro = (Math.atan2(l.u[1], l.u[0]) * 180) / Math.PI;
  if (giro > 90.5) giro -= 180; else if (giro <= -89.5) giro += 180;
  return { x: l.c[0] + l.n[0] * separa, y: l.c[1] + l.n[1] * separa, giro };
}

/** Cuánto se separa de la línea el número en pantalla, en píxeles: en una curva van los puntos para agarrarla, y le hace falta más campo. */
export const separa = (l: Lado) => (l.p.length > 2 ? 21 : 12);
/** Desde qué largo se le escribe la medida a un lado: en pantalla, en píxeles; en el papel, en milímetros. */
export const EN_PANTALLA = 50, EN_PAPEL = 13;
/** ¿Qué medida quedó bajo el dedo? Las mismas que dibuja Cotas sobre la pieza elegida, a k píxeles por milímetro. */
export function medidaBajo(lados: Lado[], m: P, k: number): number {
  const van = rotulables({ lados }, EN_PANTALLA / k);
  const cual = van.find((l) => { const t = letrero(l, separa(l) / k), r = (-t.giro * Math.PI) / 180, dx = m[0] - t.x, dy = m[1] - t.y, x = (dx * Math.cos(r) - dy * Math.sin(r)) * k, y = (dx * Math.sin(r) + dy * Math.cos(r)) * k; return Math.abs(x) < 30 && Math.abs(y) < 18; });
  return cual ? lados.indexOf(cual) : -1;
}

export type { Crece };
const r1 = (n: number) => Math.round(n * 10) / 10;
/**
 * Un lado llevado a su medida exacta. Crece por las dos puntas o por una sola, conserva su curva, y los lados vecinos lo siguen
 * sin perder la suya. Si la pieza es un rectángulo, crece entera: el lado de enfrente también cambia.
 */
export function ladoAMedida(e: Trazo, i: number, largo: number, crece: Crece): Trazo {
  const L = ladosDe(e), l = L[i], n = e.p.length / 2;
  if (!l || largo < 1) return e;
  if (l.cerrado) { const f = largo / l.l, c = caja({ ...e, m: 0 }), cx = (c[0] + c[2]) / 2, cy = (c[1] + c[3]) / 2; return { ...e, p: e.p.map((v, j) => r1(j % 2 ? cy + (v - cy) * f : cx + (v - cx) * f)) }; }
  const va = crecer(L.map((x) => x.p), i, largo, crece, true).flatMap((x) => x.slice(0, -1)), [x0, y0] = L[0].p[0], ini = puntos(e).findIndex((q) => q[0] === x0 && q[1] === y0);
  // Los puntos conservan su lugar en la lista: así las medidas puestas y los puntos marcados saben cuál es cuál
  return va.length === n ? { ...e, p: va.map((_, j) => va[(j - ini + n) % n]).flat().map(r1) } : { ...sinPuntos(e), p: va.flat().map(r1) };
}
/** Por dónde conviene que crezca: si solo una punta está a escuadra, esa es la del doblez o el centro, y se queda quieta. */
export function creceDe(e: Trazo, i: number): Crece {
  const q = puntos(e), L = ladosDe(e), l = L[i];
  if (!l || l.cerrado) return "dos";
  const falta = (p: P) => Math.abs(quiebreEn(q, q.findIndex((x) => x[0] === p[0] && x[1] === p[1])) - 90), a = falta(l.p[0]), b = falta(l.p[l.p.length - 1]);
  // Una cintura con curva llega al centro casi a escuadra, no exacta
  return Math.min(a, b) > 6 || Math.abs(a - b) < 2 ? "dos" : a < b ? "fin" : "ini";
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), f = (n: number) => n.toFixed(1);
/** Las medidas como SVG a escala, para el papel: cada lado con su número y cada pieza con su nombre y su tamaño. */
export function cotasSvg(piezas: PiezaMedida[]): string {
  // El estilo va en cada texto: los moldes base traen su propia hoja de estilos y se lo cambiarían
  const z = 3.6, texto = (x: number, y: number, s: string, t: number, giro = 0, fuerte = false) => `<text x="${f(x)}" y="${f(y)}" style="fill:#1456c4;stroke:none;font-family:Helvetica,Arial,sans-serif;font-size:${t}px;font-weight:${fuerte ? "bold" : "normal"};text-anchor:middle"${giro ? ` transform="rotate(${giro.toFixed(1)} ${f(x)} ${f(y)})"` : ""}>${esc(s)}</text>`;
  return `<g>${piezas.map((p) => {
    const lados = rotulables(p, EN_PAPEL).map((l) => { const t = letrero(l, 4.2), r = (t.giro * Math.PI) / 180; return texto(t.x - Math.sin(r) * z * 0.35, t.y + Math.cos(r) * z * 0.35, l.cerrado ? `Contorno ${enCm(l.l)} cm` : `${enCm(l.l)} cm`, z, t.giro); }).join("");
    // En una pieza muy pequeña el rótulo taparía el dibujo: basta el número
    const chica = Math.min(p.ancho, p.alto) < 34 || p.ancho < 60;
    return `${lados}${texto(p.sitio[0], p.sitio[1] - (chica ? -1.5 : 1.6), chica ? String(p.n) : `${p.n}. ${p.nombre || "Pieza"}`, chica ? 5 : 5.4, 0, true)}${chica ? "" : texto(p.sitio[0], p.sitio[1] + 4.4, `${enCm(p.ancho)} × ${enCm(p.alto)} cm`, 4.2)}`;
  }).join("")}</g>`;
}
