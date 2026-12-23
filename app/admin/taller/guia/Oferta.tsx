"use client";

import Link from "next/link";
import { curso, useCurso } from "@/lib/taller/guia/progreso";

/** Con la mesa vacía y sin haber hecho el curso: una invitación que no tapa nada y se quita de una vez. */
export function Oferta() {
  const { hechas, sinOferta, enCurso } = useCurso();
  if (sinOferta || Object.keys(hechas).length) return null;
  return (
    <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-wrap items-center gap-x-4 gap-y-2 bg-black px-4 py-3 text-tiza sm:right-auto">
      <p className="text-[15px] font-semibold">¿Primera vez en la mesa?</p>
      <Link href={`/admin/taller/mesa?leccion=${enCurso?.id ?? "mesa"}`} className="inline-flex min-h-11 items-center bg-rojo px-4 text-[15px] font-semibold text-black">{enCurso ? "Seguir la lección" : "Aprender haciendo"}</Link>
      <button type="button" className="enlace min-h-11 cursor-pointer text-[15px] font-medium" onClick={curso.sinOferta}>Ahora no</button>
    </div>
  );
}
