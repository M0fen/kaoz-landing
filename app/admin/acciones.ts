"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { guardarContenido, normalizar, type Contenido } from "@/lib/contenido";
import { abrirSesion, cerrarSesion, claveCorrecta, sesionValida } from "@/lib/sesion";

export async function entrar(_previo: { error?: string } | undefined, datos: FormData) {
  if (!claveCorrecta(String(datos.get("clave") ?? ""))) {
    await new Promise((r) => setTimeout(r, 700));
    return { error: "Esa contraseña no es. Revísala e intenta de nuevo." };
  }
  await abrirSesion();
  redirect("/admin");
}

export async function salir() {
  await cerrarSesion();
  redirect("/admin");
}

export async function guardar(c: Contenido): Promise<{ ok: boolean; error?: string; actualizado?: string }> {
  if (!(await sesionValida())) return { ok: false, error: "La sesión venció. Vuelve a entrar." };
  try {
    const limpio = normalizar(c);
    limpio.actualizado = new Date().toISOString();
    await guardarContenido(limpio);
    updateTag("contenido");
    revalidatePath("/");
    return { ok: true, actualizado: limpio.actualizado };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
