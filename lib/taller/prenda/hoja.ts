// La hoja de papel que sale en la foto es la regla: con sus cuatro esquinas se sabe cuánto mide todo y se endereza la perspectiva.
import type { P } from "../trazos";

export type Img = { w: number; h: number; d: Uint8ClampedArray };
/** Matriz de 3 × 3 por filas. */
export type M3 = number[];

/** La imagen a otro tamaño más pequeño, promediando: así el ruido y la trama de la tela no cuentan. */
export function aTamano(im: Img, w: number, h: number): Img {
  const d = new Uint8ClampedArray(w * h * 4), fx = im.w / w, fy = im.h / h;
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * fy), y1 = Math.max(y0 + 1, Math.min(im.h, Math.floor((y + 1) * fy)));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * fx), x1 = Math.max(x0 + 1, Math.min(im.w, Math.floor((x + 1) * fx)));
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = y0; j < y1; j++) for (let i = x0, o = (j * im.w + x0) * 4; i < x1; i++, o += 4) { r += im.d[o]; g += im.d[o + 1]; b += im.d[o + 2]; n++; }
      const o = (y * w + x) * 4;
      d[o] = r / n; d[o + 1] = g / n; d[o + 2] = b / n; d[o + 3] = 255;
    }
  }
  return { w, h, d };
}
export function reducir(im: Img, max: number): Img { const k = max / Math.max(im.w, im.h); return k >= 1 ? im : aTamano(im, Math.max(1, Math.round(im.w * k)), Math.max(1, Math.round(im.h * k))); }

export const aplicar = (m: M3, [x, y]: P): P => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
export function inversa(m: M3): M3 {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / D);
}
export const por = (a: M3, b: M3): M3 => Array.from({ length: 9 }, (_, i) => a[i - (i % 3)] * b[i % 3] + a[i - (i % 3) + 1] * b[(i % 3) + 3] + a[i - (i % 3) + 2] * b[(i % 3) + 6]);
/** La transformación que lleva cuatro puntos a otros cuatro. */
export function homografia(de: P[], a: P[]): M3 {
  const f: number[][] = [];
  de.forEach(([x, y], i) => { const [u, v] = a[i]; f.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(f[r][c]) > Math.abs(f[p][c])) p = r;
    [f[c], f[p]] = [f[p], f[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const k = f[r][c] / f[c][c]; for (let j = c; j < 9; j++) f[r][j] -= k * f[c][j]; }
  }
  return [...f.map((r, i) => r[8] / r[i]), 1];
}

const lejos = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cruce = (a: P, b: P, c: P, d: P): P | null => { const x = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(x) < 1e-9) return null; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / x; return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
const area = (q: P[]) => Math.abs(q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

function envolvente(p: P[]): P[] {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), gira = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), media = (v: P[]) => { const r: P[] = []; for (const q of v) { while (r.length > 1 && gira(r[r.length - 2], r[r.length - 1], q) <= 0) r.pop(); r.push(q); } r.pop(); return r; };
  return [...media(s), ...media(s.reverse())];
}
/** El cuadrilátero más ajustado que encierra la mancha: se van quitando los lados que menos área agregan. */
function cuadrado(q: P[]): P[] | null {
  let v = q;
  while (v.length > 4) {
    let mejor = -1, min = Infinity, punta: P | null = null;
    for (let i = 0; i < v.length; i++) {
      const n = v.length, a = v[(i - 1 + n) % n], b = v[i], c = v[(i + 1) % n], d = v[(i + 2) % n], x = cruce(a, b, c, d);
      if (!x || (x[0] - b[0]) * (b[0] - a[0]) + (x[1] - b[1]) * (b[1] - a[1]) < -1e-6 || (x[0] - c[0]) * (c[0] - d[0]) + (x[1] - c[1]) * (c[1] - d[1]) < -1e-6) continue;
      const s = area([b, x, c]);
      if (s < min) { min = s; mejor = i; punta = x; }
    }
    if (mejor < 0 || !punta) return null;
    const n = v.length, p = punta;
    v = v.flatMap((z, i) => (i === mejor ? [p] : i === (mejor + 1) % n ? [] : [z]));
  }
  return v.length === 4 ? v : null;
}

const luz = (d: Uint8ClampedArray, o: number) => 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
/** Las esquinas en orden: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda, con el lado corto arriba. */
export function ordenar(q: P[]): P[] {
  const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4, v = [...q].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  // El lado corto va arriba, y de los dos cortos, el que esté más arriba en la foto
  const corto = lejos(v[0], v[1]) + lejos(v[2], v[3]) < lejos(v[1], v[2]) + lejos(v[3], v[0]) ? 0 : 1, y = (i: number) => v[i % 4][1] + v[(i + 1) % 4][1], x = (i: number) => v[i % 4][0] + v[(i + 1) % 4][0], a = corto, b = corto + 2;
  const i = Math.abs(y(a) - y(b)) > Math.abs(x(a) - x(b)) ? (y(a) < y(b) ? a : b) : x(a) < x(b) ? a : b;
  return [0, 1, 2, 3].map((j) => v[(i + j) % 4]);
}

/** ¿Sirven esas cuatro esquinas para medir? A medio marcar pueden quedar cruzadas, o tan torcidas que la prenda saldría de kilómetros. */
export function cuadra(q: P[], borde: P[]): boolean {
  const g = q.map((p, i) => { const a = q[(i + 3) % 4], b = q[(i + 1) % 4]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]); });
  if ((!g.every((v) => v > 0) && !g.every((v) => v < 0)) || q.some((p, i) => lejos(p, q[(i + 1) % 4]) < 12)) return false;
  // Desde arriba, lo más lejano queda a lo sumo un par de veces más lejos que lo más cercano
  const M = homografia(q, [[0, 0], [1, 0], [1, 1.3], [0, 1.3]]), z = [...q, ...borde].map(([x, y]) => M[6] * x + M[7] * y + M[8]), a = Math.min(...z), b = Math.max(...z);
  return a > 0 && b / a < 3.5;
}

/**
 * Cuántas veces más larga que ancha es la hoja de verdad, sin el engaño de la perspectiva (Zhang y He, 2007): midiendo los lados en la foto,
 * una carta inclinada puede parecer una A4. El lente se supone el normal de un celular; con la foto casi derecha no cambia nada.
 */
export function proporcion(q: P[], w: number, h: number): number {
  type V = [number, number, number];
  const [a, b, d, c] = q.map(([x, y]): V => [x - w / 2, y - h / 2, 1]), x = (u: V, v: V): V => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], e = (u: V, v: V) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], f = 0.75 * Math.max(w, h);
  const k = e(x(a, d), c) / e(x(b, d), c), l = e(x(a, d), b) / e(x(c, d), b), largo = (u: V, m: number) => Math.hypot(m * u[0] - a[0], m * u[1] - a[1], (m * u[2] - a[2]) * f);
  return largo(c, l) / largo(b, k);
}

/** ¿Esa mancha es una hoja? Cuatro lados rectos, llena, con la proporción de una carta o una A4. Cero si no. */
function comoHoja(q: P[], llena: number, w: number, h: number): number {
  if (q.some((p) => p[0] < -w * 0.02 || p[1] < -h * 0.02 || p[0] > w * 1.02 || p[1] > h * 1.02)) return 0;
  const l = q.map((p, i) => lejos(p, q[(i + 1) % 4])), a = (l[0] + l[2]) / 2, b = (l[1] + l[3]) / 2, pro = Math.max(a, b) / Math.min(a, b), fuera = Math.min(Math.abs(Math.log(pro / 1.294)), Math.abs(Math.log(pro / 1.414)));
  const opuestos = Math.max(Math.abs(Math.log(l[0] / l[2])), Math.abs(Math.log(l[1] / l[3]))), esquinas = q.map((p, i) => { const u = q[(i + 3) % 4], v = q[(i + 1) % 4]; return Math.abs(((u[0] - p[0]) * (v[0] - p[0]) + (u[1] - p[1]) * (v[1] - p[1])) / (lejos(u, p) * lejos(v, p))); });
  if (llena < 0.9 || fuera > 0.2 || opuestos > 0.3 || Math.max(...esquinas) > 0.36) return 0;
  return llena - fuera * 1.6 - opuestos * 0.5 - Math.max(...esquinas) * 0.4;
}

/** Busca una hoja blanca en la foto. Devuelve sus esquinas en píxeles, o nada si no hay una clara. */
export function buscarHoja(im: Img): P[] | null {
  const p = reducir(im, 640), { w, h } = p, n = w * h, L = new Float32Array(n), C = new Uint8Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 4) { L[i] = luz(p.d, o); C[i] = Math.max(p.d[o], p.d[o + 1], p.d[o + 2]) - Math.min(p.d[o], p.d[o + 1], p.d[o + 2]); }
  const visto = new Int32Array(n), pila = new Int32Array(n), izq = new Int32Array(h), der = new Int32Array(h);
  let marca = 0, mejor: { q: P[]; s: number } | null = null;
  /** La mancha pareja que sale de un punto: sigue mientras el vecino cumpla. */
  const mancha = (ini: number, sigue: (i: number, de: number) => boolean) => {
    izq.fill(w); der.fill(-1);
    let alto = 0, cuantos = 0;
    pila[alto++] = ini; visto[ini] = marca;
    while (alto) {
      const i = pila[--alto], x = i % w, y = (i - x) / w;
      cuantos++;
      if (x < izq[y]) izq[y] = x;
      if (x > der[y]) der[y] = x;
      if (x > 0 && visto[i - 1] !== marca && sigue(i - 1, i)) { visto[i - 1] = marca; pila[alto++] = i - 1; }
      if (x < w - 1 && visto[i + 1] !== marca && sigue(i + 1, i)) { visto[i + 1] = marca; pila[alto++] = i + 1; }
      if (y > 0 && visto[i - w] !== marca && sigue(i - w, i)) { visto[i - w] = marca; pila[alto++] = i - w; }
      if (y < h - 1 && visto[i + w] !== marca && sigue(i + w, i)) { visto[i + w] = marca; pila[alto++] = i + w; }
    }
    if (cuantos < n * 0.004 || cuantos > n * 0.34) return;
    const borde: P[] = [];
    let lleno = 0;
    for (let y = 0; y < h; y++) if (der[y] >= 0) { borde.push([izq[y], y], [izq[y], y + 1], [der[y] + 1, y], [der[y] + 1, y + 1]); lleno += der[y] + 1 - izq[y]; }
    const q = cuadrado(envolvente(borde));
    if (!q) return;
    let s = comoHoja(q, Math.min(cuantos * 1.03, lleno) / area(q), w, h);
    if (!s) return;
    // Una hoja tiene borde en los cuatro lados y por dentro es pareja; una baldosa o un pedazo de camisa, no
    const cx = q.reduce((a, b) => a + b[0], 0) / 4, cy = q.reduce((a, b) => a + b[1], 0) / 4, en = (x: number, y: number) => L[Math.min(h - 1, Math.max(0, Math.round(y))) * w + Math.min(w - 1, Math.max(0, Math.round(x)))];
    let flojo = 1, suma = 0, suma2 = 0, m = 0;
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], l = lejos(a, b);
      let nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, si = 0;
      if ((cx - a[0]) * nx + (cy - a[1]) * ny > 0) { nx = -nx; ny = -ny; }
      for (let k = 1; k < 24; k++) { const x = a[0] + ((b[0] - a[0]) * k) / 24, y = a[1] + ((b[1] - a[1]) * k) / 24; if (Math.abs(en(x - nx * 3, y - ny * 3) - en(x + nx * 3, y + ny * 3)) > 4.5) si++; }
      flojo = Math.min(flojo, si / 23);
    }
    for (let u = 1; u < 12; u++) for (let v = 1; v < 12; v++) { const a = u / 12, b = v / 12, x = (q[0][0] * (1 - a) + q[1][0] * a) * (1 - b) + (q[3][0] * (1 - a) + q[2][0] * a) * b, y = (q[0][1] * (1 - a) + q[1][1] * a) * (1 - b) + (q[3][1] * (1 - a) + q[2][1] * a) * b, z = en(x, y); suma += z; suma2 += z * z; m++; }
    if (flojo < 0.5) return;
    s += flojo * 0.5 - Math.min(0.6, Math.sqrt(Math.max(0, suma2 / m - (suma / m) ** 2)) / 14);
    if (s > (mejor?.s ?? 0.7)) mejor = { q, s };
  };
  // Lo más claro de la foto, a distintos cortes de luz: sirve si el piso es más oscuro que el papel
  for (let u = 240; u >= 100; u -= 7) { marca++; for (let i = 0; i < n; i += 3) if (visto[i] !== marca && L[i] >= u && C[i] < 64) mancha(i, (j) => L[j] >= u && C[j] < 64); }
  // Lo más parejo: sirve si el papel está sobre algo casi igual de claro
  for (const tol of [3.5, 6, 10]) {
    marca++;
    for (let y = 9; y < h - 8; y += 9) for (let x = 9; x < w - 8; x += 9) {
      const i = y * w + x;
      if (visto[i] === marca || L[i] < 95 || C[i] > 60) continue;
      const m = (L[i] + L[i + 1] + L[i - 1] + L[i + w] + L[i - w]) / 5;
      mancha(i, (j, de) => Math.abs(L[j] - m) < tol * 2.2 && Math.abs(L[j] - L[de]) < tol * 0.62);
    }
  }
  // Lo encerrado por un borde nítido: sirve sobre una sábana blanca, donde los pliegues son suaves y la orilla del papel no
  for (const corte of [2.4, 3.6, 5.5]) {
    const muro = new Uint8Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (Math.abs(L[i + 1] - L[i - 1]) > corte * 1.5 || Math.abs(L[i + w] - L[i - w]) > corte * 1.5) { muro[i] = 1; muro[i + 1] = 1; muro[i - 1] = 1; muro[i + w] = 1; muro[i - w] = 1; } }
    marca++;
    for (let y = 9; y < h - 8; y += 9) for (let x = 9; x < w - 8; x += 9) { const i = y * w + x; if (visto[i] !== marca && !muro[i] && L[i] > 95 && C[i] < 60) mancha(i, (j) => !muro[j] && C[j] < 70); }
  }
  const hallada = mejor as { q: P[]; s: number } | null;
  if (!hallada) return null;
  const f = im.w / w;
  return ordenar(afinarHoja(im, hallada.q.map(([x, y]) => [x * f, y * (im.h / h)] as P)));
}

/** Pega las esquinas al borde real del papel, con precisión de fracciones de píxel. Donde el borde no se ve, deja lo que había. */
export function afinarHoja(im: Img, q0: P[]): P[] {
  const gris = (x: number, y: number) => { const X = Math.min(im.w - 1.001, Math.max(0, x)), Y = Math.min(im.h - 1.001, Math.max(0, y)), i = X | 0, j = Y | 0, u = X - i, v = Y - j, o = (j * im.w + i) * 4, b = o + im.w * 4; return (luz(im.d, o) * (1 - u) + luz(im.d, o + 4) * u) * (1 - v) + (luz(im.d, b) * (1 - u) + luz(im.d, b + 4) * u) * v; };
  let q = q0;
  for (const radio of [0.045, 0.012]) {
    const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4;
    const lineas = q.map((a, i): [P, P] => {
      const b = q[(i + 1) % 4], l = lejos(a, b), u: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      let nn: P = [-u[1], u[0]];
      if ((cx - a[0]) * nn[0] + (cy - a[1]) * nn[1] > 0) nn = [-nn[0], -nn[1]];
      const R = Math.max(5, l * radio), pts: { p: P; g: number }[] = [], M = 110;
      for (let k = 0; k < M; k++) {
        const t = 0.05 + (0.9 * k) / (M - 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, v: number[] = [];
        for (let s = -R - 2; s <= R + 2; s++) { let g = 0; for (const e of [-1.6, 0, 1.6]) g += gris(x + nn[0] * s + u[0] * e, y + nn[1] * s + u[1] * e); v.push(g / 3); }
        // De papel claro a piso: la bajada más fuerte. Si el piso es más claro, la subida
        let cual = 0, max = 0;
        for (let s = 2; s < v.length - 2; s++) { const g = v[s - 2] + v[s - 1] - v[s + 1] - v[s + 2], z = (g > 0 ? g : -g * 0.55) * (1 - 0.35 * Math.abs((s - 2 - R) / R)); if (z > max) { max = z; cual = s; } }
        if (max < 5) continue;
        const d = (s: number) => Math.abs(v[s - 1] - v[s + 1]), g0 = d(cual - 1 || 1), g1 = d(cual), g2 = d(Math.min(v.length - 2, cual + 1)), den = g0 - 2 * g1 + g2, sub = Math.abs(den) > 1e-6 ? Math.max(-0.6, Math.min(0.6, (0.5 * (g0 - g2)) / den)) : 0, s = cual - R - 2 + sub;
        pts.push({ p: [x + nn[0] * s, y + nn[1] * s], g: max });
      }
      if (pts.length < M * 0.3) return [a, b];
      // La recta con más puntos de acuerdo, y luego la mejor por mínimos cuadrados entre esos
      let bien: P[] = [], semilla = 11;
      const azar = () => (semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648;
      for (let v = 0; v < 160; v++) {
        const A = pts[Math.floor(azar() * pts.length)].p, B = pts[Math.floor(azar() * pts.length)].p, L = lejos(A, B);
        if (L < l * 0.2) continue;
        const de = pts.filter(({ p }) => Math.abs((B[0] - A[0]) * (A[1] - p[1]) - (A[0] - p[0]) * (B[1] - A[1])) / L < 1.1).map((x) => x.p);
        if (de.length > bien.length) bien = de;
      }
      if (bien.length < M * 0.26) return [a, b];
      const mx = bien.reduce((s, p) => s + p[0], 0) / bien.length, my = bien.reduce((s, p) => s + p[1], 0) / bien.length;
      let xx = 0, xy = 0, yy = 0;
      for (const p of bien) { xx += (p[0] - mx) ** 2; xy += (p[0] - mx) * (p[1] - my); yy += (p[1] - my) ** 2; }
      const an = 0.5 * Math.atan2(2 * xy, xx - yy);
      return [[mx - Math.cos(an) * l, my - Math.sin(an) * l], [mx + Math.cos(an) * l, my + Math.sin(an) * l]];
    });
    const n = lineas.map((l, i) => cruce(...lineas[(i + 3) % 4], ...l));
    // Una esquina que se va lejos es una recta mal cogida: se queda la que había
    q = q.map((p, i) => { const z = n[i]; return z && lejos(z, p) < Math.max(12, lejos(q[0], q[2]) * radio * 2.2) ? z : p; });
  }
  return q;
}
