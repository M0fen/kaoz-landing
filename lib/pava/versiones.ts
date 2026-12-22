// Versiones guardadas del taller de moldes: un JSON en Vercel Blob, igual que el contenido del panel.
import { BlobNotFoundError, head, put } from "@vercel/blob";
import { versionesValidas, type Version } from "./medidas";

const RUTA = "panel/moldes.json";
export const versionesListas = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export async function leerVersiones(): Promise<Version[]> {
  if (!versionesListas()) return [];
  try {
    const { url, uploadedAt } = await head(RUTA);
    const res = await fetch(`${url}?v=${uploadedAt.getTime()}`, { cache: "no-store" });
    return res.ok ? versionesValidas(await res.json()) : [];
  } catch (e) {
    if (e instanceof BlobNotFoundError) return [];
    return [];
  }
}

export async function guardarVersiones(v: Version[]) {
  if (!versionesListas()) throw new Error("Falta conectar el almacenamiento (Vercel Blob) en Vercel.");
  await put(RUTA, JSON.stringify(v), { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60 });
}
