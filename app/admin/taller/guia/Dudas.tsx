"use client";

import Link from "next/link";
import { useState } from "react";
import { buscar, DUDAS, TEMAS, type Duda } from "@/lib/taller/guia/consulta";
import { DEMOS } from "@/lib/taller/guia/demos";
import { leccionDe } from "@/lib/taller/guia/lecciones";
import { Demo } from "./Demo";

/** Una respuesta: la demostración, los pasos y a dónde ir. */
function Respuesta({ d, ancha, enMesa, mostrar }: { d: Duda; ancha: boolean; enMesa: boolean; mostrar?: (d: Duda) => void }) {
  const l = d.leccion ? leccionDe(d.leccion) : undefined;
  return (
    <div className={`pb-7 ${ancha ? "grid gap-6 md:grid-cols-[minmax(0,24rem)_1fr]" : ""}`}>
      {d.demo && <Demo demo={DEMOS[d.demo]} nombre={`Demostración: ${d.q}`} ancho={400} className={ancha ? "" : "mb-4 max-w-md"} />}
      <div>
        {d.pasos.length > 1 ? <ol className="list-decimal space-y-2 pl-6 text-[16px] leading-relaxed marker:font-semibold marker:text-rojo">{d.pasos.map((p) => <li key={p}>{p}</li>)}</ol> : <p className="text-[16px] leading-relaxed">{d.pasos[0]}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          {enMesa && d.clave && <button type="button" className="inline-flex min-h-11 cursor-pointer items-center bg-rojo px-4 text-[15px] font-semibold text-black" onClick={() => mostrar?.(d)}>Muéstrame dónde</button>}
          {l && <Link href={`/admin/taller/mesa?leccion=${l.id}`} target={enMesa ? "_blank" : undefined} className="enlace inline-flex min-h-11 items-center text-[15px] font-semibold">Practicarlo en «{l.titulo}»</Link>}
          {d.enlace && <Link href={d.enlace[0]} target={enMesa ? "_blank" : undefined} className="enlace inline-flex min-h-11 items-center text-[15px] font-semibold">{d.enlace[1]}</Link>}
        </div>
      </div>
    </div>
  );
}

/** El buscador de «¿Qué quieres hacer?». En la mesa va angosto, empieza por la herramienta en uso y señala el control; en el tutorial, por temas y a dos columnas. */
export function Dudas({ enMesa = false, herr, mostrar }: { enMesa?: boolean; herr?: string; mostrar?: (d: Duda) => void }) {
  const [texto, setTexto] = useState(""), primera = herr ? DUDAS.find((d) => d.herr === herr) : undefined, [abierta, setAbierta] = useState(primera?.id ?? "");
  const halladas = texto.trim() ? buscar(texto) : null;
  const lista = (ds: Duda[], ancha = false) => (
    <ul>
      {ds.map((d) => {
        const ya = abierta === d.id;
        return (
          <li key={d.id} className="border-b border-tiza/20">
            <button type="button" aria-expanded={ya} className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 py-2 text-left text-[17px] font-semibold hover:text-white" onClick={() => setAbierta(ya ? "" : d.id)}>
              {d.q}
              <svg viewBox="0 0 16 16" width={16} height={16} aria-hidden className="shrink-0"><path d={ya ? "M1 8H15" : "M1 8H15M8 1V15"} stroke={ya ? "#ee1c25" : "currentColor"} strokeWidth={2.5} fill="none" /></svg>
            </button>
            {ya && <Respuesta d={d} ancha={ancha} enMesa={enMesa} mostrar={mostrar} />}
          </li>
        );
      })}
    </ul>
  );
  const tema = (t: string) => { const ds = DUDAS.filter((d) => d.tema === t && d !== primera); return ds.length > 0 && <section key={t} className="mt-8"><h3 className="text-[15px] text-humo">{t}</h3>{lista(ds)}</section>; };
  return (
    <>
      <label htmlFor="duda" className="sr-only">Buscar qué quieres hacer</label>
      <input id="duda" type="search" className="campo" placeholder="Curvar la sisa, comprar tela, imprimir…" autoComplete="off" value={texto} onChange={(e) => { setTexto(e.target.value); const r = e.target.value.trim() ? buscar(e.target.value) : []; setAbierta(r.length && r.length <= 3 ? r[0].id : ""); }} />
      <p className="sr-only" role="status">{halladas ? `${halladas.length} respuestas` : ""}</p>
      {halladas ? (
        halladas.length ? <div className="mt-3">{lista(halladas, !enMesa)}</div> : <p className="mt-5 text-[16px]">No encontré eso. Prueba con otra palabra: la prenda, la pieza o lo que quieres que pase.</p>
      ) : enMesa ? (
        <>{primera && <section className="mt-6"><h3 className="text-[15px] text-humo">Con lo que tienes en la mano</h3>{lista([primera])}</section>}{TEMAS.flat().map(tema)}</>
      ) : <div className="grid items-start gap-x-14 lg:grid-cols-2">{TEMAS.map((col, i) => <div key={i}>{col.map(tema)}</div>)}</div>}
    </>
  );
}
