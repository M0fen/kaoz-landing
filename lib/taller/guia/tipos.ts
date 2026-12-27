import type { Trazo } from "../datos";
import type { P } from "../trazos";
import type { Escena, Foto } from "./mira";

/** Un gesto que la guía dibuja sobre la mesa. Puntos en milímetros; en «plano», en píxeles del plano de corte. */
export type Gesto =
  | { t: "toca"; p: P }
  | { t: "arrastra"; de: P; a: P }
  | { t: "traza"; q: P[] }
  | { t: "dedos"; n: 2 | 3; que: "toca" | "abre" }
  | { t: "rueda" }
  | { t: "plano"; de: P; a: P }
  /** Una raya sobre la foto que se está copiando, en píxeles de esa foto. */
  | { t: "foto"; q: P[] };

/** Lo siguiente que hay que hacer, sea cual sea el estado en que esté la mesa. */
export type Pista = {
  /** Qué control señalar (su data-guia). */
  senala?: string;
  escribe?: string;
  /** Opción de una lista: su valor y cómo se lee. */
  elige?: [string, string];
  gesto?: Gesto;
  /** Instrucción corta para este momento, si no basta con la del paso. */
  di?: string;
};
export type Texto = string | ((f: Foto, a: Foto) => string);
export type Opcion = { t: string; bien?: boolean; di?: string };
type Prueba = (f: Foto, a: Foto) => boolean;

/** f es la mesa ahora; a, como estaba al empezar el paso. */
export type Paso = {
  id: string;
  di: Texto;
  /** El porqué, en una línea. */
  nota?: Texto;
  /** Herramienta nueva: la guía la señala de una. Si ya la conoce, espera a que la busque. */
  nueva?: boolean;
  arranque?: () => Escena | Promise<Escena>;
  /** Cómo arranca un reto si llega directo, sin pasar por la lección. */
  desde?: () => Escena | Promise<Escena>;
  encuadre?: (f: Foto) => [number, number, number, number];
  /** Figura de referencia en punteado y puntos numerados sobre la mesa. */
  modelo?: Trazo[];
  puntos?: P[];
  imanes?: (f: Foto, a: Foto) => P[];
  pista: (f: Foto, a: Foto) => Pista;
  listo: Prueba;
  /** Milisegundos que debe aguantar bien antes de darlo por hecho (cuando escribe). */
  calma?: number;
  bien: Texto;
  /** Un error reconocido, dicho con el arreglo. */
  error?: (f: Foto, a: Foto) => string | null;
  reto?: boolean;
  criterios?: [string, Prueba][];
  pregunta?: (f: Foto, a: Foto) => Opcion[];
  /** Pasa dentro del plano de corte, de la ficha, de la pantalla de imprimir o de la de copiar una prenda. */
  en?: "corte" | "ficha" | "imprime" | "copia";
  /** Un reto que empieza en la mesa, pasa por la pantalla de copiar y termina en la mesa. */
  copia?: boolean;
  /** En este paso es normal deshacer, quitar piezas o cambiarles la forma. */
  deshace?: boolean;
  quita?: boolean;
  /** true: de una sola operación. «varias»: el paso acepta formas intermedias y las revisa él mismo. */
  moldea?: boolean | "varias";
  /** En este paso la foto cambia de tamaño. */
  escala?: boolean;
  /** En este paso salen piezas nuevas; en los demás, una pieza de más se quita. */
  nace?: boolean;
};
export type Leccion = {
  id: string; titulo: string; que: string;
  /** Lo que queda sabiendo hacer. */
  sabes: string[];
  pasos: Paso[];
  dibujo: () => Trazo[];
  extra?: boolean;
};
