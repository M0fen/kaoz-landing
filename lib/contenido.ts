// Contenido editable desde /admin. Se guarda como un solo JSON en Upstash Redis (plan gratis,
// conectado desde Vercel > Storage). Si no hay almacenamiento, la página usa estos valores base.
import type { Foto } from "./cromo";

export type Turno = { dia: string; hora: string; que: string };
export type Contenido = {
  tema: string;
  anuncio: { activo: boolean; cuando: string; texto: string };
  horario: Turno[];
  sobre: { texto: string; foto: Foto | null };
  encargos: { texto: string; mensaje: string };
  looks: Foto[];
  actualizado?: string;
};

export const CONTENIDO_BASE: Contenido = {
  tema: "",
  anuncio: { activo: false, cuando: "", texto: "" },
  horario: [],
  sobre: { texto: "", foto: null },
  encargos: {
    texto: "Diseño y confección por encargo. Escríbeme con tu idea, tus medidas y para cuándo la necesitas, y la cortamos juntos.",
    mensaje: "Hola, Doble Eme. Quiero una pieza a la medida.",
  },
  looks: [],
};

const CLAVE = "doble-eme:contenido";

function redis() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export const almacenamientoListo = () => redis() !== null;
export const fotosListas = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export async function leerContenido({ fresco = false } = {}): Promise<Contenido> {
  const r = redis();
  if (!r) return CONTENIDO_BASE;
  try {
    const res = await fetch(`${r.url}/get/${encodeURIComponent(CLAVE)}`, {
      headers: { Authorization: `Bearer ${r.token}` },
      ...(fresco ? { cache: "no-store" as const } : { next: { revalidate: 300, tags: ["contenido"] } }),
    });
    if (!res.ok) return CONTENIDO_BASE;
    const { result } = (await res.json()) as { result: string | null };
    return result ? normalizar(JSON.parse(result)) : CONTENIDO_BASE;
  } catch {
    return CONTENIDO_BASE;
  }
}

export async function guardarContenido(c: Contenido) {
  const r = redis();
  if (!r) throw new Error("Falta conectar el almacenamiento (Upstash Redis) en Vercel.");
  const res = await fetch(`${r.url}/set/${encodeURIComponent(CLAVE)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${r.token}` },
    body: JSON.stringify(c),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("El almacenamiento no respondió. Intenta de nuevo.");
}

/* ── Validación: todo lo que entra o sale pasa por aquí ─────────── */
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const txt = (v: unknown, max: number) => (typeof v === "string" ? v : "").trim().slice(0, max);
const lista = (v: unknown) => (Array.isArray(v) ? v : []);

const FOTO_PERMITIDA = /^(\/(cromo|sitio)\/[\w./-]+|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[\w./%-]+)$/i;

export function fotoValida(v: unknown): Foto | null {
  const f = obj(v);
  const src = txt(f.src, 400);
  const w = Math.round(Number(f.w));
  const h = Math.round(Number(f.h));
  if (!FOTO_PERMITIDA.test(src) || !(w > 0 && h > 0 && w <= 20000 && h <= 20000)) return null;
  return { src, w, h, alt: txt(f.alt, 140) || "Look de Doble Eme" };
}

export function normalizar(v: unknown): Contenido {
  const x = obj(v);
  const anuncio = obj(x.anuncio);
  const sobre = obj(x.sobre);
  const encargos = obj(x.encargos);
  return {
    tema: txt(x.tema, 60),
    anuncio: { activo: anuncio.activo === true, cuando: txt(anuncio.cuando, 60), texto: txt(anuncio.texto, 140) },
    horario: lista(x.horario)
      .slice(0, 14)
      .map((t) => ({ dia: txt(obj(t).dia, 20), hora: txt(obj(t).hora, 24), que: txt(obj(t).que, 30) }))
      .filter((t) => t.dia || t.hora),
    sobre: { texto: txt(sobre.texto, 1500), foto: fotoValida(sobre.foto) },
    encargos: {
      texto: txt(encargos.texto, 400) || CONTENIDO_BASE.encargos.texto,
      mensaje: txt(encargos.mensaje, 200) || CONTENIDO_BASE.encargos.mensaje,
    },
    looks: lista(x.looks)
      .map(fotoValida)
      .filter((f): f is Foto => f !== null)
      .slice(0, 24),
    actualizado: typeof x.actualizado === "string" ? x.actualizado.slice(0, 40) : undefined,
  };
}
