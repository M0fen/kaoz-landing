"use server";

import { versionesValidas, type Version } from "@/lib/pava/medidas";
import { guardarVersiones } from "@/lib/pava/versiones";
import { dibujoValido, docValido, type Dibujo, type Doc } from "@/lib/taller/datos";
import { borrarDibujo, guardarDibujo, guardarDoc } from "@/lib/taller/nube";
import { sesionValida } from "@/lib/sesion";

type R = { ok: boolean; error?: string };
async function hacer(f: () => Promise<void>): Promise<R> {
  if (!(await sesionValida())) return { ok: false, error: "La sesión venció. Vuelve a entrar." };
  try {
    await f();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export const guardarMoldes = async (v: Version[]) => hacer(() => guardarVersiones(versionesValidas(v)));
export const guardarTaller = async (d: Doc) => hacer(() => guardarDoc(docValido(d)));
export const guardarMesa = async (id: string, d: Dibujo, doc: Doc) => hacer(async () => { await guardarDibujo(id, dibujoValido(d)); await guardarDoc(docValido(doc)); });
export const borrarMesa = async (id: string, doc: Doc) => hacer(async () => { await borrarDibujo(id); await guardarDoc(docValido(doc)); });
