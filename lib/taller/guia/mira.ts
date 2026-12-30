// Lo que está pasando en la mesa, para que la guía lo vea sin meterse en ella.
// La mesa, el plano de corte, la ficha, la impresión y la copia de una prenda publican aquí; la guía escucha y decide si el paso quedó bien.
import type { FichaDatos, Molde, Trazo } from "../datos";
import type { P } from "../trazos";

export type CorteFoto = { ancho: number; precio: number; compra: number; largo: number; n: number; cant: number[]; mano: boolean; agarre: P | null };
export type FichaFoto = { filas: { que: string; cuanto: number; precio: number }[]; mano: number; margen: number; materiales: number; costo: number; precio: number };
/** x y y: lo que escribió de las dos líneas de la prueba. marca y mide: el lado que está comprobando y lo que le dio en el papel. Todo en mm. */
export type ImprimeFoto = { papel: string; hojas: number; corrige: boolean; encoge: number; x: number; y: number; marca: number; mide: number };
/** Copiar una prenda desde una foto. area es la parte de la foto que quedó como prenda; vista y tam dicen dónde se está viendo la foto. */
export type CopiaFoto = { foto: boolean; lista: boolean; hoja: boolean; herr: string; retoques: number; parejo: boolean; mitad: boolean; ancho: number; alto: number; area: number; vista: { x: number; y: number; k: number }; tam: P };
export type MedidasFoto = { pa: number; pl: number; vuelo: number; ta: number; tl: number; mas: number; menos: number; ancla: string };
export type Foto = {
  /** Lo dibujado y en qué paso del historial va. */
  els: Trazo[]; i: number;
  /** El historial: dice si deshacer o rehacer llevan a donde empezó el paso, o si ella ya siguió por otro lado. */
  pila: Trazo[][];
  sel: string; herr: string; tmp: Trazo | null; quieto: boolean; iman: boolean; nombre: string; base: boolean;
  vista: { x: number; y: number; k: number }; tam: P; bordes: { p: P[]; l: number }[]; calib: number | null; menu: boolean; tallas: boolean; ayuda: boolean; medidas: MedidasFoto;
  /** Editando puntos: el que está elegido, y el lado o tramo al que se le está escribiendo la medida (−1, ninguno). */
  punto: number; lado: number;
  corte: CorteFoto | null; ficha: FichaFoto | null; imprime: ImprimeFoto | null; copia: CopiaFoto | null;
  /** Cosas que pasaron y no dejan rastro en el dibujo: deshacer, rehacer, ver todo, guardar, exportar. */
  hitos: Record<string, number>;
  /** ¿Está usando el dedo o el mouse? Cambia lo que dice la guía. */
  tactil: boolean;
  /** Puntos que la guía vuelve magnéticos mientras enseña un gesto. */
  imanes: P[];
  /** Lo que la guía necesita a la vista en este paso: «Ver todo» lo incluye. */
  marco: [number, number, number, number] | null;
};

/** Cómo arranca la mesa en un paso de la guía. */
export type Escena = { els: Trazo[]; base?: Molde | null; sel?: string; herr?: string; iman?: boolean; nombre?: string; ficha?: FichaDatos | null; encuadre?: [number, number, number, number] };

export const MEDIDAS_BASE: MedidasFoto = { pa: 30, pl: 100, vuelo: 100, ta: 10, tl: 5, mas: 2, menos: 1, ancla: "c" };
const VACIA: Foto = {
  els: [], i: 0, pila: [], sel: "", herr: "lapiz", tmp: null, quieto: true, iman: false, nombre: "", base: false, vista: { x: 0, y: 0, k: 1 }, tam: [800, 600], bordes: [], calib: null, menu: false, tallas: false, ayuda: false, punto: -1, lado: -1,
  medidas: MEDIDAS_BASE, corte: null, ficha: null, imprime: null, copia: null, hitos: {}, tactil: false, imanes: [], marco: null,
};

let foto = VACIA;
const oyentes = new Set<() => void>();
const igual = (a: unknown, b: unknown) => Object.is(a, b) || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => Object.is(x, b[i])));

export const mira = {
  ver: () => foto,
  poner(p: Partial<Foto>) {
    const k = Object.keys(p) as (keyof Foto)[];
    if (k.every((x) => igual(foto[x], p[x]))) return;
    foto = { ...foto, ...p };
    oyentes.forEach((f) => f());
  },
  hito(k: string) { mira.poner({ hitos: { ...foto.hitos, [k]: (foto.hitos[k] ?? 0) + 1 } }); },
  oir(f: () => void) { oyentes.add(f); return () => { oyentes.delete(f); }; },
};

/** El imán de la guía: si m queda a menos de px píxeles de un punto que ella está enseñando, cae justo ahí. */
export function guiado(m: P, px: number): P {
  let mejor = m, min = px / foto.vista.k;
  for (const p of foto.imanes) { const d = Math.hypot(p[0] - m[0], p[1] - m[1]); if (d < min) { min = d; mejor = p; } }
  return mejor;
}
