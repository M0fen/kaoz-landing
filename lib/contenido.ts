// Contenido editable desde /admin. Se guarda como un solo JSON en Vercel Blob (el mismo almacenamiento
// de las fotos) o, si está conectado, en Upstash Redis. Sin almacenamiento, la página usa estos valores base.
import { BlobNotFoundError, head, put } from "@vercel/blob";
import { unstable_cache } from "next/cache";
import type { Foto } from "./cromo";

export type Turno = { dia: string; hora: string; que: string };
/** Tarjeta que el panel manda al overlay por unos segundos. */
export type Pantalla = { id: string; tipo: "redes" | "encargos" | "horario" | "pieza" | "mensaje"; pieza?: number; texto?: string; hasta: string };
export type Pieza = { foto: Foto; nombre: string; precio: number; nota: string; agotada: boolean };
export type Contenido = {
  tema: string;
  anuncio: { activo: boolean; cuando: string; texto: string };
  horario: Turno[];
  sobre: { texto: string; foto: Foto | null };
  encargos: { texto: string; mensaje: string };
  looks: Foto[];
  /** Hasta tres fotos de la portada (de ella o de sus prendas). Vacío = las de base. */
  portada: Foto[];
  /** Piezas en venta: se piden por WhatsApp. */
  piezas: Pieza[];
  /** «Estoy en vivo» manual: fecha ISO hasta la que la página la muestra en vivo. */
  vivoHasta: string;
  /** Tarjeta en el overlay (redes, encargos, horario, una pieza o un mensaje corto). */
  pantalla: Pantalla | null;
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
  portada: [],
  piezas: [],
  vivoHasta: "",
  pantalla: null,
};

const CLAVE = "doble-eme:contenido";

function redis() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export const vivoManual = (c: Contenido) => Boolean(c.vivoHasta) && new Date(c.vivoHasta).getTime() > Date.now();
export const pesos = (n: number) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

export const fotosListas = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
export const almacenamientoListo = () => redis() !== null || fotosListas();

// En Blob, head() pregunta a la API (no al caché del CDN) y uploadedAt cambia con cada guardado,
// así que la URL con ?v= siempre trae la última versión. null = todavía no se ha guardado nada.
const RUTA_BLOB = "panel/contenido.json";

async function leerBlob(): Promise<unknown> {
  try {
    const { url, uploadedAt } = await head(RUTA_BLOB);
    const res = await fetch(`${url}?v=${uploadedAt.getTime()}`);
    if (!res.ok) throw new Error(`Blob respondió ${res.status}`);
    return await res.json();
  } catch (e) {
    if (e instanceof BlobNotFoundError) return null;
    throw e;
  }
}

// Los errores no se guardan en caché: si Blob falla, se reintenta en la siguiente visita.
const leerBlobEnCache = unstable_cache(leerBlob, ["doble-eme-contenido"], { revalidate: 300, tags: ["contenido"] });

export async function leerContenido({ fresco = false } = {}): Promise<Contenido> {
  const r = redis();
  if (!r) {
    if (!fotosListas()) return CONTENIDO_BASE;
    try {
      const datos = fresco ? await leerBlob() : await leerBlobEnCache();
      return datos ? normalizar(datos) : CONTENIDO_BASE;
    } catch {
      return CONTENIDO_BASE;
    }
  }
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
  if (!r) {
    if (!fotosListas()) throw new Error("Falta conectar el almacenamiento (Vercel Blob) en Vercel.");
    await put(RUTA_BLOB, JSON.stringify(c), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
    return;
  }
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

const TIPOS_PANTALLA = ["redes", "encargos", "horario", "pieza", "mensaje"] as const;

function pantallaValida(v: unknown): Pantalla | null {
  const p = obj(v);
  const tipo = TIPOS_PANTALLA.find((t) => t === p.tipo);
  const hasta = String(p.hasta ?? "");
  if (!tipo || !/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(hasta)) return null;
  const pieza = Math.round(Number(p.pieza));
  return {
    id: txt(p.id, 40) || hasta,
    tipo,
    ...(tipo === "pieza" && pieza >= 0 && pieza < 24 ? { pieza } : {}),
    ...(tipo === "mensaje" ? { texto: txt(p.texto, 60) } : {}),
    hasta,
  };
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
    portada: lista(x.portada)
      .map(fotoValida)
      .filter((f): f is Foto => f !== null)
      .slice(0, 3),
    piezas: lista(x.piezas)
      .map((p): Pieza | null => {
        const o = obj(p);
        const foto = fotoValida(o.foto);
        const nombre = txt(o.nombre, 60);
        if (!foto || !nombre) return null;
        const precio = Math.round(Number(o.precio));
        return { foto: { ...foto, alt: nombre }, nombre, precio: precio > 0 && precio < 100_000_000 ? precio : 0, nota: txt(o.nota, 80), agotada: o.agotada === true };
      })
      .filter((p): p is Pieza => p !== null)
      .slice(0, 24),
    vivoHasta: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String(x.vivoHasta ?? "")) ? String(x.vivoHasta) : "",
    pantalla: pantallaValida(x.pantalla),
    actualizado: typeof x.actualizado === "string" ? x.actualizado.slice(0, 40) : undefined,
  };
}
