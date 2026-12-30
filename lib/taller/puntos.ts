// Los puntos de una línea o de una pieza: agregar, mover, curvar y quitar, y llevar cada tramo a su medida exacta. Todo en milímetros.
// Ella ve pocos puntos. En p van además los que dibujan cada curva: así medir, imprimir y cortar siguen trabajando con una sola lista.
import type { Trazo } from "./datos";
import { puntos, quiebreEn, sinPuntos, type P } from "./trazos";

/** Un punto que se puede agarrar. Si es curvo, la línea pasa por él sin quebrarse; si no, ahí termina un tramo y empieza otro. */
export type Nodo = { p: P; curvo: boolean };
/** La línea como la ve ella: sus puntos y, entre cada uno y el siguiente, lo que dibuja la curva. */
export type Hebra = { cerrada: boolean; nodos: Nodo[]; entre: P[][] };
/** Hacia dónde crece un tramo al darle su medida: por las dos puntas, por la primera, por la última, o con las puntas quietas y la curva más honda. */
export type Crece = "dos" | "ini" | "fin" | "curva";

const d2 = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]), r1 = (n: number) => Math.round(n * 10) / 10;
const nodo = (p: P, curvo = false): Nodo => ({ p, curvo });
export const largoDe = (q: P[]) => q.reduce((s, a, i) => (i ? s + d2(a, q[i - 1]) : 0), 0);
/** Dónde cae m sobre una línea: en qué segmento, a qué altura de él y a qué distancia. */
export function enLinea(q: P[], m: P): { i: number; t: number; p: P; d: number } {
  let mejor = { i: 0, t: 0, p: q[0], d: d2(q[0], m) };
  for (let i = 0; i + 1 < q.length; i++) {
    const a = q[i], b = q[i + 1], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((m[0] - a[0]) * x + (m[1] - a[1]) * y) / (x * x + y * y || 1))), p: P = [a[0] + x * t, a[1] + y * t], d = d2(p, m);
    if (d < mejor.d) mejor = { i, t, p, d };
  }
  return mejor;
}

// ---------- La curva que pasa por unos puntos ----------
const angulo = (a: P, b: P, c: P) => { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - b[0], y2 = c[1] - b[1]; return Math.abs(Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2)); };
/** Los puntos que dibujan un arco de f, de s = 0 a 1, sin sus puntas: pocos si va casi recto, más mientras más cierra. Se aparta del arco menos de una décima. */
function arco(f: (s: number) => P): P[] {
  const q = Array.from({ length: 13 }, (_, i) => f(i / 12)), l = largoDe(q), giro = q.reduce((s, b, i) => (i && i < 12 ? s + angulo(q[i - 1], b, q[i + 1]) : s), 0) * (12 / 11);
  const n = giro < 0.004 ? 1 : Math.min(60, Math.ceil(1.25 * Math.max(giro / 0.13, Math.sqrt((l * giro) / 0.96))));
  return Array.from({ length: n - 1 }, (_, i) => f((i + 1) / n));
}
const peso = (a: P, b: P) => Math.sqrt(d2(a, b)) || 1e-3;
/** A qué altura de la curva queda el punto del medio, según lo lejos que esté de cada punta. */
const altura = (a: P, m: P, b: P) => peso(a, m) / (peso(a, m) + peso(m, b));
const cuadratica = (a: P, c: P, b: P) => (t: number): P => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; };
/** Una sola curva de a hasta b que pasa por m, a la altura t. Con t = 0,5 es la misma de la herramienta Curva. */
function curvaPor(a: P, m: P, b: P, t: number): P[][] {
  const u = 1 - t, k = 2 * u * t, f = cuadratica(a, [(m[0] - u * u * a[0] - t * t * b[0]) / k, (m[1] - u * u * a[1] - t * t * b[1]) / k], b);
  return [arco((s) => f(s * t)), arco((s) => f(t + s * u))];
}
/** La curva suave que pasa por todos los puntos, tramo a tramo. t es para cuando hay uno solo en medio. */
function trazar(q: P[], t?: number): P[][] {
  const n = q.length - 1;
  if (n < 2) return [[]];
  if (n === 2) return curvaPor(q[0], q[1], q[2], t ?? altura(q[0], q[1], q[2]));
  // Trazador cúbico: la curvatura no salta en ningún punto, y en las puntas sigue como venía
  const h = q.slice(1).map((b, i) => peso(q[i], b)), M = [0, 1].map((e) => {
    const a: number[] = [], b: number[] = [], c: number[] = [], d: number[] = [];
    for (let i = 1; i < n; i++) { a.push(i > 1 ? h[i - 1] : 0); b.push(2 * (h[i - 1] + h[i]) + (i === 1 ? h[0] : 0) + (i === n - 1 ? h[n - 1] : 0)); c.push(i < n - 1 ? h[i] : 0); d.push(6 * ((q[i + 1][e] - q[i][e]) / h[i] - (q[i][e] - q[i - 1][e]) / h[i - 1])); }
    for (let i = 1; i < d.length; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
    const x = Array<number>(d.length);
    for (let i = d.length - 1; i >= 0; i--) x[i] = (d[i] - (i < d.length - 1 ? c[i] * x[i + 1] : 0)) / b[i];
    return [x[0], ...x, x[x.length - 1]];
  });
  return h.map((w, i) => arco((s) => [0, 1].map((e) => { const u = 1 - s; return u * q[i][e] + s * q[i + 1][e] + (((u ** 3 - u) * M[e][i] + (s ** 3 - s) * M[e][i + 1]) * w * w) / 6; }) as P));
}
/** Un contorno todo curvo, sin una esquina de donde empezar: se da la vuelta varias veces y se toma la del medio. */
function trazarVuelta(q: P[]): P[][] {
  const n = q.length, v = Math.ceil(6 / n), larga = Array.from({ length: n * (2 * v + 1) + 1 }, (_, i) => q[i % n]);
  return trazar(larga).slice(n * v, n * (v + 1));
}

// ---------- Leer y escribir ----------
/** El recorrido entre dos quiebres: los puntos por los que pasa, con los dos quiebres. vuelta: no tiene ninguno. */
type Corrida = { ix: number[]; vuelta?: boolean };
function corridas(h: Hebra): Corrida[] {
  const n = h.nodos.length, q = h.nodos.flatMap((x, i) => (x.curvo ? [] : [i]));
  if (!h.cerrada) return q.slice(1).map((b, i) => ({ ix: Array.from({ length: b - q[i] + 1 }, (_, k) => q[i] + k) }));
  if (!q.length) return [{ ix: h.nodos.map((_, i) => i), vuelta: true }];
  return q.map((a, i) => ({ ix: Array.from({ length: ((q[(i + 1) % q.length] - a + n) % n || n) + 1 }, (_, k) => (a + k) % n) }));
}
const tramosDe = (h: Hebra, c: Corrida) => (c.vuelta ? c.ix : c.ix.slice(0, -1));
const linea = (h: Hebra, c: Corrida): P[] => [...tramosDe(h, c).flatMap((i) => [h.nodos[i].p, ...h.entre[i]]), h.nodos[c.vuelta ? 0 : c.ix[c.ix.length - 1]].p];
/** Vuelve a trazar la curva que sale del punto tras, de quiebre a quiebre; las demás no se tocan. */
function hilvanar(h: Hebra, tras: number, t?: number): Hebra {
  const entre = [...h.entre];
  for (const c of corridas(h)) {
    if (!tramosDe(h, c).includes(tras)) continue;
    const q = c.ix.map((i) => h.nodos[i].p), van = c.vuelta ? trazarVuelta(q) : trazar(q, t);
    tramosDe(h, c).forEach((i, k) => { entre[i] = van[k]; });
  }
  return { ...h, entre };
}

/** Cuánto se apartan los puntos de q de la curva r (y cuál más), y cuánto la curva de las rectas que unen esos puntos. */
function lejania(q: P[], r: P[]): { d: number; i: number; panza: number } {
  let d = 0, i = 0, panza = 0;
  q.forEach((m, k) => { const x = enLinea(r, m).d; if (x > d) { d = x; i = k; } });
  for (const m of r) panza = Math.max(panza, enLinea(q, m).d);
  return { d, i, panza };
}
/** Una curva pasa casi por los puntos que había. Entre punto y punto puede abombarse un poco: ahí lo dibujado era una recta corta. */
const calza = (x: { d: number; panza: number }, tol: number) => x.d < tol && x.panza < tol + 0.5;
/**
 * Los pocos puntos con que se rehace un tramo que ya venía dibujado: una curva de «Curvar lado», el borde de una foto, un trazo a lápiz.
 * Si no era una curva sino puntos puestos uno por uno, quedan todos y cada uno quiebra.
 */
function ajustar(r: P[], tol: number): { nodos: Nodo[]; entre: P[][] } {
  const k = r.length - 1, a = r[0], b = r[k], l = d2(a, b);
  if (k < 2) return { nodos: [], entre: [[]] };
  if (l > 1) {
    // La cima: donde la curva se aparta más de la recta. Si cae entre dos puntos, se afina con los de al lado
    const alto = r.map((m) => ((b[0] - a[0]) * (m[1] - a[1]) - (b[1] - a[1]) * (m[0] - a[0])) / l), i = alto.reduce((j, v, x) => (x && x < k && Math.abs(v) > Math.abs(alto[j]) ? x : j), 1);
    const D = alto[i - 1] - 2 * alto[i] + alto[i + 1], s = Math.max(-0.5, Math.min(0.5, D ? (alto[i - 1] - alto[i + 1]) / (2 * D) : 0)), justo = Math.abs(s) < 0.03;
    const m = justo ? r[i] : ([0, 1].map((e) => r[i][e] + (s * (r[i + 1][e] - r[i - 1][e])) / 2 + (s * s * (r[i + 1][e] - 2 * r[i][e] + r[i - 1][e])) / 2) as P), c = curvaPor(a, m, b, 0.5);
    if (calza(lejania(r, [a, ...c[0], m, ...c[1], b]), tol)) { const corte = s < 0 && !justo ? i : i + 1; return { nodos: [nodo(m, true)], entre: [r.slice(1, justo ? i : corte), r.slice(corte, k)] }; }
  }
  const van = [0, k];
  while (van.length - 2 <= Math.min(40, (k - 1) * 0.6)) {
    const q = van.map((i) => r[i]), t = trazar(q), x = lejania(r, q.flatMap((m, j) => [m, ...(t[j] ?? [])])), { i } = x;
    if (calza(x, tol)) return { nodos: van.slice(1, -1).map((j) => nodo(r[j], true)), entre: van.slice(1).map((j, x) => r.slice(van[x] + 1, j)) };
    if (van.includes(i)) break;
    van.push(i); van.sort((x, y) => x - y);
  }
  return { nodos: r.slice(1, -1).map((m) => nodo(m)), entre: r.slice(1).map(() => []) };
}

export const editable = (e: Trazo) => !e.f && !e.fijo && (e.t === "linea" || e.t === "curva" || e.t === "trazo" || e.t === "pieza") && e.p.length >= (e.t === "pieza" ? 6 : 4);
const leidas = new WeakMap<Trazo, Hebra>();
/** Los puntos de una línea o de una pieza. Los que ella ya marcó mandan; si no hay, salen de su forma. */
export function leer(e: Trazo): Hebra | null {
  if (!editable(e)) return null;
  let h = leidas.get(e);
  if (!h) leidas.set(e, (h = descoser(e)));
  return h;
}
function descoser(e: Trazo): Hebra {
  const q = puntos(e), N = q.length, cerrada = e.t === "pieza", tol = e.t === "trazo" ? 0.7 : 0.5;
  if (e.t === "curva") return { cerrada, nodos: [nodo(q[0]), nodo(q[16], true), nodo(q[32])], entre: [q.slice(1, 16), q.slice(17, 32)] };
  if (e.t === "linea" && !e.n) return { cerrada, nodos: q.map((p) => nodo(p)), entre: q.slice(1).map(() => []) };
  const curvos = new Set(e.v ?? []), quiebres = e.n ?? q.map((_, i) => i).filter((i) => (cerrada ? quiebreEn(q, i) > 28 : !i || i === N - 1 || quiebreEn(q, i) > 40));
  const nodos: Nodo[] = [], entre: P[][] = [];
  if (!quiebres.length) {
    // Un contorno redondo: con los que ella puso o, si no hay, los que basten para rehacerlo
    let ix = [...curvos].sort((x, y) => x - y);
    for (let k = 4; ix.length < 3; k += 2) {
      const van = Array.from({ length: k }, (_, i) => Math.round((i * N) / k)), v = trazarVuelta(van.map((i) => q[i]));
      if (k >= N / 2 || k >= 24 || calza(lejania([...q, q[0]], [...van.flatMap((i, j) => [q[i], ...v[j]]), q[0]]), tol)) ix = van;
    }
    return { cerrada, nodos: ix.map((i) => nodo(q[i], true)), entre: ix.map((i, j) => { const fin = ix[(j + 1) % ix.length], n = (fin - i + N) % N || N; return Array.from({ length: n - 1 }, (_, k) => q[(i + 1 + k) % N]); }) };
  }
  quiebres.forEach((ini, j) => {
    if (!cerrada && j === quiebres.length - 1) return void nodos.push(nodo(q[ini]));
    const n = (quiebres[(j + 1) % quiebres.length] - ini + N) % N || N, ix = Array.from({ length: n + 1 }, (_, k) => (ini + k) % N), suyos = ix.map((i, k) => (k && k < n && curvos.has(i) ? k : -1)).filter((k) => k > 0);
    nodos.push(nodo(q[ini]));
    if (suyos.length) { const v = [0, ...suyos, n]; suyos.forEach((k) => nodos.push(nodo(q[ix[k]], true))); v.slice(1).forEach((k, x) => entre.push(ix.slice(v[x] + 1, k).map((i) => q[i]))); }
    else { const a = ajustar(ix.map((i) => q[i]), tol); nodos.push(...a.nodos); entre.push(...a.entre); }
  });
  return { cerrada, nodos, entre };
}
/** De vuelta al dibujo. Lo que no era de puntos (una curva, un trazo a lápiz) queda como línea. */
export function escribir(e: Trazo, h: Hebra): Trazo {
  const p: P[] = [], n: number[] = [], v: number[] = [];
  h.nodos.forEach((x, i) => { (x.curvo ? v : n).push(p.length); p.push(x.p, ...(h.entre[i] ?? [])); });
  const q: Trazo = { ...sinPuntos(e), t: h.cerrada ? "pieza" : "linea", p: p.flat().map(r1) };
  return h.cerrada || v.length || n.length < p.length ? { ...q, n, v } : q;
}

// ---------- Lo que ella hace con los puntos ----------
/** El punto que queda a menos de radio. */
export function nodoBajo(h: Hebra, m: P, radio: number): number {
  let mejor = -1, min = radio;
  h.nodos.forEach((x, i) => { const d = d2(x.p, m); if (d < min) { min = d; mejor = i; } });
  return mejor;
}
const sigue = (h: Hebra, i: number) => h.nodos[(i + 1) % h.nodos.length].p;
/** Dónde cae m sobre la línea: después de qué punto, en qué sitio y a qué distancia. */
export function sobre(h: Hebra, m: P): { tras: number; i: number; p: P; d: number } {
  let mejor = { tras: 0, i: 0, p: h.nodos[0].p, d: Infinity };
  h.entre.forEach((q, tras) => { const x = enLinea([h.nodos[tras].p, ...q, sigue(h, tras)], m); if (x.d < mejor.d) mejor = { tras, i: x.i, p: x.p, d: x.d }; });
  return mejor;
}
const corridaDe = (h: Hebra, tras: number) => corridas(h).find((c) => tramosDe(h, c).includes(tras))!;
const curva = (h: Hebra, c: Corrida) => c.ix.some((i) => h.nodos[i].curvo) || tramosDe(h, c).some((i) => h.entre[i].length > 0);

/** Todo tramo curvo tiene de dónde agarrarlo: si al partir uno quedó una mitad sin punto propio, se le marca el de su centro. j sigue siendo el mismo punto. */
function conAgarre(h: Hebra, j: number): { h: Hebra; j: number } {
  const c = corridas(h).find((x) => !x.vuelta && x.ix.length === 2 && h.entre[x.ix[0]].length > 0);
  if (!c) return { h, j };
  const i = c.ix[0], q = h.entre[i], k = q.length >> 1;
  return conAgarre({ ...h, nodos: [...h.nodos.slice(0, i + 1), nodo(q[k], true), ...h.nodos.slice(i + 1)], entre: [...h.entre.slice(0, i), q.slice(0, k), q.slice(k + 1), ...h.entre.slice(i + 1)] }, i < j ? j + 1 : j);
}
/** Un punto nuevo sobre la línea, sin cambiarle la forma: en un tramo recto quiebra, en uno curvo sigue la curva. */
export function agregar(h: Hebra, m: P, comoCurva?: boolean): { h: Hebra; j: number } | null {
  const { tras, i, p } = sobre(h, m), q = h.entre[tras];
  if (d2(p, h.nodos[tras].p) < 1 || d2(p, sigue(h, tras)) < 1) return null;
  const lejos = (v: P[]) => v.filter((x) => d2(x, p) > 0.3), curvo = comoCurva ?? curva(h, corridaDe(h, tras));
  return conAgarre({ ...h, nodos: [...h.nodos.slice(0, tras + 1), nodo(p, curvo), ...h.nodos.slice(tras + 1)], entre: [...h.entre.slice(0, tras), lejos(q.slice(0, i)), lejos(q.slice(i)), ...h.entre.slice(tras + 1)] }, tras + 1);
}
/** A qué altura pasaba la curva por su único punto: al moverlo, la forma sigue desde como estaba. */
function alturaDe(h: Hebra, c: Corrida, m: P): number | undefined {
  if (c.vuelta || c.ix.length !== 3) return undefined;
  const [a, x, b] = c.ix.map((i) => h.nodos[i].p), q = linea(h, c), natural = altura(a, x, b);
  let t = natural, min = Infinity;
  if (q.length > 3) for (let k = 12; k <= 88; k += 2) { const v = curvaPor(a, x, b, k / 100), d = [0.2, 0.5, 0.8].reduce((s, f) => s + enLinea(q, v[0][Math.floor(f * v[0].length)] ?? x).d + enLinea(q, v[1][Math.floor(f * v[1].length)] ?? x).d, 0); if (d < min) { min = d; t = k / 100; } }
  return Math.max(0.12, Math.min(0.88, t + altura(a, m, b) - natural));
}
/** Un punto llevado a m. Los demás se quedan donde están y las curvas de sus lados lo siguen. */
export function mover(h: Hebra, j: number, m: P): Hebra {
  const cerca = corridas(h).filter((c) => c.ix.includes(j)), solo = h.nodos[j].curvo ? alturaDe(h, cerca[0], m) : undefined, nuevos = { ...h, nodos: h.nodos.map((x, i) => (i === j ? { ...x, p: m } : x)) };
  if (solo !== undefined || h.nodos[j].curvo) return hilvanar(nuevos, j, solo);
  // En una esquina, cada curva de al lado se rehace por aparte, con la altura que traía
  const entre = [...h.entre];
  for (const c of cerca) {
    const q = c.ix.map((i) => nuevos.nodos[i].p), t = c.ix.length === 3 ? alturaDe(h, c, h.nodos[c.ix[1]].p)! + altura(q[0], q[1], q[2]) - altura(h.nodos[c.ix[0]].p, q[1], h.nodos[c.ix[2]].p) : undefined;
    trazar(q, t && Math.max(0.12, Math.min(0.88, t))).forEach((v, k) => { entre[c.ix[k]] = v; });
  }
  return { ...nuevos, entre };
}
/** Para curvar arrastrando la línea: el punto que se va con el dedo. Si cerca ya hay uno de la misma curva, es ese; si no, nace ahí. */
export function agarrar(h: Hebra, m: P): { h: Hebra; j: number } | null {
  const { tras, p } = sobre(h, m), c = corridaDe(h, tras), l = largoDe(linea(h, c));
  const suyo = c.ix.filter((i) => h.nodos[i].curvo).map((i) => ({ i, d: d2(h.nodos[i].p, p) })).sort((a, b) => a.d - b.d)[0];
  return suyo && suyo.d < l * (c.ix.length === 3 ? 0.3 : 0.14) ? { h, j: suyo.i } : agregar(h, m, true);
}
/** ¿Se puede quitar ese punto sin que la línea desaparezca? */
export const sePuedeQuitar = (h: Hebra) => h.nodos.length > (h.cerrada ? 3 : 2);
/** Sin ese punto: la línea va del anterior al siguiente, recta o por las curvas que ya tenía a los lados. */
export function quitar(h: Hebra, j: number): Hebra {
  const n = h.nodos.length, nodos = h.nodos.filter((_, i) => i !== j);
  if (!h.cerrada && (!j || j === n - 1)) { const fin = j ? nodos.length - 1 : 0; return conAgarre({ ...h, nodos: nodos.map((x, i) => (i === fin ? { ...x, curvo: false } : x)), entre: j ? h.entre.slice(0, -1) : h.entre.slice(1) }, 0).h; }
  const entre = h.entre.filter((_, i) => i !== j), antes = (j - 1 + n) % n, en = antes > j ? antes - 1 : antes;
  entre[en] = [];
  return hilvanar({ ...h, nodos, entre }, en);
}
/** El mismo punto, como esquina o como parte de la curva. */
export function volver(h: Hebra, j: number, curvo: boolean): { h: Hebra; j: number } {
  if (!h.cerrada && (!j || j === h.nodos.length - 1)) return { h, j };
  const v = { ...h, nodos: h.nodos.map((x, i) => (i === j ? { ...x, curvo } : x)) };
  return curvo ? { h: hilvanar(v, j), j } : conAgarre(v, j);
}

// ---------- Los tramos y su medida exacta ----------
/** Los tramos de quiebre a quiebre, como se dibujan. cerrado: da toda la vuelta. */
export const tramos = (h: Hebra): { p: P[]; cerrado: boolean; curvo: boolean }[] => corridas(h).map((c) => ({ p: linea(h, c), cerrado: Boolean(c.vuelta) || (h.cerrada && corridas(h).length === 1), curvo: curva(h, c) }));
/** Un tramo curvo, otra vez recto. */
export function enderezar(h: Hebra, r: number): Hebra {
  const c = corridas(h)[r];
  if (!c || c.vuelta) return h;
  const fuera = new Set(c.ix.slice(1, -1)), tapa = tramosDe(h, c);
  return { ...h, nodos: h.nodos.filter((_, i) => !fuera.has(i)), entre: h.entre.map((q, i) => (tapa.includes(i) ? [] : q)).filter((_, i) => !fuera.has(i)) };
}

const recto = (q: P[]) => q.length === 2;
const rumbo = (q: P[]): P => { const a = q[0], b = q[q.length - 1], d = d2(a, b) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
/** Lleva una línea de una punta a otro sitio sin mover la otra: gira y se estira entera, con su curva. */
const estirar = (q: P[], fija: P, vieja: P, nueva: P): P[] => { const x = vieja[0] - fija[0], y = vieja[1] - fija[1], X = nueva[0] - fija[0], Y = nueva[1] - fija[1], d = x * x + y * y || 1, a = (X * x + Y * y) / d, b = (Y * x - X * y) / d; return q.map(([u, v]) => [fija[0] + a * (u - fija[0]) - b * (v - fija[1]), fija[1] + b * (u - fija[0]) + a * (v - fija[1])]); };
/**
 * El tramo i llevado a su medida. Crece por una punta o por las dos y conserva su curva. El tramo de al lado se acomoda sin perder la suya;
 * con aparte, lo que sigue se corre entero y ninguna otra medida cambia (solo en una línea abierta). Un rectángulo crece parejo.
 */
export function crecer(L: P[][], i: number, largo: number, crece: Crece, cerrada: boolean, aparte = false): P[][] {
  const n = L.length, l = L[i], f = largo / (largoDe(l) || 1), A = l[0], B = l[l.length - 1], ancla: P = crece === "fin" ? A : crece === "ini" ? B : [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  const nuevos = [...L];
  nuevos[i] = l.map((q): P => [ancla[0] + (q[0] - ancla[0]) * f, ancla[1] + (q[1] - ancla[1]) * f]);
  const A2 = nuevos[i][0], B2 = nuevos[i][nuevos[i].length - 1], da: P = [A2[0] - A[0], A2[1] - A[1]], db: P = [B2[0] - B[0], B2[1] - B[1]];
  if (!cerrada) {
    const corre = (q: P[], d: P): P[] => q.map(([x, y]) => [x + d[0], y + d[1]]);
    if (aparte) return nuevos.map((q, j) => (j < i ? corre(q, da) : j > i ? corre(q, db) : q));
    if (i) nuevos[i - 1] = estirar(L[i - 1], L[i - 1][0], A, A2);
    if (i < n - 1) nuevos[i + 1] = estirar(L[i + 1], L[i + 1][L[i + 1].length - 1], B, B2);
    return nuevos;
  }
  if (n === 4 && L.every(recto) && L.every((x, j) => { const a = rumbo(x), b = rumbo(L[(j + 1) % 4]); return Math.abs(a[0] * b[0] + a[1] * b[1]) < 0.01; })) {
    const o = L[(i + 2) % 4], c: P = [o[0][0] + db[0], o[0][1] + db[1]], d: P = [o[1][0] + da[0], o[1][1] + da[1]];
    nuevos[(i + 1) % 4] = [B2, c]; nuevos[(i + 2) % 4] = [c, d]; nuevos[(i + 3) % 4] = [d, A2];
    return nuevos;
  }
  const ant = (i - 1 + n) % n, sig = (i + 1) % n;
  if (n > 2) { nuevos[ant] = estirar(nuevos[ant], nuevos[ant][0], A, A2); nuevos[sig] = estirar(nuevos[sig], nuevos[sig][nuevos[sig].length - 1], B, B2); }
  else if (n === 2) nuevos[ant] = estirar(nuevos[ant], A, B, B2).map((q, j, t) => (j === 0 ? B2 : j === t.length - 1 ? A2 : q));
  return nuevos;
}
export function tramoAMedida(h: Hebra, r: number, largo: number, crece: Crece, aparte = false): Hebra {
  const cs = corridas(h), c = cs[r];
  if (!c || largo < 1) return h;
  const todo = cs.map((x) => linea(h, x));
  // Un solo tramo que da la vuelta: crece todo desde su centro
  if (h.cerrada && cs.length === 1) { const q = todo[0], f = largo / largoDe(q), x = q.map((m) => m[0]), y = q.map((m) => m[1]), C: P = [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2], va = (m: P): P => [C[0] + (m[0] - C[0]) * f, C[1] + (m[1] - C[1]) * f]; return { ...h, nodos: h.nodos.map((n) => ({ ...n, p: va(n.p) })), entre: h.entre.map((v) => v.map(va)) }; }
  const nuevos = crecer(todo, r, largo, crece, h.cerrada, aparte), nodos = [...h.nodos], entre = [...h.entre];
  // Cada tramo trae los mismos puntos y en el mismo orden: se reparten otra vez entre los de ella y los de la curva
  cs.forEach((x, j) => { let k = 0; x.ix.slice(0, -1).forEach((i) => { nodos[i] = { ...nodos[i], p: nuevos[j][k++] }; entre[i] = h.entre[i].map(() => nuevos[j][k++]); }); if (!h.cerrada && j === cs.length - 1) { const u = x.ix[x.ix.length - 1]; nodos[u] = { ...nodos[u], p: nuevos[j][k] }; } });
  return { ...h, nodos, entre };
}

/** El tramo curvo r llevado a su medida sin mover sus puntas: la curva se ahonda o se tiende lo que haga falta. null: ni recta sería tan corta. */
function porLaCurva(h: Hebra, r: number, largo: number): Hebra | null {
  const c = corridas(h)[r];
  if (!c || c.vuelta || c.ix.length < 3) return null;
  const A = h.nodos[c.ix[0]].p, B = h.nodos[c.ix[c.ix.length - 1]].p, total = largoDe(linea(h, c));
  if (largo < d2(A, B) + 0.05) return null;
  // Cada punto tiene su sitio en la recta, a la misma parte del camino. De ahí se aleja más o menos: así hasta la curva más cerrada se puede tender
  let van = 0;
  const base = c.ix.map((i, k): P => { if (k) van += largoDe([h.nodos[c.ix[k - 1]].p, ...h.entre[c.ix[k - 1]], h.nodos[i].p]); const t = van / total; return [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]; });
  const con = (s: number) => {
    const q = c.ix.map((i, k): P => { const p = h.nodos[i].p, b = base[k]; return k && k < base.length - 1 ? [b[0] + (p[0] - b[0]) * s, b[1] + (p[1] - b[1]) * s] : p; }), va = trazar(q, c.ix.length === 3 ? alturaDe(h, c, q[1]) : undefined);
    return { q, va, l: largoDe(q.flatMap((p, i) => [p, ...(va[i] ?? [])])) };
  };
  let a = 0, b = 1;
  while (con(b).l < largo && b < 1e4) b *= 2;
  if (b >= 1e4) return null;
  for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if (con(m).l < largo) a = m; else b = m; }
  const { q, va } = con(b), nodos = [...h.nodos], entre = [...h.entre];
  c.ix.slice(0, -1).forEach((i, k) => { nodos[i] = { ...nodos[i], p: q[k] }; entre[i] = va[k]; });
  return { ...h, nodos, entre };
}
/** Un tramo de lo dibujado, llevado a su medida exacta. Una línea de un solo tramo no necesita volverse de puntos: crece como es. null: así no se puede. */
export function medidaDeTramo(e: Trazo, r: number, largo: number, crece: Crece, aparte = false): Trazo | null {
  const h = leer(e);
  if (!h || largo < 1) return null;
  const cs = corridas(h);
  if (crece === "curva") { const v = porLaCurva(h, r, largo); return v && escribir(e, v); }
  if (h.cerrada || cs.length > 1) return escribir(e, tramoAMedida(h, r, largo, crece, aparte));
  const q = linea(h, cs[0]), f = largo / (largoDe(q) || 1), A = q[0], B = q[q.length - 1], c = crece === "fin" ? A : crece === "ini" ? B : [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  return { ...e, p: e.p.map((v, i) => r1(c[i % 2] + (v - c[i % 2]) * f)) };
}
/** ¿Se aparta de la recta entre sus puntas? Un lado recto con un punto de más en medio no: ese crece como los rectos. */
export function combada(q: P[]): boolean {
  const a = q[0], b = q[q.length - 1], l = d2(a, b);
  return l > 1 && q.some((m) => Math.abs((b[0] - a[0]) * (m[1] - a[1]) - (b[1] - a[1]) * (m[0] - a[0])) / l > 1);
}
/** El tramo que va entre esas dos esquinas, si es uno solo y es curvo (−1, si no). */
export function tramoCurvo(e: Trazo, a: P, b: P): number { const h = leer(e); return h ? tramos(h).findIndex((t) => combada(t.p) && d2(t.p[0], a) < 0.1 && d2(t.p[t.p.length - 1], b) < 0.1) : -1; }
/** Por dónde conviene que crezca un tramo: una curva, por la curva; en una línea, por la punta suelta. La que está pegada a otra línea se queda en su sitio. */
export function crecePara(e: Trazo, r: number, els: Trazo[]): Crece {
  const h = leer(e), cs = h ? corridas(h) : [], c = cs[r];
  // Una curva se ajusta sola, sin correr lo que tiene a los lados
  if (h && c && combada(linea(h, c))) return "curva";
  if (!h || h.cerrada || !c) return "dos";
  const suelta = (i: number) => !els.some((x) => { if (x.id === e.id || x.f || x.t === "foto" || x.t === "nota" || x.t === "sello") return false; const q = puntos(x); return enLinea(x.t === "pieza" || x.t === "elipse" ? [...q, q[0]] : q, h.nodos[i].p).d < 2; });
  const ini = c.ix[0], fin = c.ix[c.ix.length - 1], primero = !r, ultimo = r === cs.length - 1;
  if (primero && ultimo) return suelta(ini) && !suelta(fin) ? "ini" : "fin";
  return (primero && suelta(ini)) || (ultimo && !suelta(fin)) ? "ini" : "fin";
}

// ---------- Unir líneas sueltas ----------
const TOPE = 4;
const abierta = (e: Trazo) => editable(e) && e.t !== "pieza";
const reves = (h: Hebra): Hebra => ({ ...h, nodos: [...h.nodos].reverse(), entre: [...h.entre].reverse().map((q) => [...q].reverse()) });
const punta = (h: Hebra, fin: boolean) => h.nodos[fin ? h.nodos.length - 1 : 0].p;
/** La línea abierta cuya punta casi toca la punta m. */
function vecina(m: P, els: Trazo[], van: Set<string>): { e: Trazo; h: Hebra; d: number } | null {
  let mejor: { e: Trazo; h: Hebra; d: number } | null = null;
  for (const e of els) {
    if (van.has(e.id) || !abierta(e)) continue;
    const q = puntos({ ...e, t: "linea" }), ini = d2(q[0], m), fin = d2(q[q.length - 1], m), d = Math.min(ini, fin);
    if (d <= TOPE && d < (mejor?.d ?? Infinity)) { const h = leer(e)!; mejor = { e, d, h: ini <= fin ? h : reves(h) }; }
  }
  return mejor;
}
export const sePuedeUnir = (e: Trazo, els: Trazo[]) => { const h = abierta(e) ? leer(e) : null; return Boolean(h) && [true, false].some((fin) => vecina(punta(h!, fin), els, new Set([e.id]))); };
/** Junta en una sola todas las líneas que se tocan por las puntas, empezando por e. Si la última llega a la primera, queda una pieza cerrada. */
export function unir(e: Trazo, els: Trazo[]): { union: Trazo; fuera: Set<string> } {
  let h = leer(e)!;
  const van = new Set([e.id]), medio = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (let vez = 0; vez < 2; vez++) {
    // Primero hacia adelante; después se voltea y se sigue por la otra punta
    for (let v = vecina(punta(h, true), els, van); v; v = vecina(punta(h, true), els, van)) {
      const m = medio(punta(h, true), punta(v.h, false)), a = mover(h, h.nodos.length - 1, m), b = mover(v.h, 0, m);
      van.add(v.e.id);
      h = { ...h, nodos: [...a.nodos, ...b.nodos.slice(1)], entre: [...a.entre, ...b.entre] };
    }
    h = reves(h);
  }
  const n = h.nodos.length, a = punta(h, false), b = punta(h, true);
  if (n > 3 && d2(a, b) <= TOPE) { const m = medio(a, b), x = mover(mover(h, 0, m), n - 1, m); h = { cerrada: true, nodos: x.nodos.slice(0, -1), entre: x.entre }; }
  return { union: escribir(e, h), fuera: van };
}
