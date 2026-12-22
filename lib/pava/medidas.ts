// Medidas del taller de moldes: límites y validación. Sin nada de servidor, lo usan el panel y las acciones.
import { BASE, type Params } from "./motor";

export type Version = { id: string; nombre: string; nota: string; fecha: string; p: Params };

/** Límites de cada medida: los mismos que usan los controles. [mínimo, máximo, paso] */
export const LIMITES: Record<keyof Params, [number, number, number]> = {
  cabeza: [52, 64, 0.5], holgura: [1.5, 1.5, 0.5], ovalo: [0.83, 0.83, 0.01], copaMin: [6, 12, 0.1], copaMax: [7, 14, 0.1], copaDir: [215, 215, 1],
  conicidad: [0, 14, 0.5], alaMin: [3, 9, 0.1], alaMax: [7, 18, 0.1], curva: [0.8, 2.6, 0.1], caida: [10, 50, 1], corte: [270, 350, 1],
  traslape: [2, 8, 0.1], avance: [0, 8, 0.1], sesgoCopa: [0, 8, 0.1], paso: [0.5, 1.2, 0.05], borde: [0.5, 0.5, 0.1], costura: [1, 1, 0.1],
};

export function medidasValidas(v: unknown): Params {
  const x = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, p = { ...BASE };
  for (const k of Object.keys(BASE) as (keyof Params)[]) {
    const n = Number(x[k]), [min, max] = LIMITES[k];
    if (Number.isFinite(n)) p[k] = Math.min(max, Math.max(min, n));
  }
  p.copaMax = Math.max(p.copaMax, p.copaMin);
  p.alaMax = Math.max(p.alaMax, p.alaMin + 1);
  return p;
}

const txt = (v: unknown, max: number) => (typeof v === "string" ? v : "").trim().slice(0, max);

export function versionesValidas(v: unknown): Version[] {
  return (Array.isArray(v) ? v : [])
    .map((x): Version | null => {
      const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, nombre = txt(o.nombre, 40);
      return nombre ? { id: txt(o.id, 40) || String(Date.now()), nombre, nota: txt(o.nota, 200), fecha: txt(o.fecha, 40), p: medidasValidas(o.p) } : null;
    })
    .filter((x): x is Version => x !== null)
    .slice(0, 40);
}
