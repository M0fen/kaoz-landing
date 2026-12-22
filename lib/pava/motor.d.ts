export type Params = {
  cabeza: number; holgura: number; ovalo: number; copaMin: number; copaMax: number; copaDir: number; conicidad: number;
  alaMin: number; alaMax: number; curva: number; caida: number; corte: number; traslape: number; avance: number;
  sesgoCopa: number; paso: number; borde: number; costura: number;
};
export type P2 = [number, number];
export type P3 = [number, number, number];
export const BASE: Params;
export function largo(pts: number[][]): number;
export type Pava = {
  P: Params; C: number; a: number; b: number; uc: number; ini: number; fin: number; finOut: number; wFin: number;
  uDe(grados: number): number;
  linea(u: number): { c: P2; n: P2; k: number };
  ancho(u: number): number;
  alto(u: number): number;
  filoU(v: number): number;
  ala2(u: number, v: number): P2;
  ala3(u: number, v: number, sube?: number): P3;
  copa2(u: number, v: number): P2;
  copa3(u: number, v: number): P3;
  plato2(p: P3): P2;
  plato3(u: number, r: number): P3;
  corteCopa(vuelta: number, q: number): P2;
  marcas: [string, number][];
  pesp: P2[];
  piezas: { plato: { borde: P2[][]; marcas: { l: string; p: P2 }[] }; cuerpo: { borde: P2[][] }; ala: { borde: P2[][] } };
  medidas: Record<string, number>;
};
export function construir(opciones?: Partial<Params>): Pava;
