// Lo que se acomoda con la mano: la etiqueta, el sello y el piquete. Se arrastran por el cuerpo y tienen dos asas, una para girar y otra para el tamaño.
// Las asas se ponen en píxeles, no en milímetros: un piquete de 6 mm se puede agarrar con el dedo a cualquier acercamiento.
import type { Trazo } from "./datos";
import { alTrazo, centroDe, distancia, gira, letra, marco, ponerEn, vuelta, type P } from "./trazos";

export const esMarca = (e: Trazo) => e.t === "nota" || e.t === "sello" || e.f === "piquete";
const r1 = (n: number) => Math.round(n * 10) / 10, grados = (x: number, y: number) => (Math.atan2(y, x) * 180) / Math.PI;
export const medioDe = (e: Trazo): P => (e.f === "piquete" ? [(e.p[0] + e.p[2]) / 2, (e.p[1] + e.p[3]) / 2] : centroDe(e));
export const anguloDe = (e: Trazo) => (e.f === "piquete" ? vuelta(grados(e.p[2] - e.p[0], e.p[3] - e.p[1])) : e.a ?? 0);
/** El tamaño que se escribe: el largo de un piquete, el ancho de un sello, el alto de la letra de una nota. */
export const tamanoDe = (e: Trazo) => (e.f === "piquete" ? Math.hypot(e.p[2] - e.p[0], e.p[3] - e.p[1]) : e.t === "sello" ? e.p[2] : letra(e));
const TOPES = { piquete: [2, 200], sello: [5, 1500], nota: [3, 40] } as const;
const topeDe = (e: Trazo) => TOPES[e.f === "piquete" ? "piquete" : e.t === "sello" ? "sello" : "nota"];

const rayita = (e: Trazo, [x, y]: P, a: number, l: number): Trazo => { const r = (a * Math.PI) / 180, u = (Math.cos(r) * l) / 2, v = (Math.sin(r) * l) / 2; return { ...e, p: [x - u, y - v, x + u, y + v].map(r1) }; };
/** La misma marca, en el mismo sitio, con otro giro. */
export const girarA = (e: Trazo, a: number): Trazo => (e.f === "piquete" ? rayita(e, medioDe(e), a, tamanoDe(e)) : ponerEn(e, centroDe(e), a));
/** La misma marca, en el mismo sitio, de otro tamaño. */
export function conTamano(e: Trazo, mm: number): Trazo {
  const [min, max] = topeDe(e), v = r1(Math.min(max, Math.max(min, mm))), c = medioDe(e);
  if (e.f === "piquete") return rayita(e, c, anguloDe(e), v);
  return ponerEn(e.t === "sello" ? { ...e, p: [0, 0, v, (v * e.p[3]) / e.p[2]] } : { ...e, z: v }, c);
}

/** giro y tam: dónde se agarra. de: el punto de la marca del que sale el asa de girar. */
export type Asas = { centro: P; marco: P[]; giro: P; de: P; tam: P };
/** Las asas de una marca, a k píxeles por milímetro. alReves: la de girar sale por debajo, para cuando arriba se sale de la vista. */
export function asasDeMarca(e: Trazo, k: number, alReves = false): Asas {
  const c = medioDe(e), a = anguloDe(e), va = (x: number, y: number) => gira([c[0] + x, c[1] + y], c, a), s = alReves ? -1 : 1;
  if (e.f === "piquete") { const m = tamanoDe(e) / 2, l = Math.max(m + 28 / k, 42 / k); return { centro: c, marco: [], giro: va(l * s, 0), de: va(m * s, 0), tam: va(-l * s, 0) }; }
  const q = marco(e), w = (q[2] - q[0]) / 2 + 4 / k, h = (q[3] - q[1]) / 2 + 4 / k, f = Math.max(1, 40 / k / Math.hypot(w, h));
  return { centro: c, marco: [va(-w, -h), va(w, -h), va(w, h), va(-w, h)], giro: va(0, -s * Math.max(h + 30 / k, 42 / k)), de: va(0, -s * h), tam: va(w * f, h * f) };
}

/** Hacia dónde queda al llevar el asa de girar a m. Cerca de una posición derecha, o de quedar a escuadra con el borde, se acomoda sola. */
export function giroHacia(e: Trazo, m: P, alReves: boolean, borde: number | null = null): number {
  const c = medioDe(e), a = grados(m[0] - c[0], m[1] - c[1]) + (e.f === "piquete" ? 0 : 90) + (alReves ? 180 : 0);
  if (borde !== null) for (const b of [borde, borde + 180]) if (Math.abs(vuelta(a - b)) < 6) return vuelta(b);
  const cerca = Math.round(a / 15) * 15;
  return Math.abs(a - cerca) < (cerca % 90 ? 2.5 : 5) ? vuelta(cerca) : vuelta(a);
}
/** El tamaño al llevar el asa de m0 a m. */
export function tamanoHacia(e: Trazo, m0: P, m: P): number {
  const c = medioDe(e);
  if (e.f !== "piquete") return tamanoDe(e) * (Math.hypot(m[0] - c[0], m[1] - c[1]) / (Math.hypot(m0[0] - c[0], m0[1] - c[1]) || 1));
  const l = Math.hypot(m0[0] - c[0], m0[1] - c[1]) || 1;
  return tamanoDe(e) + ((m[0] - m0[0]) * (m0[0] - c[0]) + (m[1] - m0[1]) * (m0[1] - c[1])) / l;
}

/** El borde más cercano a m, sin contar marcas ni fotos: el punto y hacia dónde va la escuadra ahí, en grados. */
export function bordeCerca(els: Trazo[], m: P, radio: number): { p: P; a: number } | null {
  let cual: Trazo | null = null, min = radio;
  for (const x of els) if (!x.f && x.t !== "foto" && x.t !== "nota" && x.t !== "sello") { const d = distancia({ ...x, m: 0 }, m); if (d <= min) { min = d; cual = x; } }
  if (!cual) return null;
  const { p, n } = alTrazo(cual, m);
  return { p, a: grados(n[0], n[1]) };
}
/** Un piquete llevado a m. Cerca de un borde se monta en él con la inclinación que traía; lejos, va suelto. */
export function deslizar(e: Trazo, m: P, els: Trazo[], k: number): Trazo {
  const antes = bordeCerca(els, medioDe(e), 2), ahora = bordeCerca(els, m, 24 / k), l = tamanoDe(e);
  return ahora ? rayita(e, ahora.p, ahora.a + (antes ? anguloDe(e) - antes.a : 0), l) : rayita(e, m, anguloDe(e), l);
}
