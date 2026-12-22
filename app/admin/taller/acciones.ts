"use server";

import { versionesValidas, type Version } from "@/lib/pava/medidas";
import { guardarVersiones } from "@/lib/pava/versiones";
import { sesionValida } from "@/lib/sesion";

export async function guardarMoldes(v: Version[]): Promise<{ ok: boolean; error?: string }> {
  if (!(await sesionValida())) return { ok: false, error: "La sesión venció. Vuelve a entrar." };
  try {
    await guardarVersiones(versionesValidas(v));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
