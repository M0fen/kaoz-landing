import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ESCENAS, type EscenaSlug } from "@/lib/config";
import Escena from "@/components/overlay/Escena";

const VALIDAS: EscenaSlug[] = [...ESCENAS.map((e) => e.slug), "chat", "alertas"];

export function generateStaticParams() {
  return VALIDAS.map((escena) => ({ escena }));
}
export const dynamicParams = false;

export default async function Page({ params }: { params: Promise<{ escena: string }> }) {
  const { escena } = await params;
  if (!VALIDAS.includes(escena as EscenaSlug)) notFound();
  return (
    <Suspense>
      <Escena escena={escena as EscenaSlug} />
    </Suspense>
  );
}
