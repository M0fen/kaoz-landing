// Del borde crudo de una prenda a una pieza que se pueda trabajar: esquinas nítidas, lados limpios y, si ella quiere, los dos lados iguales. En milímetros.
import { simplificar, type P } from "../trazos";
import { areaDe, curvas, repartir, suavizar, type Campo } from "./borde";

const lejos = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const perimetro = (q: P[]) => q.reduce((s, a, i) => s + lejos(a, q[(i + 1) % q.length]), 0);
export const recuadro = (q: P[]): [number, number, number, number] => [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))];
const aRecta = (p: P, a: P, b: P) => Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / (lejos(a, b) || 1);

/** Dónde el borde quiebra de verdad. brazo es cuánto se mira a cada lado del punto; así una arruga no pasa por esquina. */
function esquinasDe(q: P[], paso: number, brazo: number): number[] {
  const n = q.length, k = Math.max(2, Math.round(brazo / paso)), g = q.map((b, i) => {
    // La dirección de cada lado es la de su tramo medio, para no contar la redondez de la punta
    const a0 = q[(i - k + n) % n], a1 = q[(i - Math.round(k * 0.25) + n) % n], c0 = q[(i + Math.round(k * 0.25)) % n], c1 = q[(i + k) % n];
    let d = Math.abs(Math.atan2(a1[1] - a0[1], a1[0] - a0[0]) - Math.atan2(c1[1] - c0[1], c1[0] - c0[0]));
    if (d > Math.PI) d = 2 * Math.PI - d;
    return (d * 180) / Math.PI + 0 * b[0];
  });
  return g.map((v, i) => i).filter((i) => g[i] > 34 && Array.from({ length: 2 * k + 1 }, (_, j) => j - k).every((j) => g[(i + j + n) % n] < g[i] || (g[(i + j + n) % n] === g[i] && j >= 0)));
}

/** Resuelve la curva más tiesa que pasa cerca de los puntos: como una regla flexible apoyada en alfileres. Las puntas no se mueven. */
function regla(y: Float64Array, lam: number): Float64Array {
  const n = y.length, m = n - 2;
  // (I + λ D'D) x = y, con x0 y xn fijos: cinco diagonales
  const d = new Float64Array(m), e = new Float64Array(m), f = new Float64Array(m), b = new Float64Array(m);
  for (let i = 0; i < m; i++) { const orilla = i === 0 || i === m - 1; d[i] = 1 + lam * (m === 1 ? 4 : orilla ? 5 : 6); e[i] = -4 * lam; f[i] = lam; b[i] = y[i + 1]; }
  if (m > 0) { b[0] += lam * 2 * y[0]; b[m - 1] += lam * 2 * y[n - 1]; }
  if (m > 1) { b[1] -= lam * y[0]; b[m - 2] -= lam * y[n - 1]; }
  // Factorización L D L' de la banda
  const D = new Float64Array(m), E = new Float64Array(m), F = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    D[i] = d[i] - (i > 0 ? E[i - 1] ** 2 * D[i - 1] : 0) - (i > 1 ? F[i - 2] ** 2 * D[i - 2] : 0);
    if (i < m - 1) E[i] = (e[i] - (i > 0 ? F[i - 1] * E[i - 1] * D[i - 1] : 0)) / D[i];
    if (i < m - 2) F[i] = f[i] / D[i];
  }
  for (let i = 0; i < m; i++) b[i] -= (i > 0 ? E[i - 1] * b[i - 1] : 0) + (i > 1 ? F[i - 2] * b[i - 2] : 0);
  for (let i = 0; i < m; i++) b[i] /= D[i];
  for (let i = m - 1; i >= 0; i--) b[i] -= (i < m - 1 ? E[i] * b[i + 1] : 0) + (i < m - 2 ? F[i] * b[i + 2] : 0);
  const x = new Float64Array(n); x[0] = y[0]; x[n - 1] = y[n - 1];
  for (let i = 0; i < m; i++) x[i + 1] = b[i];
  return x;
}

/** Un lado limpio: recto si cabe una recta a menos de tol; si no, la curva más tiesa que no se aparte más que eso. */
function ladoLimpio(q: P[], tol: number): P[] {
  const a = q[0], b = q[q.length - 1], n = q.length;
  if (n < 5 || q.every((p) => aRecta(p, a, b) <= tol)) return [a, b];
  const X = Float64Array.from(q, (p) => p[0]), Y = Float64Array.from(q, (p) => p[1]);
  // Una arruga suelta no manda: basta con que casi todo el lado quede dentro de la tolerancia
  const prueba = (l: number) => { const x = regla(X, l), y = regla(Y, l), d = Array.from(x, (v, i) => Math.hypot(v - X[i], y[i] - Y[i])).sort((u, v) => u - v); return { q: Array.from(x, (v, i): P => [v, y[i]]), malo: d[Math.floor(n * 0.95)] > tol || d[n - 1] > tol * 2 }; };
  let lo = 0, hi = 9, mejor = prueba(1).q;
  for (let i = 0; i < 15; i++) { const m = (lo + hi) / 2, r = prueba(10 ** m); if (r.malo) hi = m; else { lo = m; mejor = r.q; } }
  return simplificar(mejor, Math.min(0.5, tol * 0.22));
}

/** Donde se cortarían los dos lados si llegaran derechos: la cámara siempre redondea un poco las puntas. */
function punta(antes: P[], des: P[], p: P, tope: number): P {
  const tramo = (q: P[]) => { const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + lejos(q[i], q[i - 1])); const v = q.filter((_, i) => s[i] > tope * 0.8 && s[i] < tope * 3.4); return v.length > 2 ? [v[0], v[v.length - 1]] : null; };
  const a = tramo([...antes].reverse()), b = tramo(des);
  if (!a || !b) return p;
  const x = (a[1][0] - a[0][0]) * (b[1][1] - b[0][1]) - (a[1][1] - a[0][1]) * (b[1][0] - b[0][0]);
  if (Math.abs(x) < 1e-6) return p;
  const t = ((b[0][0] - a[0][0]) * (b[1][1] - b[0][1]) - (b[0][1] - a[0][1]) * (b[1][0] - b[0][0])) / x, r: P = [a[0][0] + (a[1][0] - a[0][0]) * t, a[0][1] + (a[1][1] - a[0][1]) * t];
  return lejos(r, p) < tope ? r : p;
}

/** Todos los lados limpios, de esquina a esquina. */
function limpiar(q: P[], cortes: number[], tol: number): P[] {
  const n = q.length, trozo = (i: number, j: number) => { const r: P[] = [q[i]]; for (let k = i; k % n !== j || r.length < 2; k++) { r.push(q[(k + 1) % n]); if (r.length > n + 1) break; } return r; };
  if (cortes.length < 2) {
    // Sin esquinas (una boina, un círculo): se limpia por mitades que se montan, para que no quede costura
    const c = cortes[0] ?? 0, m = Math.floor(n / 2), a = ladoLimpio(trozo(c, (c + m) % n), tol), b = ladoLimpio(trozo((c + m) % n, c), tol);
    return cortes.length ? [...a.slice(0, -1), ...b.slice(0, -1)] : simplificar([...suavizar(repartir([...a.slice(0, -1), ...b.slice(0, -1)], 3), 4), a[0]], 0.3).slice(0, -1);
  }
  const lados = cortes.map((c, i) => trozo(c, cortes[(i + 1) % cortes.length])), T = Math.max(3, tol * 2.2), p = lados.map((l, i) => punta(lados[(i - 1 + lados.length) % lados.length], l, l[0], T));
  return lados.flatMap((l, i) => { const m = [...l]; m[0] = p[i]; m[m.length - 1] = p[(i + 1) % p.length]; return ladoLimpio(m, tol).slice(0, -1); });
}

/** Distancia con signo al borde, en una rejilla: por dentro positiva. */
function relieve(q: P[], paso: number, borde: number): { c: Campo; x0: number; y0: number } {
  const [x0, y0, x1, y1] = recuadro(q), X = x0 - borde, Y = y0 - borde, w = Math.ceil((x1 - x0 + 2 * borde) / paso) + 1, h = Math.ceil((y1 - y0 + 2 * borde) / paso) + 1, v = new Float32Array(w * h).fill(1e9), n = q.length, R = Math.ceil(borde / paso);
  // Exacta cerca del borde, que es donde importa
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, u0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - X) / paso) - R), u1 = Math.min(w - 1, Math.ceil((Math.max(a[0], b[0]) - X) / paso) + R), v0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - Y) / paso) - R), v1 = Math.min(h - 1, Math.ceil((Math.max(a[1], b[1]) - Y) / paso) + R);
    for (let j = v0; j <= v1; j++) for (let k = u0; k <= u1; k++) { const px = X + k * paso, py = Y + j * paso, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)), d = (a[0] + dx * t - px) ** 2 + (a[1] + dy * t - py) ** 2; if (d < v[j * w + k]) v[j * w + k] = d; }
  }
  for (let j = 0; j < h; j++) {
    const y = Y + j * paso + 1e-4, c: number[] = [];
    for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; if (a[1] > y !== b[1] > y) c.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }
    c.sort((a, b) => a - b);
    for (let k = 0, m = 0, den = false; k < w; k++) { const x = X + k * paso; while (m < c.length && c[m] <= x) { den = !den; m++; } const o = j * w + k; v[o] = (den ? 1 : -1) * Math.min(borde, Math.sqrt(v[o])); }
  }
  return { c: { w, h, v }, x0: X, y0: Y };
}

export type Eje = { p: P; ang: number; /** Qué tan distintas son las dos mitades, en mm. */ dif: number };
/** El eje de la prenda: la recta que, si la doblas por ahí, deja los dos lados lo más encima posible. */
export function ejeDe(q0: P[]): Eje {
  const q = repartir(q0, perimetro(q0) / 420), A = areaDe(q0), n0 = q0.length;
  let cx = 0, cy = 0;
  q0.forEach((a, i) => { const b = q0[(i + 1) % n0], z = a[0] * b[1] - b[0] * a[1]; cx += (a[0] + b[0]) * z; cy += (a[1] + b[1]) * z; });
  cx /= 6 * A; cy /= 6 * A;
  const paso = 4, tope = 60, { c, x0, y0 } = relieve(q0, paso, tope), dist = (x: number, y: number) => { const i = Math.round((x - x0) / paso), j = Math.round((y - y0) / paso); return i < 0 || j < 0 || i >= c.w || j >= c.h ? tope : Math.min(tope, Math.abs(c.v[j * c.w + i])); };
  const nota = (ang: number, corre: number) => { const u = Math.cos(ang), v = Math.sin(ang), px = cx - v * corre, py = cy + u * corre; let s = 0; for (const p of q) { const d = -(p[0] - px) * v + (p[1] - py) * u; s += dist(p[0] + 2 * d * v, p[1] - 2 * d * u); } return s / q.length; };
  // Primero el giro, alrededor de la vertical: la foto se toma derecha o casi. Después se afina con el corrimiento
  let m = { a: Math.PI / 2, c: 0, n: Infinity };
  for (let g = -45; g <= 45; g += 1.5) { const a = Math.PI / 2 + (g * Math.PI) / 180, n = nota(a, 0) + Math.abs(g) * 0.012; if (n < m.n) m = { a, c: 0, n }; }
  for (const [da, dc] of [[0.02, 6], [0.008, 3], [0.003, 1.2], [0.001, 0.5]]) for (let r = 0; r < 6; r++) { const antes = m.n; for (const [x, y] of [[da, 0], [-da, 0], [0, dc], [0, -dc]]) { const n = nota(m.a + x, m.c + y); if (n < m.n) m = { a: m.a + x, c: m.c + y, n }; } if (m.n === antes) break; }
  return { p: [cx - Math.sin(m.a) * m.c, cy + Math.cos(m.a) * m.c], ang: m.a, dif: m.n };
}

export type Arreglo = { /** Cuánto se puede apartar un lado de la foto para quedar limpio, en mm. */ tol: number; parejo: boolean; mitad: boolean };
/** La pieza lista para la mesa. Con eje, sale derecha: el centro queda a plomo. */
export function hacerBoceto(q0: P[], eje: Eje | null, o: Arreglo): P[] {
  const paso = 1.5, giro = eje ? Math.PI / 2 - eje.ang : 0, c = Math.cos(giro), s = Math.sin(giro), [ox, oy] = eje?.p ?? [0, 0], q = q0.map(([x, y]): P => [(x - ox) * c - (y - oy) * s, (x - ox) * s + (y - oy) * c]), brazo = Math.max(9, Math.min(20, perimetro(q) * 0.0055));
  if (!eje || (!o.parejo && !o.mitad)) { const r = suavizar(repartir(q, paso), 1.2); return limpiar(r, esquinasDe(r, paso, brazo), o.tol); }
  // El promedio de la prenda y su reflejo: lo que sobra de un lado y falta del otro se reparte
  const { c: f, x0, y0 } = relieve(q, 2, 44), v = new Float32Array(f.v.length);
  for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) {
    const x = x0 + i * 2, k = (-x - x0) / 2, a = Math.floor(k), t = k - a, z = a < 0 || a + 1 >= f.w ? -44 : f.v[j * f.w + a] * (1 - t) + f.v[j * f.w + a + 1] * t;
    v[j * f.w + i] = (f.v[j * f.w + i] + z) / 2 + 0.5;
  }
  const todo = curvas({ w: f.w, h: f.h, v })[0]?.map(([x, y]): P => [x0 + x * 2, y0 + y * 2]);
  if (!todo) return hacerBoceto(q0, eje, { ...o, parejo: false, mitad: false });
  // La mitad derecha, de arriba al centro hasta abajo al centro
  const r = suavizar(repartir(todo, paso), 1.2), n = r.length, cruces = r.map((_, i) => i).filter((i) => r[i][0] <= 0 !== r[(i + 1) % n][0] <= 0), en = (i: number): P => { const a = r[i], b = r[(i + 1) % n], t = a[0] / (a[0] - b[0] || 1); return [0, a[1] + (b[1] - a[1]) * t]; };
  if (cruces.length < 2) return hacerBoceto(q0, eje, { ...o, parejo: false, mitad: false });
  const alto = cruces.reduce((m, i) => (en(i)[1] < en(m)[1] ? i : m)), bajo = cruces.reduce((m, i) => (en(i)[1] > en(m)[1] ? i : m)), media: P[] = [en(alto)];
  for (let k = alto + 1; k <= alto + n; k++) { const i = k % n; if (r[i][0] > 0.01) media.push(r[i]); if (i === bajo) break; }
  media.push(en(bajo));
  // Se limpia la prenda entera y después se parte: así el ruedo o el escote pasan derechos por el centro, sin hacer pico
  const doble = [...media, ...media.slice(1, -1).reverse().map(([x, y]): P => [-x, y])], limpia = limpiar(doble, esquinasDe(doble, paso, brazo), o.tol), L = limpia.length, corta: { i: number; y: number }[] = [];
  for (let i = 0; i < L; i++) { const a = limpia[i], b = limpia[(i + 1) % L]; if (a[0] <= 0 !== b[0] <= 0) corta.push({ i, y: a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0]) }); }
  if (corta.length < 2) return limpia;
  const ini = corta.reduce((m, x) => (x.y < m.y ? x : m)), fin = corta.reduce((m, x) => (x.y > m.y ? x : m)), mitad: P[] = [[0, ini.y]];
  for (let k = ini.i + 1; k <= ini.i + L; k++) { const p = limpia[k % L]; if (p[0] > 0.4) mitad.push(p); if (k % L === fin.i) break; }
  mitad.push([0, fin.y]);
  if (o.mitad) return mitad;
  // Un punto en el centro de un lado recto sobra
  const recto = (a: P, b: P) => Math.abs(a[1] - b[1]) < 0.25;
  return [...mitad.slice(recto(mitad[0], mitad[1]) ? 1 : 0, recto(mitad[mitad.length - 1], mitad[mitad.length - 2]) ? -1 : undefined), ...mitad.slice(1, -1).reverse().map(([x, y]): P => [-x, y])];
}
