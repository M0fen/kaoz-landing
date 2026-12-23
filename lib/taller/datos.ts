// Datos del taller: perfiles de medidas, moldes guardados y dibujos de la mesa. Tipos y validación, sin servidor.
import { adult } from "@freesewing/models";
import catalogo from "./catalogo.json";

export type Opcion = { k: string; es: string; g: string; t: "pct" | "deg" | "num" | "si" | "lista"; d: number | boolean | string; min?: number; max?: number; v?: [string, string][] };
export type Diseno = { id: string; exporta: string; nombre: string; nota: string; grupo: string; medidas: string[]; opciones: Opcion[] };
export const DISENOS = catalogo.disenos as Diseno[];
export const MEDIDAS = catalogo.medidas as Record<string, string>;
export const GRUPOS = ["Bases", "Arriba", "Abajo", "Accesorios"];

type Cuerpo = Record<string, number>;
const cuerpos = adult as unknown as { cisFemale: Record<string, Cuerpo>; cisMale: Record<string, Cuerpo> };
export const TALLAS: { id: string; nombre: string; m: Cuerpo }[] = [
  ...Object.entries(cuerpos.cisFemale).map(([t, m]) => ({ id: `f${t}`, nombre: `Mujer talla ${t}, busto ${Math.round(m.chest / 10)} cm`, m })),
  ...Object.entries(cuerpos.cisMale).map(([t, m]) => ({ id: `m${t}`, nombre: `Hombre talla ${t}, pecho ${Math.round(m.chest / 10)} cm`, m })),
];
export const talla = (id: string) => TALLAS.find((t) => t.id === id) ?? TALLAS[4];

export type Perfil = { id: string; nombre: string; base: string; m: Cuerpo };
export type Guardado = { id: string; nombre: string; diseno: string; perfil: string; o: Record<string, number | boolean | string>; sa: number; fecha: string };
export type Ficha = { id: string; nombre: string; fecha: string };
/** Una pieza que ella guarda para reusar (un cuello, un bolsillo): la pieza con lo que tiene adentro. */
export type PiezaGuardada = { id: string; nombre: string; els: Trazo[] };
export type Doc = { perfiles: Perfil[]; disenos: Guardado[]; dibujos: Ficha[]; biblioteca: PiezaGuardada[] };
export const DOC_VACIO: Doc = { perfiles: [], disenos: [], dibujos: [], biblioteca: [] };

/** Medidas completas (mm) de un perfil o de una talla estándar. */
export function medidasDe(doc: Doc, quien: string): { nombre: string; m: Cuerpo } {
  const p = doc.perfiles.find((x) => x.id === quien);
  if (p) return { nombre: p.nombre, m: { ...talla(p.base).m, ...p.m } };
  const t = talla(quien);
  return { nombre: t.nombre.split(",")[0], m: t.m };
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const txt = (v: unknown, max: number) => (typeof v === "string" ? v : "").trim().slice(0, max);
const id = (v: unknown) => txt(v, 40).replace(/[^\w-]/g, "") || String(Date.now());
const lista = (v: unknown) => (Array.isArray(v) ? v : []);

export function docValido(v: unknown): Doc {
  const x = obj(v);
  return {
    perfiles: lista(x.perfiles).slice(0, 80).map((p) => {
      const o = obj(p), m: Cuerpo = {};
      for (const [k, n] of Object.entries(obj(o.m))) if (k in MEDIDAS && Number.isFinite(Number(n)) && Number(n) > 0 && Number(n) < 3000) m[k] = Number(n);
      return { id: id(o.id), nombre: txt(o.nombre, 40) || "Sin nombre", base: talla(txt(o.base, 6)).id, m };
    }),
    disenos: lista(x.disenos).slice(0, 80).map((g) => {
      const o = obj(g), op: Guardado["o"] = {};
      for (const [k, n] of Object.entries(obj(o.o))) if (/^\w{1,40}$/.test(k) && ["number", "boolean", "string"].includes(typeof n)) op[k] = typeof n === "string" ? n.slice(0, 40) : (n as number | boolean);
      return { id: id(o.id), nombre: txt(o.nombre, 40) || "Sin nombre", diseno: txt(o.diseno, 20), perfil: txt(o.perfil, 40), o: op, sa: Math.min(30, Math.max(0, Number(o.sa) || 0)), fecha: txt(o.fecha, 40) };
    }).filter((g) => DISENOS.some((d) => d.id === g.diseno)),
    dibujos: lista(x.dibujos).slice(0, 80).map((d) => ({ id: id(obj(d).id), nombre: txt(obj(d).nombre, 40) || "Sin nombre", fecha: txt(obj(d).fecha, 40) })),
    biblioteca: lista(x.biblioteca).slice(0, 60).map((b) => ({ id: id(obj(b).id), nombre: txt(obj(b).nombre, 40) || "Pieza", els: lista(obj(b).els).slice(0, 300).map(trazoValido).filter((e) => e.t !== "foto" && e.p.length >= 2) })).filter((b) => b.els.length > 0),
  };
}

/** Un molde listo para dibujar o imprimir: SVG en milímetros. */
export type Molde = { nombre: string; svg: string; ancho: number; alto: number };
/** Lo que se dibuja en la mesa. p son coordenadas en mm; en foto y elipse, p = [x, y, ancho, alto]. */
export type Trazo = {
  id: string; t: "trazo" | "linea" | "curva" | "nota" | "pieza" | "elipse" | "foto"; p: number[]; c: string;
  g?: boolean; s?: string; w?: number; m?: number; o?: number; f?: "hilo" | "piquete"; fijo?: boolean;
  /** Alto de la letra de una nota, en mm (5 si no dice). */
  z?: number;
  /** Grupo: los elementos con el mismo k son una sola pieza con sus marcas (así llegan los moldes base al volverse editables). */
  k?: string;
};
/** Ficha técnica de la prenda: se guarda con su dibujo. */
export type FilaFicha = { que: string; cuanto: string; unidad: string; precio: string };
export type FichaDatos = { ref: string; talla: string; descripcion: string; pasos: string; foto: string; filas: FilaFicha[]; mano: string; otros: string; margen: string };
export type Dibujo = { nombre: string; elementos: Trazo[]; base: Molde | null; ficha?: FichaDatos };

export function fichaValida(v: unknown): FichaDatos | undefined {
  const o = obj(v);
  if (!Array.isArray(o.filas)) return undefined;
  const foto = typeof o.foto === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(o.foto) && o.foto.length < 600_000 ? o.foto : "";
  return {
    ref: txt(o.ref, 40), talla: txt(o.talla, 20), descripcion: txt(o.descripcion, 600), pasos: txt(o.pasos, 2500), foto, mano: txt(o.mano, 14), otros: txt(o.otros, 14), margen: txt(o.margen, 6),
    filas: o.filas.slice(0, 40).map((f) => ({ que: txt(obj(f).que, 60), cuanto: txt(obj(f).cuanto, 10), unidad: txt(obj(f).unidad, 6) || "und", precio: txt(obj(f).precio, 14) })),
  };
}

function trazoValido(e: unknown): Trazo {
  const o = obj(e), t = (["trazo", "linea", "curva", "nota", "pieza", "elipse", "foto"] as const).find((k) => k === o.t) ?? "trazo";
  const foto = t === "foto" && typeof o.s === "string" && /^data:image\/(jpeg|png|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(o.s) && o.s.length < 1_600_000 ? o.s : "";
  const n = (v: unknown, min: number, max: number) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : undefined);
  return {
    id: id(o.id), t, p: lista(o.p).slice(0, 6000).map((v) => Math.round(Number(v) * 10) / 10).filter(Number.isFinite), c: /^#[0-9a-f]{6}$/i.test(String(o.c)) ? String(o.c) : "#111111",
    ...(o.g === true ? { g: true } : {}), ...(t === "nota" ? { s: txt(o.s, 300), ...(n(o.z, 3, 40) ? { z: n(o.z, 3, 40) } : {}) } : {}), ...(foto ? { s: foto } : {}), ...(o.fijo === true ? { fijo: true } : {}), ...(typeof o.k === "string" && /^[\w-]{1,24}$/.test(o.k) ? { k: o.k } : {}),
    ...(o.f === "hilo" || o.f === "piquete" ? { f: o.f } : {}), ...(n(o.w, 1, 3) ? { w: n(o.w, 1, 3) } : {}), ...(n(o.m, 0, 40) ? { m: n(o.m, 0, 40) } : {}), ...(n(o.o, 0.1, 1) !== undefined && t === "foto" ? { o: n(o.o, 0.1, 1) } : {}),
  };
}

export function dibujoValido(v: unknown): Dibujo {
  const x = obj(v), b = obj(x.base), svg = typeof b.svg === "string" ? b.svg : "";
  const ficha = fichaValida(x.ficha);
  return {
    ...(ficha ? { ficha } : {}),
    nombre: txt(x.nombre, 40) || "Sin nombre",
    elementos: lista(x.elementos).slice(0, 4000).map(trazoValido).filter((e) => e.p.length >= 2 && (e.t !== "foto" || (e.s && e.p.length === 4))),
    base: svg && svg.length < 3_000_000 && !/<script|\son\w+=|javascript:/i.test(svg) ? { nombre: txt(b.nombre, 80), svg, ancho: Number(b.ancho) || 1000, alto: Number(b.alto) || 1000 } : null,
  };
}
