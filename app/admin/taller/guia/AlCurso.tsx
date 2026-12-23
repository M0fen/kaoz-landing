"use client";

import Link from "next/link";
import { sigue } from "@/lib/taller/guia/motor";
import { useCurso, useTocaRepaso } from "@/lib/taller/guia/progreso";

/** La entrada al curso desde la portada: dice lo que toca hoy. */
export function AlCurso() {
  const { hechas, enCurso } = useCurso(), toca = useTocaRepaso(), prox = sigue(hechas, enCurso), algo = Boolean(Object.keys(hechas).length || enCurso);
  const [href, texto] = toca ? ["/admin/taller/mesa?leccion=repaso", "Hoy toca repaso: tres ejercicios"] : algo && prox ? [`/admin/taller/mesa?leccion=${prox.id}`, `Seguir aprendiendo: ${prox.titulo}`] : algo ? ["/admin/taller/tutorial#dudas", "¿Qué quieres hacer?"] : ["/admin/taller/tutorial", "Aprende haciendo una falda"];
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
      <Link href={href} className="boton-claro">{texto}</Link>
      {algo && <Link href="/admin/taller/tutorial" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">Ver el tutorial</Link>}
    </div>
  );
}
