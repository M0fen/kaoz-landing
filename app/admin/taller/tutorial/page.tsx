import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { sesionValida } from "@/lib/sesion";
import { Curso } from "./Curso";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tutorial del taller" };

export default async function PaginaTutorial() {
  if (!(await sesionValida())) redirect("/admin");
  return (
    <main className="mx-auto max-w-6xl px-5 pb-28 pt-8 md:pt-12">
      <Link href="/admin/taller" className="enlace mb-6 inline-flex min-h-11 items-center text-[15px] font-medium">Volver al taller</Link>
      <Curso />
    </main>
  );
}
