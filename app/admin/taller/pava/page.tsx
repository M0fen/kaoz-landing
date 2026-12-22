import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { leerVersiones, versionesListas } from "@/lib/pava/versiones";
import { sesionValida } from "@/lib/sesion";
import { Pava } from "./Pava";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pava Desfase" };

export default async function PaginaTaller() {
  if (!(await sesionValida())) redirect("/admin");
  return <Pava guardadas={await leerVersiones()} nube={versionesListas()} />;
}
