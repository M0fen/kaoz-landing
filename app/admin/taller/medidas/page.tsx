import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { leerDoc, nubeLista } from "@/lib/taller/nube";
import { sesionValida } from "@/lib/sesion";
import { Medidas } from "./Medidas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Medidas" };

export default async function PaginaMedidas() {
  if (!(await sesionValida())) redirect("/admin");
  return <Medidas doc={await leerDoc()} nube={nubeLista()} />;
}
