import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { leerDibujo, leerDoc, nubeLista } from "@/lib/taller/nube";
import { sesionValida } from "@/lib/sesion";
import { Mesa } from "./Mesa";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mesa de dibujo" };

export default async function PaginaMesa({ searchParams }: { searchParams: Promise<{ d?: string; base?: string; leccion?: string; copiar?: string }> }) {
  if (!(await sesionValida())) redirect("/admin");
  const { d, base, leccion: l, copiar } = await searchParams, leccion = (l ?? "").replace(/[^\w-]/g, "").slice(0, 20), id = leccion ? "" : (d ?? "").replace(/[^\w-]/g, "").slice(0, 40);
  return <Mesa key={leccion ? "curso" : id || "nuevo"} leccion={leccion} id={id} inicial={id ? await leerDibujo(id) : null} traeBase={Boolean(base)} copiar={Boolean(copiar) && !leccion && !id} doc={await leerDoc()} nube={nubeLista()} />;
}
