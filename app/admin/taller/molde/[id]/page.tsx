import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DISENOS } from "@/lib/taller/datos";
import { leerDoc, nubeLista } from "@/lib/taller/nube";
import { sesionValida } from "@/lib/sesion";
import { MoldeBase } from "./MoldeBase";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ g?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: DISENOS.find((d) => d.id === id)?.nombre ?? "Molde" };
}

export default async function PaginaMolde({ params, searchParams }: Props) {
  if (!(await sesionValida())) redirect("/admin");
  const { id } = await params, { g } = await searchParams, d = DISENOS.find((x) => x.id === id);
  if (!d) notFound();
  return <MoldeBase diseno={d} doc={await leerDoc()} nube={nubeLista()} abrir={g ?? ""} />;
}
