// El borde de la prenda: de la silueta aproximada que da el modelo a la orilla exacta de la tela, con fracciones de píxel.
import type { P } from "../trazos";
import type { Img } from "./hoja";

/** Cuánto es prenda en cada punto, de 0 a 1. */
export type Campo = { w: number; h: number; v: Float32Array };

const lejos = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const areaDe = (q: P[]) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** El campo a otro tamaño, sin escalones. */
export function escalar(c: Campo, w: number, h: number): Campo {
  const v = new Float32Array(w * h), fx = c.w / w, fy = c.h / h;
  for (let y = 0; y < h; y++) {
    const Y = Math.min(c.h - 1, Math.max(0, (y + 0.5) * fy - 0.5)), j = Math.min(c.h - 2, Y | 0), b = Y - j;
    for (let x = 0; x < w; x++) { const X = Math.min(c.w - 1, Math.max(0, (x + 0.5) * fx - 0.5)), i = Math.min(c.w - 2, X | 0), a = X - i, o = j * c.w + i; v[y * w + x] = (c.v[o] * (1 - a) + c.v[o + 1] * a) * (1 - b) + (c.v[o + c.w] * (1 - a) + c.v[o + c.w + 1] * a) * b; }
  }
  return { w, h, v };
}

/** Las curvas donde el campo cruza 0,5, cerradas y de la más grande a la más pequeña. Lo de afuera de la imagen cuenta como fondo. */
export function curvas(c: Campo, nivel = 0.5): P[][] {
  const W = c.w + 2, H = c.h + 2, f = new Float32Array(W * H).fill(-1), sig = new Int32Array(W * H * 2).fill(-1);
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) f[(y + 1) * W + x + 1] = c.v[y * c.w + x] - nivel || 1e-6;
  // Cada celda enlaza por dónde entra y por dónde sale la curva, con la prenda siempre a la derecha. T, R, B, L: sus cuatro lados
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const o = y * W + x, a = f[o] > 0, b = f[o + 1] > 0, d = f[o + W] > 0, e = f[o + W + 1] > 0, caso = (a ? 1 : 0) | (b ? 2 : 0) | (e ? 4 : 0) | (d ? 8 : 0);
    if (!caso || caso === 15) continue;
    const T = o * 2, L = o * 2 + 1, B = (o + W) * 2, R = (o + 1) * 2 + 1, junta = f[o] + f[o + 1] + f[o + W] + f[o + W + 1] > 0;
    if (caso === 1) sig[T] = L; else if (caso === 2) sig[R] = T; else if (caso === 4) sig[B] = R; else if (caso === 8) sig[L] = B;
    else if (caso === 3) sig[R] = L; else if (caso === 6) sig[B] = T; else if (caso === 12) sig[L] = R; else if (caso === 9) sig[T] = B;
    else if (caso === 7) sig[B] = L; else if (caso === 11) sig[R] = B; else if (caso === 13) sig[T] = R; else if (caso === 14) sig[L] = T;
    else if (caso === 5) { if (junta) { sig[T] = R; sig[B] = L; } else { sig[T] = L; sig[B] = R; } }
    else if (junta) { sig[L] = T; sig[R] = B; } else { sig[R] = T; sig[L] = B; }
  }
  const punto = (k: number): P => { const o = k >> 1, x = o % W, y = (o - x) / W, p = f[o]; if (k & 1) { const q = f[o + W]; return [x - 1, y - 1 + p / (p - q)]; } const q = f[o + 1]; return [x - 1 + p / (p - q), y - 1]; };
  const out: P[][] = [];
  for (let k = 0; k < sig.length; k++) if (sig[k] >= 0) {
    const q: P[] = [];
    let i = k;
    while (sig[i] >= 0) { const s = sig[i]; q.push(punto(i)); sig[i] = -1; i = s; }
    if (q.length > 8) out.push(q);
  }
  return out.sort((a, b) => Math.abs(areaDe(b)) - Math.abs(areaDe(a)));
}

/** Los puntos repartidos parejo a lo largo de la curva cerrada. */
export function repartir(q: P[], paso: number): P[] {
  const n = q.length, s = [0];
  for (let i = 0; i < n; i++) s.push(s[i] + lejos(q[i], q[(i + 1) % n]));
  const L = s[n], m = Math.max(12, Math.round(L / paso)), out: P[] = [];
  for (let k = 0, i = 0; k < m; k++) { const t = (L * k) / m; while (s[i + 1] < t) i++; const u = (t - s[i]) / (s[i + 1] - s[i] || 1), a = q[i], b = q[(i + 1) % n]; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
  return out;
}
/** La curva cerrada con cada punto promediado con sus vecinos; sigma va en puntos. */
export function suavizar(q: P[], sigma: number): P[] {
  if (sigma < 0.2) return q;
  const n = q.length, r = Math.min(Math.ceil(sigma * 3), (n - 1) >> 1), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma))), t = k.reduce((s, x) => s + x, 0);
  return q.map((_, i) => { let x = 0, y = 0; for (let j = -r; j <= r; j++) { const p = q[(i + j + n) % n]; x += p[0] * k[j + r]; y += p[1] * k[j + r]; } return [x / t, y / t]; });
}

/** Distancia al cuadrado de cada punto al más cercano marcado (Felzenszwalb y Huttenlocher). */
export function distancias(m: Uint8Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h), N = Math.max(w, h), f = new Float32Array(N), v = new Int32Array(N), z = new Float32Array(N + 1);
  for (let i = 0; i < d.length; i++) d[i] = m[i] ? 0 : 1e12;
  const linea = (o: number, paso: number, n: number) => {
    for (let i = 0; i < n; i++) f[i] = d[o + i * paso];
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) { let s = 0; do { const p = v[k]; s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = Infinity; }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[o + q * paso] = (q - v[k]) ** 2 + f[v[k]]; }
  };
  for (let x = 0; x < w; x++) linea(x, w, h);
  for (let y = 0; y < h; y++) linea(y * w, 1, w);
  return d;
}

/** La mancha más grande, sin huecos. Si el estampado la dejó hecha tiras, primero se cierran las rendijas. */
export function silueta(c: Campo): Campo {
  const { w, h } = c, n = w * h, contar = (m: Uint8Array) => { let a = 0, p = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!m[i]) continue; a++; if (!m[i - 1] || !m[i + 1] || !m[i - w] || !m[i + w]) p++; } return { a, p }; };
  let m: Uint8Array = Uint8Array.from(c.v, (v) => (v >= 0.5 ? 1 : 0));
  const cerrar = (r: number) => { const d = distancias(m, w, h), g = Uint8Array.from(d, (v) => (v > r * r ? 1 : 0)), e = distancias(g, w, h); return Uint8Array.from(e, (v) => (v > r * r ? 1 : 0)); };
  const una = (m: Uint8Array) => {
    // Lo que no toca la orilla de la foto y no es prenda es un hueco: se llena. De las manchas, queda la mayor
    const et = new Int32Array(n), pila = new Int32Array(n), tam = [0];
    let k = 0;
    const llenar = (ini: number, val: number) => { k++; let alto = 0, t = 0, orilla = false; pila[alto++] = ini; et[ini] = k; while (alto) { const i = pila[--alto], x = i % w; t++; if (x === 0 || x === w - 1 || i < w || i >= n - w) orilla = true; if (x > 0 && !et[i - 1] && m[i - 1] === val) { et[i - 1] = k; pila[alto++] = i - 1; } if (x < w - 1 && !et[i + 1] && m[i + 1] === val) { et[i + 1] = k; pila[alto++] = i + 1; } if (i >= w && !et[i - w] && m[i - w] === val) { et[i - w] = k; pila[alto++] = i - w; } if (i < n - w && !et[i + w] && m[i + w] === val) { et[i + w] = k; pila[alto++] = i + w; } } tam.push(t); return orilla; };
    const hueco: boolean[] = [false], prenda: boolean[] = [false];
    for (let i = 0; i < n; i++) if (!et[i]) { const v = m[i], o = llenar(i, v); hueco.push(!v && !o); prenda.push(Boolean(v)); }
    let mayor = 0;
    for (let j = 1; j <= k; j++) if (prenda[j] && (!mayor || tam[j] > tam[mayor])) mayor = j;
    if (!mayor) return m;
    // Un hueco puede ser de otra mancha: al final solo cuenta lo que quede pegado a la mayor
    const r = Uint8Array.from(et, (e) => (e === mayor || hueco[e] ? 1 : 0));
    return r;
  };
  const antes = contar(m), r = Math.max(2, Math.round(Math.sqrt(antes.a) * 0.045)), cerrada = cerrar(r), des = contar(cerrada);
  if (antes.p > des.p * 1.5) m = cerrada;
  m = una(m);
  return { w, h, v: Float32Array.from(m) };
}

/** Lo que ella pintó a mano: 1 es prenda, 2 es fondo, 0 no dijo nada. */
export type Pintado = { w: number; h: number; m: Uint8Array };

const NL = 14, NC = 13, NB = NL * NC * NC;
/** El color en un cajón: luz y dos tonos. Los tonos separan más que la luz, que cambia con los pliegues y las sombras. */
const cajon = (r: number, g: number, b: number) => { const l = 0.299 * r + 0.587 * g + 0.114 * b, u = b - l, v = r - l; return Math.min(NL - 1, (l * NL) / 256 | 0) * NC * NC + Math.min(NC - 1, Math.max(0, Math.round(u / 11) + 6)) * NC + Math.min(NC - 1, Math.max(0, Math.round(v / 11) + 6)); };
function difundir(h: Float32Array) {
  const t = new Float32Array(NB);
  for (const [paso, n] of [[NC * NC, NL], [NC, NC], [1, NC]]) { for (let i = 0; i < NB; i++) { const j = Math.floor(i / paso) % n; t[i] = h[i] * 0.5 + (j > 0 ? h[i - paso] : h[i]) * 0.25 + (j < n - 1 ? h[i + paso] : h[i]) * 0.25; } h.set(t); }
}

/**
 * Donde el modelo duda, deciden los colores: los de lo que sí es prenda contra los de lo que sí es piso. La foto va del mismo tamaño que el campo.
 * Lo que el modelo vio claro no cambia.
 */
export function aclarar(c: Campo, im: Img): Campo {
  const n = c.w * c.h, caj = new Uint16Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 4) caj[i] = cajon(im.d[o], im.d[o + 1], im.d[o + 2]);
  let v = c.v;
  for (let vuelta = 0; vuelta < 2; vuelta++) {
    const F = new Float32Array(NB), B = new Float32Array(NB);
    let f = 0, b = 0;
    for (let i = 0; i < n; i++) if (v[i] > 0.88) { F[caj[i]]++; f++; } else if (v[i] < 0.12) { B[caj[i]]++; b++; }
    if (f < n * 0.01 || b < n * 0.01) return c;
    difundir(F); difundir(B);
    const z = new Float32Array(NB), l = new Float32Array(n), t = new Float32Array(n), r = 2, W = c.w, H = c.h;
    for (let i = 0; i < NB; i++) z[i] = Math.max(-3, Math.min(3, Math.log((F[i] / f + 5e-4) / (B[i] / b + 5e-4))));
    for (let i = 0; i < n; i++) l[i] = z[caj[i]];
    // Un promedio chico alrededor: decide la zona, no el píxel
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -r; k <= r; k++) s += l[y * W + Math.min(W - 1, Math.max(0, x + k))]; t[y * W + x] = s / (2 * r + 1); }
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { let s = 0; for (let k = -r; k <= r; k++) s += t[Math.min(H - 1, Math.max(0, y + k)) * W + x]; l[y * W + x] = s / (2 * r + 1); }
    v = Float32Array.from(c.v, (p, i) => { const q = Math.min(0.96, Math.max(0.04, p)); return 1 / (1 + Math.exp(-(0.8 * Math.log(q / (1 - q)) + 0.75 * l[i]))); });
  }
  return { w: c.w, h: c.h, v };
}

/** Sin modelo: es prenda lo que no se parece a la orilla de la foto. Menos fino, pero da por dónde empezar. */
export function porColor(im: Img): Campo {
  const { w, h } = im, n = w * h, B = new Float32Array(NB), caj = new Uint16Array(n), m = Math.max(2, Math.round(Math.min(w, h) * 0.05));
  let b = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, o = i * 4; caj[i] = cajon(im.d[o], im.d[o + 1], im.d[o + 2]); if (x < m || y < m || x >= w - m || y >= h - m) { B[caj[i]]++; b++; } }
  difundir(B); difundir(B);
  return { w, h, v: Float32Array.from(caj, (c) => 1 / (1 + Math.exp((B[c] / b - 0.0025) * 1500))) };
}

/**
 * Lo que ella raya se extiende solo a lo que se le parece y está pegado: con una raya entre las piernas de un pantalón se va todo el piso de ahí.
 * marca es la raya; clase, 1 si es prenda y 2 si es fondo. firme es lo que ella rayó, menos lo que se le pasó del borde por tener el dedo grueso;
 * cambia, eso y lo que se extendió. Si la mancha se riega demasiado, cambia solo lo rayado.
 */
export function extender(m: Campo, im: Img, marca: Uint8Array, clase: 1 | 2): { firme: Uint8Array; cambia: Uint8Array } {
  const { w, h } = m, n = w * h, S = new Float32Array(NB), O = new Float32Array(NB), caj = new Uint16Array(n), es = (i: number) => (m.v[i] >= 0.5 ? 1 : 2);
  let s = 0, o = 0, total = 0;
  for (let i = 0, k = 0; i < n; i++, k += 4) { caj[i] = cajon(im.d[k], im.d[k + 1], im.d[k + 2]); if (marca[i]) { S[caj[i]]++; s++; } else if (es(i) !== clase) { O[caj[i]]++; o++; } if (es(i) === 1) total++; }
  if (!s || !o) return { firme: marca, cambia: marca };
  difundir(S); difundir(O);
  const z = new Float32Array(NB); for (let i = 0; i < NB; i++) z[i] = Math.log((S[i] / s + 1e-3) / (O[i] / o + 1e-3));
  // Lo rayado que es del color de lo contrario, si es poco, es que se le fue el dedo
  let pasado = 0;
  for (let i = 0; i < n; i++) if (marca[i] && z[caj[i]] < -0.7) pasado++;
  const firme = pasado < s * 0.45 ? Uint8Array.from(marca, (v, i) => (v && z[caj[i]] >= -0.7 ? 1 : 0)) : marca;
  const va = Uint8Array.from(firme), pila: number[] = [], d = im.d, salto = (a: number, b: number) => { const i = a * 4, j = b * 4; return Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]); };
  let cuantos = 0;
  for (let i = 0; i < n; i++) if (firme[i]) pila.push(i);
  while (pila.length) {
    const i = pila.pop()!, x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < n - w ? i + w : -1]) if (j >= 0 && !va[j] && es(j) !== clase && z[caj[j]] > 0.5 && salto(i, j) < 54) { va[j] = 1; pila.push(j); cuantos++; }
    if (cuantos > total * 0.4) return { firme, cambia: firme };
  }
  return { firme, cambia: va };
}

/** Qué tan nítido es el borde: la parte del contorno donde de verdad cambia el color. Con poco, conviene revisarlo. */
export function nitidez(im: Img, q: P[]): number {
  const r = repartir(q, 5), n = r.length, en = (x: number, y: number) => (Math.min(im.h - 1, Math.max(0, Math.round(y))) * im.w + Math.min(im.w - 1, Math.max(0, Math.round(x)))) * 4;
  let bien = 0;
  for (let i = 0; i < n; i++) { const a = r[(i + n - 1) % n], b = r[(i + 1) % n], l = lejos(a, b) || 1, nx = ((b[1] - a[1]) / l) * 3, ny = (-(b[0] - a[0]) / l) * 3, u = en(r[i][0] + nx, r[i][1] + ny), v = en(r[i][0] - nx, r[i][1] - ny); if (Math.abs(im.d[u] - im.d[v]) + Math.abs(im.d[u + 1] - im.d[v + 1]) + Math.abs(im.d[u + 2] - im.d[v + 2]) > 26) bien++; }
  return bien / n;
}

/**
 * Una pasada: por cada punto de la curva se mira la tira de foto que la cruza, W píxeles a cada lado, y se escoge por dónde pasa el borde.
 * Pesa que de un lado haya colores de la prenda y del otro los del piso (aprendidos ahí mismo, no en toda la foto), que el cambio sea fuerte,
 * lo que dice el modelo, y que el borde no brinque de un punto al siguiente.
 */
function pasada(im: Img, q0: P[], W: number, sigma: number, modelo: Campo | null, pintado: Pintado | null): P[] {
  const PASO = 1.6, q = repartir(q0, PASO), N = q.length, base = suavizar(q, sigma), D = Math.max(12, Math.round(W * 0.9)), T = W + D, A = 2 * T + 1, col = new Float32Array(N * A * 3), n: P[] = base.map((_, i) => { const a = base[(i + N - 2) % N], b = base[(i + 2) % N], l = lejos(a, b) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  // La curva va con la prenda a la derecha: la normal que sale hacia afuera es esa
  const { w, h, d } = im;
  for (let i = 0; i < N; i++) for (let o = -T; o <= T; o++) {
    const x = Math.min(w - 1.001, Math.max(0, q[i][0] + n[i][0] * o)), y = Math.min(h - 1.001, Math.max(0, q[i][1] + n[i][1] * o)), X = x | 0, Y = y | 0, a = x - X, b = y - Y, s = (Y * w + X) * 4, t = s + w * 4, k = (i * A + o + T) * 3;
    for (let c = 0; c < 3; c++) col[k + c] = (d[s + c] * (1 - a) + d[s + 4 + c] * a) * (1 - b) + (d[t + c] * (1 - a) + d[t + 4 + c] * a) * b;
  }
  // Colores de adentro y de afuera, por tramos
  const TR = 56, tramos = Math.max(1, Math.round(N / TR)), de = (i: number) => Math.min(tramos - 1, Math.floor((i * tramos) / N)), hf = Array.from({ length: tramos }, () => new Float32Array(NB)), hb = Array.from({ length: tramos }, () => new Float32Array(NB)), gf = new Float32Array(NB), gb = new Float32Array(NB);
  for (let i = 0; i < N; i++) for (let o = 0; o <= D; o++) { const a = (i * A + o) * 3, b = (i * A + A - 1 - o) * 3, u = cajon(col[a], col[a + 1], col[a + 2]), v = cajon(col[b], col[b + 1], col[b + 2]), t = de(i); hf[t][u]++; hb[t][v]++; gf[u]++; gb[v]++; }
  const norma = (x: Float32Array) => { let s = 0; for (const v of x) s += v; if (s) for (let i = 0; i < NB; i++) x[i] /= s; difundir(x); return x; };
  norma(gf); norma(gb);
  const llr = Array.from({ length: tramos }, (_, t) => {
    const F = new Float32Array(NB), B = new Float32Array(NB), r = Math.min(2, (tramos - 1) >> 1);
    for (let j = -r; j <= r; j++) { const a = hf[(t + j + tramos) % tramos], b = hb[(t + j + tramos) % tramos], k = j ? 0.6 / Math.abs(j) : 1; for (let i = 0; i < NB; i++) { F[i] += a[i] * k; B[i] += b[i] * k; } }
    norma(F); norma(B);
    const z = new Float32Array(NB);
    for (let i = 0; i < NB; i++) z[i] = Math.max(-3, Math.min(3, Math.log((F[i] * 0.8 + gf[i] * 0.2 + 4e-4) / (B[i] * 0.8 + gb[i] * 0.2 + 4e-4))));
    return z;
  });
  const V = 2 * W + 1, cambio = new Float32Array(N * V), costo = new Float32Array(N * V), fx = modelo ? modelo.w / w : 0, fy = modelo ? modelo.h / h : 0, px = pintado ? pintado.w / w : 0, py = pintado ? pintado.h / h : 0;
  for (let i = 0; i < N; i++) for (let o = 0; o < V; o++) {
    // El cambio de color a través del borde, promediado con los puntos vecinos para que un hilo no lo engañe
    let g = 0;
    for (let j = -1; j <= 1; j++) { const k = (((i + j + N) % N) * A + o + D) * 3; let s = 0; for (let c = 0; c < 3; c++) s += ((col[k + 3 + c] + col[k + 6 + c] - col[k - 3 + c] - col[k - 6 + c]) / 2) ** 2; g += Math.sqrt(s) * (j ? 0.7 : 1); }
    cambio[i * V + o] = g / 2.4;
  }
  // Fuerte es según lo que haya alrededor: en tela negra sobre mesa negra, un cambio pequeño ya es el borde
  const tope = new Float32Array(N);
  for (let i = 0; i < N; i++) { let m = 0; for (let o = 0; o < V; o++) m = Math.max(m, cambio[i * V + o]); tope[i] = m; }
  const orden = (i: number) => { const v: number[] = []; for (let j = -48; j <= 48; j += 4) v.push(tope[(i + j + N * 48) % N]); return Math.max(7, v.sort((a, b) => a - b)[Math.floor(v.length * 0.6)]); };
  for (let i = 0; i < N; i++) {
    const z = llr[de(i)], ev = new Float32Array(V), ref = orden(i);
    let suma = 0;
    for (let o = 0; o < V; o++) {
      const k = (i * A + o + D) * 3, X = q[i][0] + n[i][0] * (o - W), Y = q[i][1] + n[i][1] * (o - W);
      let e = z[cajon(col[k], col[k + 1], col[k + 2])] * 0.03;
      if (modelo) { const a = Math.min(modelo.w - 1, Math.max(0, Math.round(X * fx))), b = Math.min(modelo.h - 1, Math.max(0, Math.round(Y * fy))); e += (modelo.v[b * modelo.w + a] - 0.5) * 0.09; }
      if (pintado) { const a = Math.min(pintado.w - 1, Math.max(0, Math.floor(X * px))), b = Math.min(pintado.h - 1, Math.max(0, Math.floor(Y * py))), m = pintado.m[b * pintado.w + a]; if (m) e = m === 1 ? 6 : -6; }
      ev[o] = e; suma += e;
    }
    // Con el borde en o, lo de antes debía ser prenda y lo de después, fondo
    let van = 0;
    for (let o = 0; o < V; o++) { van += ev[o]; const u = (o - W) / W; costo[i * V + o] = suma - 2 * van + ev[o] - 1.5 * Math.min(1, cambio[i * V + o] / ref) + 0.22 * u * u; }
  }
  // El camino más barato alrededor de toda la prenda. Se corre vuelta y media para que el final case con el comienzo
  const M = N + Math.min(N, 400), atras = new Int8Array(M * V);
  let prev = new Float32Array(V), hoy = new Float32Array(V);
  for (let k = 0; k < M; k++) {
    const i = k % N;
    for (let o = 0; o < V; o++) {
      let min = Infinity, s = 0;
      for (let j = -2; j <= 2; j++) { const p = o + j; if (p < 0 || p >= V) continue; const c = prev[p] + (j ? (j * j === 4 ? 0.42 : 0.12) : 0); if (c < min) { min = c; s = j; } }
      hoy[o] = (k ? min : 0) + costo[i * V + o]; atras[k * V + o] = s;
    }
    [prev, hoy] = [hoy, prev];
  }
  let o = 0;
  for (let j = 1; j < V; j++) if (prev[j] < prev[o]) o = j;
  const va = new Float32Array(N);
  for (let k = M - 1; k >= 0; k--) {
    const i = k % N;
    if (k < N || k >= M - N) {
      // Entre píxeles: el centro del cambio
      let s = 0, t = 0;
      for (let j = -2; j <= 2; j++) { const p = o + j; if (p < 0 || p >= V) continue; const c = cambio[i * V + p] ** 2; s += c * j; t += c; }
      va[i] = o - W + (t > 30 ? s / t : 0);
    }
    o += atras[k * V + o];
  }
  return sinNudos(q.map((p, i): P => [p[0] + n[i][0] * va[i], p[1] + n[i][1] * va[i]]));
}

/** En una esquina hacia adentro las tiras se cruzan y la curva puede hacer un nudo pequeño: se corta. */
function sinNudos(q: P[]): P[] {
  const n = q.length, fuera = new Uint8Array(n), LEJOS = 70;
  for (let i = 0; i < n; i++) {
    if (fuera[i]) continue;
    const a = q[i], b = q[(i + 1) % n];
    for (let k = Math.min(LEJOS, n - 3); k > 1; k--) {
      const c = q[(i + k) % n], d = q[(i + k + 1) % n], x = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (Math.abs(x) < 1e-9) continue;
      const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / x, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / x;
      if (t > 0 && t < 1 && u > 0 && u < 1) { for (let j = 1; j <= k; j++) fuera[(i + j) % n] = 1; break; }
    }
  }
  return q.filter((_, i) => !fuera[i]);
}

/** Quita las puntas flacas que se salen de la prenda: una raya del piso del mismo color, un hilo suelto, un gancho. ancho va en píxeles. */
export function sinPuntas(q: P[], ancho: number): P[] {
  const n = q.length, fuera = new Uint8Array(n), s = [0];
  for (let i = 0; i < 2 * n; i++) s.push(s[i] + lejos(q[i % n], q[(i + 1) % n]));
  const largo = Math.min(s[n] * 0.06, ancho * 16);
  for (let i = 0; i < n; i++) {
    if (fuera[i]) continue;
    let hasta = -1;
    for (let j = i + 3; j < i + n - 3 && s[j] - s[i] < largo; j++) { const d = lejos(q[i], q[j % n]), a = s[j] - s[i]; if (d < ancho && a > Math.max(ancho * 2.4, d * 3.2)) hasta = j; }
    if (hasta < 0) continue;
    // La curva lleva la prenda a la derecha: si el pedazo encierra área positiva, es prenda que sobresale; si no, es una rendija y se respeta
    const trozo: P[] = []; for (let j = i; j <= hasta; j++) trozo.push(q[j % n]);
    if (areaDe(trozo) > 0) for (let j = i + 1; j < hasta; j++) fuera[j % n] = 1;
  }
  const r = q.filter((_, i) => !fuera[i]);
  return r.length > n * 0.5 ? r : q;
}

/** De la silueta aproximada al borde exacto. gruesa: qué tan lejos puede estar la silueta, en píxeles de la foto. */
export function afinarBorde(im: Img, q: P[], gruesa: number, modelo: Campo | null = null, pintado: Pintado | null = null): P[] {
  const W = Math.max(5, Math.min(40, Math.round(gruesa)));
  let r = areaDe(q) < 0 ? [...q].reverse() : q;
  r = pasada(im, suavizar(repartir(r, 1.6), Math.max(2, W * 0.35)), W, Math.max(3, W * 0.3), modelo, pintado);
  r = pasada(im, r, Math.max(3, Math.round(W * 0.42)), 4, modelo, pintado);
  r = pasada(im, r, Math.max(2, Math.min(5, Math.round(W * 0.35))), 2.2, null, pintado);
  // Cuatro milésimas del contorno: unos 4 mm en una camiseta
  const L = r.reduce((s, a, i) => s + lejos(a, r[(i + 1) % r.length]), 0);
  return suavizar(repartir(sinPuntas(r, L * 0.0016), 1.6), 0.8);
}
