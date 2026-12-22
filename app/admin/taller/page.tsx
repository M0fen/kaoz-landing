import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { leerDoc, nubeLista } from "@/lib/taller/nube";
import { sesionValida } from "@/lib/sesion";
import { Inicio } from "./Inicio";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Taller de moldes" };

export default async function PaginaTaller() {
  if (!(await sesionValida())) redirect("/admin");
  return <Inicio doc={await leerDoc()} nube={nubeLista()} />;
}
