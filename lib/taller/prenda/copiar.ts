// De la foto de una prenda a su contorno en milímetros. Todo pasa en el aparato de ella: la foto no sale de ahí.
import type { P } from "../trazos";
import { aclarar, afinarBorde, curvas, distancias, escalar, extender, nitidez, porColor, silueta, type Campo, type Pintado } from "./borde";
import { aplicar, aTamano, homografia, inversa, por, proporcion, reducir, type Img, type M3 } from "./hoja";

export const HOJAS: Record<string, [number, number]> = { carta: [215.9, 279.4], a4: [210, 297], oficio: [215.9, 330.2] };
export const LADO_MODELO = 320;
/** Qué papel es, por su forma. fuera dice cuánto se aparta de él: con más de un 4 %, la hoja está doblada, tapada o es otra cosa. */
export function papelPorForma(hoja: P[], im: { w: number; h: number }): { cual: string; fuera: number } {
  const r = proporcion(hoja, im.w, im.h), lejos = (k: string) => Math.abs(Math.log(r / (HOJAS[k][1] / HOJAS[k][0]))), cual = Object.keys(HOJAS).sort((a, b) => lejos(a) - lejos(b))[0];
  return { cual, fuera: lejos(cual) };
}

/** mascara es la silueta que se va corrigiendo, más pequeña que la foto; borde, el contorno exacto en píxeles de la foto. */
export type Copia = { im: Img; chica: Img; campo: Campo; mascara: Campo; pintado: Pintado; borde: P[]; nitido: number };

/** Lo que mira el modelo: la foto pequeña, con la hoja tapada del color del piso para que no la tome por prenda. */
export function paraElModelo(im: Img, hoja: P[] | null): Img {
  const p = aTamano(im, LADO_MODELO, LADO_MODELO);
  if (!hoja) return p;
  const q = hoja.map(([x, y]): P => [(x * p.w) / im.w, (y * p.h) / im.h]), cx = q.reduce((s, v) => s + v[0], 0) / 4, cy = q.reduce((s, v) => s + v[1], 0) / 4, a = q.map(([x, y]): P => [cx + (x - cx) * 1.07, cy + (y - cy) * 1.07]), b = q.map(([x, y]): P => [cx + (x - cx) * 1.3, cy + (y - cy) * 1.3]);
  const en = (z: P[], x: number, y: number) => { let d = false; for (let i = 0, j = 3; i < 4; j = i++) if (z[i][1] > y !== z[j][1] > y && x < ((z[j][0] - z[i][0]) * (y - z[i][1])) / (z[j][1] - z[i][1]) + z[i][0]) d = !d; return d; }, c: number[][] = [[], [], []], tapa: number[] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const o = (y * p.w + x) * 4; if (en(a, x, y)) tapa.push(o); else if (en(b, x, y)) for (let k = 0; k < 3; k++) c[k].push(p.d[o + k]); }
  if (!c[0].length) return p;
  const m = c.map((v) => v.sort((u, w) => u - w)[v.length >> 1]);
  for (const o of tapa) for (let k = 0; k < 3; k++) p.d[o + k] = m[k];
  return p;
}

const alBorde = (c: Omit<Copia, "borde" | "nitido">): Copia | null => {
  const f = c.im.w / c.mascara.w, q = curvas(c.mascara)[0];
  if (!q) return null;
  const borde = afinarBorde(c.im, q.map(([x, y]): P => [(x + 0.5) * f - 0.5, (y + 0.5) * f - 0.5]), Math.max(5.5, (2.6 * c.im.w) / LADO_MODELO), c.mascara, c.pintado);
  return borde.length < 20 ? null : { ...c, borde, nitido: nitidez(c.im, borde) };
};

/**
 * El borde exacto de la prenda, con lo que vio el modelo. Si el modelo no pudo abrir (visto vacío), se parte de los colores;
 * y si ni así se distingue, de un óvalo en el centro: siempre queda algo que ella pueda corregir con una raya.
 */
export function copiar(im: Img, visto: Campo | null, hoja: P[] | null): Copia {
  // Una foto pequeña no se achica más: ahí cada píxel ya es medio centímetro de tela
  const chica = reducir(im, Math.max(480, Math.round(Math.max(im.w, im.h) / 4))), { w, h } = chica, nada: Pintado = { w, h, m: new Uint8Array(w * h) };
  // La hoja no es prenda, aunque la prenda sea blanca
  const sinHoja = (c: Campo): Campo => { if (hoja) { const M = homografia(hoja, [[0, 0], [1, 0], [1, 1], [0, 1]]), f = im.w / w; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [u, v] = aplicar(M, [(x + 0.5) * f, (y + 0.5) * f]); if (u > -0.03 && u < 1.03 && v > -0.03 && v < 1.03) c.v[y * w + x] = 0; } } return c; };
  const desde = (c: Campo) => { const campo = sinHoja(c), mascara = silueta(campo); let a = 0; for (const v of mascara.v) a += v; return a > w * h * 0.012 && a < w * h * 0.93 ? alBorde({ im, chica, campo, mascara, pintado: nada }) : null; };
  const ovalo = (): Campo => { const v = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v[y * w + x] = ((x / w - 0.5) / 0.26) ** 2 + ((y / h - 0.5) / 0.36) ** 2 < 1 ? 1 : 0; return { w, h, v }; };
  return (visto && desde(aclarar(escalar(visto, w, h), chica))) || desde(porColor(chica)) || desde(ovalo()) || { im, chica, campo: ovalo(), mascara: ovalo(), pintado: nada, borde: curvas(ovalo())[0].map(([x, y]): P => [(x * im.w) / w, (y * im.h) / h]), nitido: 0 };
}

/** Una raya de ella: agrega o quita. raya y radio van en píxeles de la foto. */
export function retocar(c: Copia, raya: P[], radio: number, clase: 1 | 2): Copia {
  const { w, h } = c.mascara, f = w / c.im.w, r = Math.max(1.2, radio * f), marca = new Uint8Array(w * h);
  const punto = (x: number, y: number) => { for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(h - 1, Math.ceil(y + r)); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(w - 1, Math.ceil(x + r)); i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r) marca[j * w + i] = 1; };
  raya.forEach((p, i) => { const a = raya[Math.max(0, i - 1)], n = Math.max(1, Math.ceil((Math.hypot(p[0] - a[0], p[1] - a[1]) * f) / (r * 0.5))); for (let k = 1; k <= n; k++) punto((a[0] + ((p[0] - a[0]) * k) / n) * f, (a[1] + ((p[1] - a[1]) * k) / n) * f); });
  const { firme, cambia } = extender(c.mascara, c.chica, marca, clase), v = Float32Array.from(c.mascara.v), m = Uint8Array.from(c.pintado.m);
  for (let i = 0; i < v.length; i++) { if (cambia[i]) { v[i] = clase === 1 ? 1 : 0; m[i] = 0; } if (firme[i]) m[i] = clase; }
  if (clase === 1) {
    // Un pedazo agregado que no toca la prenda se perdería al quedarse con la mancha mayor: se le tiende un puente hasta ella
    const antes = Uint8Array.from(c.mascara.v, (x) => (x >= 0.5 ? 1 : 0)), d = distancias(antes, w, h);
    let i0 = -1;
    for (let i = 0; i < d.length; i++) if (cambia[i] && (i0 < 0 || d[i] < d[i0])) i0 = i;
    if (i0 >= 0 && d[i0] > 1) {
      const x = i0 % w, y = (i0 - x) / w, R = Math.ceil(Math.sqrt(d[i0])) + 1;
      let bx = x, by = y, min = Infinity;
      for (let j = Math.max(0, y - R); j <= Math.min(h - 1, y + R); j++) for (let i = Math.max(0, x - R); i <= Math.min(w - 1, x + R); i++) if (antes[j * w + i]) { const e = (i - x) ** 2 + (j - y) ** 2; if (e < min) { min = e; bx = i; by = j; } }
      marca.fill(0);
      for (let k = 0, n = Math.max(1, Math.ceil(Math.sqrt(min))); k <= n; k++) punto(x + ((bx - x) * k) / n, y + ((by - y) * k) / n);
      for (let i = 0; i < v.length; i++) if (marca[i]) { v[i] = 1; m[i] = 1; }
    }
  }
  return alBorde({ ...c, mascara: silueta({ w, h, v }), pintado: { w, h, m } }) ?? c;
}

/** Cómo se pasa de la foto a milímetros: por la hoja si la hay; si no, como si la prenda midiera 70 cm de alto, hasta que ella diga cuánto mide. */
export function aMilimetros(hoja: P[] | null, papel: [number, number], borde: P[]): M3 {
  const xs = borde.map((p) => p[0]), ys = borde.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), centro: P = [(Math.min(...xs) + Math.max(...xs)) / 2, (y0 + y1) / 2], k = 700 / Math.max(20, y1 - y0);
  if (!hoja) return [k, 0, 0, 0, k, 0, 0, 0, 1];
  const M = homografia(hoja, [[0, 0], [papel[0], 0], papel, [0, papel[1]]]), a = aplicar(M, centro), b = aplicar(M, [centro[0], centro[1] - 40]), g = Math.atan2(b[0] - a[0], -(b[1] - a[1])), c = Math.cos(g), s = Math.sin(g);
  // Lo que en la foto apunta hacia arriba, arriba queda
  return por([c, s, 0, -s, c, 0, 0, 0, 1], M);
}

/** La prenda sin fondo y sin perspectiva, a escala: cada píxel es un pedazo fijo de milímetro. aFoto lleva de la pieza a la foto. */
export function recortada(c: Copia, aFoto: M3, caja: [number, number, number, number], porMm: number, fondo: [number, number, number, number]): Img {
  const w = Math.max(1, Math.round((caja[2] - caja[0]) * porMm)), h = Math.max(1, Math.round((caja[3] - caja[1]) * porMm)), d = new Uint8ClampedArray(w * h * 4), { im } = c, inv = inversa(aFoto), q = c.borde.map((p) => aplicar(inv, p)), n = q.length;
  for (let y = 0; y < h; y++) {
    // Tres renglones por píxel para que la orilla quede suave
    const cubre = new Float32Array(w + 1);
    for (const e of [1 / 6, 0.5, 5 / 6]) {
      const Y = caja[1] + (y + e) / porMm, cortes: number[] = [];
      for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; if (a[1] > Y !== b[1] > Y) cortes.push((a[0] + ((Y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]) - caja[0]) * porMm); }
      cortes.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cortes.length; k += 2) { const u = Math.max(0, cortes[k]), v = Math.min(w, cortes[k + 1]); for (let x = Math.floor(u); x < v; x++) cubre[x] += (Math.min(v, x + 1) - Math.max(u, x)) / 3; }
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, a = Math.min(1, cubre[x]);
      if (a < 0.004) { for (let k = 0; k < 4; k++) d[o + k] = fondo[k]; continue; }
      const [X, Y] = aplicar(aFoto, [caja[0] + (x + 0.5) / porMm, caja[1] + (y + 0.5) / porMm]), px = Math.min(im.w - 1.001, Math.max(0, X)), py = Math.min(im.h - 1.001, Math.max(0, Y)), i = px | 0, j = py | 0, u = px - i, v = py - j, s = (j * im.w + i) * 4, t = s + im.w * 4;
      for (let k = 0; k < 3; k++) { const z = (im.d[s + k] * (1 - u) + im.d[s + 4 + k] * u) * (1 - v) + (im.d[t + k] * (1 - u) + im.d[t + 4 + k] * u) * v; d[o + k] = fondo[3] ? z * a + fondo[k] * (1 - a) : z; }
      d[o + 3] = fondo[3] ? 255 : a * 255;
    }
  }
  return { w, h, d };
}
