"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Duda } from "@/lib/taller/guia/consulta";
import { Dudas } from "./Dudas";
import { Aro } from "./Senales";
import { useCaja, useQuieto } from "./useCaja";
import "./guia.css";

/** La ayuda de la mesa: una hoja al lado que no tapa el trabajo. Empieza por la herramienta que tiene en la mano. */
export default function Consulta({ herr, practica, cerrar }: { herr: string; practica: boolean; cerrar: () => void }) {
  const [foco, setFoco] = useState<Duda | null>(null), quieto = useQuieto();
  const caja = useCaja(foco?.clave, "siempre"), elige = useCaja(foco && !caja ? "h-mover" : undefined, "siempre"), aro = caja ?? elige;
  useEffect(() => {
    if (!foco) return;
    // El aro se va cuando toca cualquier cosa; en el celular la hoja se aparta para que se vea la mesa
    const chico = window.matchMedia("(max-width: 639px)").matches, fuera = () => setTimeout(() => { setFoco(null); if (chico) cerrar(); }, 250);
    const t = setTimeout(() => window.addEventListener("pointerdown", fuera, { once: true }), 200);
    return () => { clearTimeout(t); window.removeEventListener("pointerdown", fuera); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foco]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <aside aria-label="Ayuda" className={`ayuda corre-y ${practica ? "ayuda-baja" : ""} ${foco ? "ayuda-aparte" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="gotica text-5xl">¿Qué quieres hacer?</h2>
          <button type="button" data-guia="ayuda-cerrar" className="inline-flex min-h-11 shrink-0 cursor-pointer items-center border border-tiza/40 px-4 text-[15px] font-semibold" onClick={cerrar}>Cerrar</button>
        </div>
        <div className="mt-4"><Dudas key={herr} enMesa herr={herr} mostrar={setFoco} /></div>
        <p className="mt-6 text-[15px]"><Link href="/admin/taller/tutorial" target="_blank" className="enlace inline-flex min-h-11 items-center font-semibold">Abrir el tutorial</Link></p>
      </aside>
      {foco && aro && !aro.fuera && (
        <svg className="pointer-events-none fixed inset-0 z-[60] h-full w-full" aria-hidden>
          <Aro caja={aro} texto={caja ? "Es aquí" : "Primero elige una pieza"} quieto={quieto} />
        </svg>
      )}
      <p className="sr-only" role="status">{foco ? (caja ? `${foco.q}: el control está señalado en la mesa.` : "Primero elige una pieza con Mover.") : ""}</p>
    </>
  );
}
