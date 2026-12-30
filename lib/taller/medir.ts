// Las medidas que quedan puestas en la mesa: lo que hay entre dos puntos, o lo que mide un lado siguiendo su curva.
// No son parte de la pieza: la siguen. Si la pieza cambia, la medida cambia con ella. Todo en milímetros.
import { comoLado, enCm, ladosDe, letrero, rotulables, tramosDe, type Lado, type PiezaMedida } from "./cotas";
import type { Trazo } from "./datos";
import { enLinea, largoDe } from "./puntos";
import { areaDe, asasDe, cerrado, dentro, puntos, sentido, type P } from "./trazos";

export const ROJO_MEDIDA = "#c4161c";
export const esMedida = (e: Trazo) => e.f === "medida";
/** Lo que se puede medir y a lo que se pega una medida: líneas, piezas y piquetes. */
const medible = (e: Trazo) => !esMedida(e) && e.t !== "foto" && e.t !== "nota" && e.t !== "sello";
const contorno = (e: Trazo): P[] => { const q = puntos(e); return cerrado(e) ? [...q, q[0]] : q; };
const d2 = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const medio = (e: Trazo): P => [(e.p[0] + e.p[2]) / 2, (e.p[1] + e.p[3]) / 2];

/** Los lados o tramos de algo: los de una pieza, de esquina a esquina; un círculo tiene uno solo. */
export const partes = (e: Trazo): Lado[] => (e.t === "pieza" ? ladosDe(e) : e.t === "elipse" ? [comoLado(contorno(e), puntos(e), true)!] : e.f ? [] : tramosDe(e));
/** El lado que pasa por m, y de quién es. */
export function ladoEn(els: Trazo[], m: P, radio: number): { e: Trazo; l: Lado; i: number } | null {
  let mejor: { e: Trazo; l: Lado; i: number } | null = null, min = radio;
  for (const e of els) if (medible(e) && !e.f && enLinea(contorno(e), m).d <= min) partes(e).forEach((l, i) => { const d = enLinea(l.p, m).d; if (d <= min) { min = d; mejor = { e, l, i }; } });
  return mejor;
}

/** Una medida puesta, lista para pintar. recta: va de un punto a otro y lleva su propia línea. de: a quién le mide el lado. */
export type Puesta = { id: string; l: Lado; recta: boolean; de: string };
export function puestasDe(els: Trazo[]): Puesta[] {
  return els.filter(esMedida).flatMap((m): Puesta[] => {
    if (m.p.length === 4) { const l = comoLado(puntos(m), null); return l ? [{ id: m.id, l, recta: true, de: "" }] : []; }
    const x = ladoEn(els, [m.p[0], m.p[1]], 3);
    return x ? [{ id: m.id, l: x.l, recta: false, de: x.e.id }] : [];
  });
}
/** ¿Ese lado ya lleva su número, el que se escribe solo? minimo: desde qué largo se escribe. */
export const yaSeLee = ({ l: m }: Puesta, piezas: Pick<PiezaMedida, "lados">[], minimo: number) => piezas.some((z) => rotulables(z, minimo).some((l) => Math.abs(l.l - m.l) < 0.5 && d2(l.c, m.c) < 1 && Math.abs(l.u[0] * m.u[0] + l.u[1] * m.u[1]) > 0.99));
/** Cuánto se separa el número de su línea, en píxeles. */
export const separado = (p: Puesta) => (p.recta ? 13 : p.l.p.length > 2 ? 21 : 12);
/** La medida puesta que quedó bajo el dedo: por su número o por su línea. */
export function puestaBajo(van: Puesta[], m: P, k: number): string {
  const x = van.map((p) => { const t = letrero(p.l, separado(p) / k), r = (-t.giro * Math.PI) / 180, dx = m[0] - t.x, dy = m[1] - t.y, u = Math.abs(dx * Math.cos(r) - dy * Math.sin(r)) * k, v = Math.abs(dx * Math.sin(r) + dy * Math.cos(r)) * k; return { id: p.id, d: u < 32 && v < 17 ? Math.max(0, v - 9) : p.recta ? 9 + enLinea(p.l.p, m).d * k : 99 }; }).sort((a, b) => a.d - b.d)[0];
  return x && x.d < 19 ? x.id : "";
}

// ---------- Pegar la punta de una medida a lo dibujado ----------
/** Los puntos que se dejan medir solos: esquinas, puntas, piquetes y los cuatro extremos de un círculo. */
function firmes(e: Trazo, k: number): P[] {
  if (e.f === "piquete") return [medio(e)];
  if (e.f) return [];
  if (e.t === "elipse") { const [x, y, w, h] = e.p; return [[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]]; }
  const q = puntos(e);
  return e.t === "trazo" ? [q[0], q[q.length - 1]] : asasDe(e, 30 / k).map((a) => a.p);
}
/**
 * Dónde se pega m: primero, a un punto firme. Si la medida viene de a y va casi a nivel o casi a plomo, se endereza y llega justo al borde que tenga
 * cerca. Si no, al borde más cercano. null: no hay nada a la mano.
 */
export function pegarA(els: Trazo[], m: P, k: number, a?: P): P | null {
  const van = els.filter(medible);
  let mejor: P | null = null, min = 15 / k;
  for (const e of van) for (const p of firmes(e, k)) { const d = d2(p, m); if (d < min) { min = d; mejor = p; } }
  if (mejor) return mejor;
  const dx = a ? Math.abs(m[0] - a[0]) : 0, dy = a ? Math.abs(m[1] - a[1]) : 0, fija: 0 | 1 | null = dy < dx * 0.035 ? 1 : dx < dy * 0.035 ? 0 : null;
  min = 14 / k;
  if (a && fija !== null) {
    const v = a[fija], libre = fija ? 0 : 1;
    for (const e of van) if (!e.f) { const q = contorno(e); for (let i = 1; i < q.length; i++) { const b = q[i - 1], c = q[i]; if (b[fija] === c[fija] || (b[fija] - v) * (c[fija] - v) > 0) continue; const x = b[libre] + ((v - b[fija]) / (c[fija] - b[fija])) * (c[libre] - b[libre]), d = Math.abs(x - m[libre]); if (d < min) { min = d; mejor = fija ? [x, v] : [v, x]; } } }
    return mejor ?? (fija ? [m[0], v] : [v, m[1]]);
  }
  min = 12 / k;
  for (const e of van) if (!e.f) { const x = enLinea(contorno(e), m); if (x.d < min) { min = x.d; mejor = x.p; } }
  return mejor;
}

// ---------- Que sigan a la pieza ----------
const PEGADA = 1.2;
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** Un punto de la línea vieja, en el mismo sitio de la nueva. Si iba por dentro o por fuera, guarda su distancia al borde. */
function llevar(viejo: Trazo, nuevo: Trazo, m: P): P {
  if (viejo.f === "piquete") return medio(nuevo);
  const q = contorno(viejo), r = contorno(nuevo), x = enLinea(q, m), a = q[x.i], b = q[x.i + 1] ?? a, fin = <T,>(v: T[]) => v[v.length - 1];
  // Del borde hacia m, a lo largo y de través; al otro lado se arma igual, volteado si la pieza se reflejó
  const u0: P = [b[0] - a[0], b[1] - a[1]], l0 = Math.hypot(...u0) || 1, dx = m[0] - x.p[0], dy = m[1] - x.p[1], largo = (dx * u0[0] + dy * u0[1]) / l0, lado = ((dy * u0[0] - dx * u0[1]) / l0) * (cerrado(viejo) && sentido(viejo) !== sentido(nuevo) ? -1 : 1);
  const alLado = (c: P, d: P, t: number): P => { const p = lerp(c, d, t), u: P = [d[0] - c[0], d[1] - c[1]], l = Math.hypot(...u) || 1; return x.d < PEGADA ? p : [p[0] + (largo * u[0] - lado * u[1]) / l, p[1] + (largo * u[1] + lado * u[0]) / l]; };
  // Si casi ningún paso cambió de largo, o casi ningún punto de sitio, son los mismos puntos en el mismo orden
  if (q.length === r.length) {
    const iguales = q.slice(1).filter((z, i) => { const v = d2(z, q[i]); return Math.abs(v - d2(r[i + 1], r[i])) < Math.max(0.3, v * 0.35); }).length, quietos = q.filter((z, i) => d2(z, r[i]) < 0.15).length;
    if (iguales >= (q.length - 1) * 0.6 || quietos >= q.length * 0.4) return alLado(r[x.i], r[x.i + 1] ?? r[x.i], x.t);
  }
  if (x.d < PEGADA && enLinea(r, m).d < 0.6) return m;
  // La pieza se armó con otros puntos: se busca el lado que tiene las mismas esquinas, y en él la misma proporción
  const L = partes(viejo), van = partes(nuevo);
  if (!L.length || !van.length) return m;
  const l = L.reduce((j, v) => (enLinea(v.p, x.p).d < enLinea(j.p, x.p).d ? v : j)), derecho = (v: Lado) => d2(l.p[0], v.p[0]) + d2(fin(l.p), fin(v.p)), volteado = (v: Lado) => d2(l.p[0], fin(v.p)) + d2(fin(l.p), v.p[0]), n = van.reduce((j, v) => (Math.min(derecho(v), volteado(v)) < Math.min(derecho(j), volteado(j)) ? v : j));
  // Ese lado ya no existe (era el del doblez): la medida se queda donde estaba
  if (Math.min(derecho(n), volteado(n)) > l.l * 0.5) return m;
  const p = derecho(n) > volteado(n) ? [...n.p].reverse() : n.p, y = enLinea(l.p, x.p);
  let falta = ((largoDe(l.p.slice(0, y.i + 1)) + d2(l.p[y.i], y.p)) / l.l) * n.l, i = 1;
  while (i < p.length - 1 && falta > d2(p[i], p[i - 1])) falta -= d2(p[i], p[i++ - 1]);
  return alLado(p[i - 1], p[i], Math.min(1, falta / (d2(p[i], p[i - 1]) || 1)));
}

/**
 * Las medidas puestas, al día con lo que cambió entre antes y ahora. Cada punta sigue a lo que tocaba: una esquina, un borde, un piquete, o la pieza
 * que la tenía adentro. La que ella mueve con la mano se queda donde la dejó, y la que se queda sin nada que medir se va.
 */
export function seguir(antes: Trazo[], ahora: Trazo[]): Trazo[] {
  if (antes === ahora || !ahora.some(esMedida)) return ahora;
  const viejas = new Map(antes.map((e) => [e.id, e])), nuevas = new Map(ahora.map((e) => [e.id, e])), hay = antes.filter(medible), cambio = new Set(hay.filter((e) => nuevas.get(e.id) !== e).map((e) => e.id));
  if (!cambio.size) return ahora;
  const punta = (m: P): P | null => {
    const toca = hay.map((e) => ({ e, d: e.f === "piquete" ? d2(medio(e), m) : e.f ? Infinity : enLinea(contorno(e), m).d })).filter((x) => x.d <= PEGADA).sort((a, b) => a.d - b.d).map((x) => x.e);
    if (!toca.length) { const e = hay.filter((x) => cerrado(x) && dentro(puntos(x), m)).sort((a, b) => areaDe(a) - areaDe(b))[0]; if (e) toca.push(e); }
    if (!toca.some((e) => cambio.has(e.id))) return m;
    const vivos = toca.filter((e) => nuevas.has(e.id)), movidos = vivos.filter((e) => cambio.has(e.id));
    if (!vivos.length) return null;
    // Entre varias que pasan por ahí manda la que tiene ahí una punta o una esquina; si ninguna, con una quieta basta para que la medida no se mueva
    const e = movidos.find((x) => firmes(x, 0.001).some((p) => d2(p, m) <= PEGADA)) ?? (movidos.length === vivos.length ? movidos[0] : undefined);
    return e ? llevar(e, nuevas.get(e.id)!, m) : m;
  };
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return ahora.flatMap((e) => {
    const o = esMedida(e) ? viejas.get(e.id) : undefined;
    if (!o) return [e];
    let p: number[];
    if (o.p.length === 2) {
      const de = ladoEn(hay, [o.p[0], o.p[1]], 3)?.e, a = de && nuevas.get(de.id), x = a && ladoEn([a], llevar(de, a, [o.p[0], o.p[1]]), Infinity);
      if (!x) return [];
      p = x.l.c.map(r2);
    } else {
      const q = puntos(o).map(punta);
      if (!q[0] && !q[1]) return [];
      p = q.flatMap((v, i) => (v ?? [o.p[i * 2], o.p[i * 2 + 1]]).map(r2));
      // Si nada de lo que tocaba cambió, es ella quien la está moviendo
      if (p.every((v, i) => Math.abs(v - o.p[i]) < 0.011)) return [e];
    }
    return [p.every((v, i) => v === e.p[i]) ? e : { ...e, p }];
  });
}

// ---------- En el papel ----------
const f = (n: number) => n.toFixed(2);
/** Las medidas puestas como SVG a escala: la línea fina con sus topes y el número, de alto z. */
export function puestasSvg(van: Puesta[], z: number): string {
  return van.length ? `<g>${van.map((p) => {
    const { l } = p, t = letrero(l, (p.recta ? 0.8 : 1.6) + z * 0.72), r = (t.giro * Math.PI) / 180, base = z * 0.35, [a, b] = [l.p[0], l.p[l.p.length - 1]], n = l.n, g = Math.max(0.2, z / 18), k = z * 0.45;
    const tope = (m: P) => `M${f(m[0] - n[0] * k)} ${f(m[1] - n[1] * k)}L${f(m[0] + n[0] * k)} ${f(m[1] + n[1] * k)}`, x = t.x - Math.sin(r) * base, y = t.y + Math.cos(r) * base;
    return `${p.recta ? `<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}${tope(a)}${tope(b)}" style="fill:none;stroke:${ROJO_MEDIDA};stroke-width:${g.toFixed(2)}"/>` : ""}<text x="${f(x)}" y="${f(y)}" style="fill:${ROJO_MEDIDA};stroke:none;font-family:Helvetica,Arial,sans-serif;font-size:${z.toFixed(1)}px;font-weight:bold;text-anchor:middle"${t.giro ? ` transform="rotate(${t.giro.toFixed(1)} ${f(x)} ${f(y)})"` : ""}>${enCm(l.l)} cm</text>`;
  }).join("")}</g>` : "";
}
