// Geometría de la mesa de dibujo. Todo en milímetros.
import type { Molde, Trazo } from "./datos";

export type P = [number, number];
const d2 = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Puntos por los que pasa el trazo (las curvas se muestrean). */
export function puntos(e: Trazo): P[] {
  const p = e.p;
  if (e.t === "curva" && p.length >= 6) {
    const c: P = [2 * p[2] - (p[0] + p[4]) / 2, 2 * p[3] - (p[1] + p[5]) / 2], out: P[] = [];
    for (let i = 0; i <= 32; i++) { const t = i / 32, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * c[0] + t * t * p[4], u * u * p[1] + 2 * u * t * c[1] + t * t * p[5]]); }
    return out;
  }
  const out: P[] = [];
  for (let i = 0; i + 1 < p.length; i += 2) out.push([p[i], p[i + 1]]);
  return out;
}

export function camino(e: Trazo): string {
  const p = e.p, f = (n: number) => n.toFixed(1);
  if (e.t === "curva" && p.length >= 6) return `M${f(p[0])} ${f(p[1])}Q${f(2 * p[2] - (p[0] + p[4]) / 2)} ${f(2 * p[3] - (p[1] + p[5]) / 2)} ${f(p[4])} ${f(p[5])}`;
  const q = puntos(e);
  if (q.length < 3 || e.t === "linea") return `M${q.map((a) => `${f(a[0])} ${f(a[1])}`).join("L")}`;
  // Trazo a mano: curvas suaves por los puntos medios
  let d = `M${f(q[0][0])} ${f(q[0][1])}`;
  for (let i = 1; i < q.length - 1; i++) d += `Q${f(q[i][0])} ${f(q[i][1])} ${f((q[i][0] + q[i + 1][0]) / 2)} ${f((q[i][1] + q[i + 1][1]) / 2)}`;
  return `${d}L${f(q[q.length - 1][0])} ${f(q[q.length - 1][1])}`;
}

export const largo = (e: Trazo) => puntos(e).reduce((s, a, i, q) => (i ? s + d2(a, q[i - 1]) : 0), 0);

export function distancia(e: Trazo, m: P): number {
  if (e.t === "nota") return m[0] > e.p[0] - 2 && m[0] < e.p[0] + (e.s?.length ?? 1) * 3 && Math.abs(m[1] - e.p[1] + 2) < 5 ? 0 : 99;
  const q = puntos(e);
  let min = Infinity;
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], l = d2(a, b) || 1, t = Math.max(0, Math.min(1, ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / (l * l)));
    min = Math.min(min, d2(m, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]));
  }
  return q.length === 1 ? d2(m, q[0]) : min;
}

/** Quita puntos de más de un trazo a mano sin cambiarle la forma (Ramer-Douglas-Peucker). */
export function simplificar(q: P[], eps: number): P[] {
  if (q.length < 3) return q;
  const a = q[0], b = q[q.length - 1], l = d2(a, b) || 1;
  let peor = 0, k = 0;
  for (let i = 1; i < q.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - q[i][1]) - (a[0] - q[i][0]) * (b[1] - a[1])) / l;
    if (d > peor) { peor = d; k = i; }
  }
  return peor <= eps ? [a, b] : [...simplificar(q.slice(0, k + 1), eps).slice(0, -1), ...simplificar(q.slice(k), eps)];
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Junta el molde base y lo dibujado en un solo SVG a escala, listo para el PDF. */
export function componer(nombre: string, base: Molde | null, els: Trazo[]): Molde | null {
  let x0 = base ? 0 : Infinity, y0 = base ? 0 : Infinity, x1 = base ? base.ancho : -Infinity, y1 = base ? base.alto : -Infinity;
  for (const e of els) for (const [x, y] of e.t === "nota" ? ([[e.p[0], e.p[1] - 6], [e.p[0] + (e.s?.length ?? 1) * 3, e.p[1] + 2]] as P[]) : puntos(e)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (!Number.isFinite(x0)) return null;
  if (!base || x0 < 0 || y0 < 0 || x1 > base.ancho || y1 > base.alto) { x0 -= 10; y0 -= 10; x1 += 10; y1 += 10; }
  const w = x1 - x0, h = y1 - y0;
  const capa = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${els.map((e) => e.t === "nota"
    ? `<text x="${e.p[0]}" y="${e.p[1]}" font-family="Helvetica, Arial, sans-serif" font-size="5" fill="${e.c}" stroke="none">${esc(e.s ?? "")}</text>`
    : `<path d="${camino(e)}" stroke="${e.c}" stroke-width=".6"${e.g ? ' stroke-dasharray="3 2"' : ""}/>`).join("")}</g>`;
  const raiz = `width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}"`;
  const svg = base
    ? base.svg.replace(/<svg([^>]*?)\swidth="[^"]*"\sheight="[^"]*"([^>]*?)viewBox="[^"]*"/, `<svg$1 ${raiz}$2`).replace(/<\/svg>\s*$/, `${capa}</svg>`)
    : `<svg xmlns="http://www.w3.org/2000/svg" ${raiz}>${capa}</svg>`;
  return { nombre, svg, ancho: w, alto: h };
}
