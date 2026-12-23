// Por dónde va Eme en el curso. Se guarda en su dispositivo: si alguien más prueba el taller en otro, no le marca nada a ella.
import { useSyncExternalStore } from "react";
import type { Trazo } from "../datos";

const LLAVE = "doble-eme:curso";
/** Días entre repasos: cada vez que sale bien, el siguiente queda más lejos. */
const DIAS = [1, 3, 7, 21];

export type Curso = {
  /** Lección terminada y cuándo. */
  hechas: Record<string, number>;
  /** Lección a medias: en qué paso iba y cómo tenía la mesa. */
  enCurso: { id: string; paso: number; els: Trazo[]; nombre?: string } | null;
  /** Herramientas que la guía ya le mostró: la próxima vez no las señala de una. */
  vistas: string[];
  repaso: { nivel: number; toca: number } | null;
  /** Ejercicio de repaso y cuándo lo hizo por última vez, para ir rotando. */
  ejercicios: Record<string, number>;
  sinOferta: boolean;
};
const VACIO: Curso = { hechas: {}, enCurso: null, vistas: [], repaso: null, ejercicios: {}, sinOferta: false };

let cache = VACIO, texto: string | null = null;
const oyentes = new Set<() => void>();

function leer(): Curso {
  try {
    const t = localStorage.getItem(LLAVE);
    if (t === texto) return cache;
    texto = t;
    const d = JSON.parse(t ?? "null") as Partial<Curso> | null;
    cache = d && typeof d === "object" ? { ...VACIO, ...d } : VACIO;
  } catch {}
  return cache;
}
function poner(c: Partial<Curso>) {
  const nuevo = { ...leer(), ...c };
  try { localStorage.setItem(LLAVE, JSON.stringify(nuevo)); } catch { cache = nuevo; }
  oyentes.forEach((f) => f());
}
function oir(f: () => void) {
  oyentes.add(f);
  window.addEventListener("storage", f);
  return () => { oyentes.delete(f); window.removeEventListener("storage", f); };
}

/** Las cuatro de la mañana de aquí a tantos días: «mañana» es al levantarse, no 24 horas después. */
const enDias = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(4, 0, 0, 0); return d.getTime(); };

export const curso = {
  ver: leer,
  terminar(id: string) { const c = leer(); poner({ hechas: { ...c.hechas, [id]: Date.now() }, enCurso: c.enCurso?.id === id ? null : c.enCurso, repaso: c.repaso ?? { nivel: 0, toca: enDias(DIAS[0]) } }); },
  /** Si lo hizo sin pistas, el siguiente repaso queda más lejos; si no, vuelve pronto. */
  repasado(ids: string[], sola: boolean) { const c = leer(), nivel = sola ? Math.min(DIAS.length - 1, (c.repaso?.nivel ?? 0) + 1) : 0, t = Date.now(); poner({ repaso: { nivel, toca: enDias(DIAS[nivel]) }, ejercicios: { ...c.ejercicios, ...Object.fromEntries(ids.map((x) => [x, t])) } }); },
  va(id: string, paso: number, els: Trazo[], nombre: string) { poner({ enCurso: { id, paso, els, nombre } }); },
  vista(clave: string) { const c = leer(); if (!c.vistas.includes(clave)) poner({ vistas: [...c.vistas, clave] }); },
  sinOferta() { poner({ sinOferta: true }); },
  borrar() { try { localStorage.removeItem(LLAVE); } catch {} texto = null; cache = VACIO; oyentes.forEach((f) => f()); },
};

const enServidor = () => VACIO;
export const useCurso = () => useSyncExternalStore(oir, leer, enServidor);

const cadaRato = (f: () => void) => { const t = setInterval(f, 60_000); return () => clearInterval(t); };
/** ¿Ya toca repasar? */
export function useTocaRepaso(): boolean {
  const { repaso } = useCurso(), minuto = useSyncExternalStore(cadaRato, () => Math.floor(Date.now() / 60_000), () => 0);
  return Boolean(repaso && minuto && (minuto + 1) * 60_000 > repaso.toca);
}
