import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { leerVersiones, versionesListas } from "@/lib/pava/versiones";
import { sesionValida } from "@/lib/sesion";
import { Taller } from "./Taller";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Taller de moldes" };

export default async function PaginaTaller() {
  if (!(await sesionValida())) redirect("/admin");
  return <Taller guardadas={await leerVersiones()} nube={versionesListas()} />;
}
