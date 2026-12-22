// Guardado del taller en Vercel Blob (el mismo almacenamiento del panel).
import { BlobNotFoundError, del, head, put } from "@vercel/blob";
import { DOC_VACIO, dibujoValido, docValido, type Dibujo, type Doc } from "./datos";

export const nubeLista = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const OPC = { access: "public" as const, addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60 };
const ruta = (id: string) => `panel/mesa/${id.replace(/[^\w-]/g, "")}.json`;

async function leer(r: string): Promise<unknown> {
  if (!nubeLista()) return null;
  try {
    const { url, uploadedAt } = await head(r);
    const res = await fetch(`${url}?v=${uploadedAt.getTime()}`, { cache: "no-store" });
    return res.ok ? await res.json() : null;
  } catch (e) {
    if (e instanceof BlobNotFoundError) return null;
    return null;
  }
}
const exigir = () => { if (!nubeLista()) throw new Error("Falta conectar el almacenamiento (Vercel Blob) en Vercel."); };

export const leerDoc = async (): Promise<Doc> => { const d = await leer("panel/taller.json"); return d ? docValido(d) : DOC_VACIO; };
export const guardarDoc = async (d: Doc) => { exigir(); await put("panel/taller.json", JSON.stringify(d), OPC); };
export const leerDibujo = async (id: string): Promise<Dibujo | null> => { const d = await leer(ruta(id)); return d ? dibujoValido(d) : null; };
export const guardarDibujo = async (id: string, d: Dibujo) => { exigir(); await put(ruta(id), JSON.stringify(d), OPC); };
export const borrarDibujo = async (id: string) => { if (nubeLista()) await del(ruta(id)).catch(() => {}); };
