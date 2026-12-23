"use client";

import Link from "next/link";
import { FALDA } from "@/lib/taller/guia/demos";
import { LECCIONES } from "@/lib/taller/guia/lecciones";
import { sigue } from "@/lib/taller/guia/motor";
import { curso, useCurso, useTocaRepaso } from "@/lib/taller/guia/progreso";
import type { Leccion } from "@/lib/taller/guia/tipos";
import { caja } from "@/lib/taller/trazos";
import { Boton } from "../guia/Boton";
import { Capa } from "../guia/Capa";
import { Demo } from "../guia/Demo";
import { Dudas } from "../guia/Dudas";

const FALDA_CURSO = LECCIONES.filter((l) => !l.extra), EXTRAS = LECCIONES.filter((l) => l.extra);
const NUMEROS = ["cero", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];

/** Lo que queda sobre la mesa al terminar la lección. */
function Miniatura({ l }: { l: Leccion }) {
  const els = l.dibujo(), c = els.map(caja), x = Math.min(...c.map((q) => q[0])), y = Math.min(...c.map((q) => q[1])), w = Math.max(...c.map((q) => q[2])) - x, h = Math.max(...c.map((q) => q[3])) - y, m = Math.max(w, h) * 0.08;
  return <svg viewBox={`${x - m} ${y - m} ${w + 2 * m} ${h + 2 * m}`} aria-hidden className="mini h-full w-full"><Capa els={els} /></svg>;
}

function Fila({ l, n, hecha, van, sigue: aqui, hilo }: { l: Leccion; n?: number; hecha: boolean; van?: number; sigue: boolean; hilo?: "cosido" | "suelto" | "" }) {
  return (
    <li className="ruta" data-hilo={hilo || undefined}>
      <Link href={`/admin/taller/mesa?leccion=${l.id}`} className="ruta-fila group">
        <Boton cosido={hecha} className="ruta-boton" />
        <span className="min-w-0">
          <span className="flex items-baseline gap-3">
            {n && <span className={`text-xl font-bold ${hecha || aqui ? "text-rojo" : "text-humo"}`}>{n}</span>}
            <span className="gotica text-[2.6rem] sm:text-5xl">{l.titulo}</span>
          </span>
          <span className="mt-1.5 block max-w-[46ch] text-[16px] leading-snug text-tiza/85">{l.que}</span>
          <span className={`mt-2 block text-[15px] ${aqui ? "" : "text-humo"}`}>
            {aqui ? <span className="inline-flex min-h-11 items-center bg-rojo px-5 font-semibold text-black">{van ? `Seguir, paso ${van + 1} de ${l.pasos.length}` : "Empezar"}</span> : hecha ? "Hecha" : van ? `Vas en el paso ${van + 1} de ${l.pasos.length}` : `${l.pasos.length} pasos`}
          </span>
        </span>
        <span className="ruta-dibujo"><Miniatura l={l} /></span>
      </Link>
    </li>
  );
}

export function Curso() {
  const { hechas, enCurso, repaso } = useCurso(), toca = useTocaRepaso(), prox = sigue(hechas, enCurso), van = FALDA_CURSO.filter((l) => hechas[l.id]).length, algo = Object.keys(hechas).length > 0;
  const paso = (id: string) => (enCurso?.id === id && enCurso.paso > 0 ? enCurso.paso : undefined);
  return (
    <>
      <header className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <div>
          <h1 className="gotica text-7xl leading-[0.86] md:text-8xl md:leading-[0.86]">Aprende haciendo</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-tiza/90">Haces una falda de verdad, de la primera raya al precio. La mesa te dice qué tocar, revisa cada paso y al final de cada lección te deja sola con un reto.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            {prox ? <Link href={`/admin/taller/mesa?leccion=${prox.id}`} className="inline-flex min-h-[3.5rem] items-center bg-rojo px-7 text-[17px] font-semibold text-black hover:bg-[#ff3a42]">{van || paso(prox.id) ? `Seguir: ${prox.titulo}` : "Empezar la falda"}</Link> : <Link href="/admin/taller/mesa" className="inline-flex min-h-[3.5rem] items-center bg-rojo px-7 text-[17px] font-semibold text-black hover:bg-[#ff3a42]">Ir a mi mesa</Link>}
            <a href="#dudas" className="enlace inline-flex min-h-11 items-center text-[16px] font-semibold">Solo necesito una respuesta</a>
          </div>
          <p className="mt-5 text-[15px] text-humo" role="status">{van === FALDA_CURSO.length ? "Terminaste la falda completa." : van ? `Llevas ${NUMEROS[van]} de ${NUMEROS[FALDA_CURSO.length]} lecciones.` : "No tienes que leer nada antes: se aprende en la mesa."}</p>
        </div>
        <Demo demo={FALDA} nombre="La falda armándose: puntos, desdoblar, curva, pinzas, vuelo y margen" ancho={620} conPie className="picos-papel" />
      </header>

      {algo && (
        <section aria-label="Repaso" className={toca ? "picos mt-16 bg-tiza px-6 py-9 text-black sm:px-9" : "mt-16 border-y border-tiza/20 py-5"}>
          {toca ? (
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
              <div><h2 className="gotica text-5xl">Hoy toca repaso</h2><p className="mt-2 max-w-xl text-[16px] leading-relaxed">Tres ejercicios cortos de lo que ya sabes, con otros números y sin ayuda. Recordar por tu cuenta es lo que hace que no se te olvide.</p></div>
              <Link href="/admin/taller/mesa?leccion=repaso" className="inline-flex min-h-[3.5rem] items-center bg-black px-7 text-[17px] font-semibold text-tiza">Repasar</Link>
            </div>
          ) : <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[16px]"><span>{repaso ? `El próximo repaso es el ${new Date(repaso.toca).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })}.` : ""}</span><Link href="/admin/taller/mesa?leccion=repaso" className="enlace inline-flex min-h-11 items-center font-semibold">Repasar ya</Link></p>}
        </section>
      )}

      <section className="mt-16 lg:mt-20">
        <h2 className="text-2xl font-semibold">La falda, en nueve lecciones</h2>
        <ol className="mt-6">{FALDA_CURSO.map((l, i) => <Fila key={l.id} l={l} n={i + 1} hecha={Boolean(hechas[l.id])} van={paso(l.id)} sigue={prox?.id === l.id} hilo={i === FALDA_CURSO.length - 1 ? "" : hechas[l.id] ? "cosido" : "suelto"} />)}</ol>
      </section>

      <section className="mt-20">
        <h2 className="text-2xl font-semibold">Aparte de la falda, cuando los necesites</h2>
        <ul className="mt-6">{EXTRAS.map((l) => <Fila key={l.id} l={l} hecha={Boolean(hechas[l.id])} van={paso(l.id)} sigue={false} />)}</ul>
      </section>

      <section id="dudas" className="mt-20 scroll-mt-6">
        <h2 className="gotica text-6xl md:text-7xl">¿Qué quieres hacer?</h2>
        <p className="mb-6 mt-4 max-w-2xl text-lg leading-relaxed text-tiza/85">Búscalo con tus palabras. En la mesa, el botón Ayuda abre esto mismo y te señala dónde está cada cosa.</p>
        <Dudas />
      </section>

      <footer className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-humo">
        <p>Tu avance queda guardado en este dispositivo.</p>
        {(algo || enCurso) && <button type="button" className="enlace min-h-11 cursor-pointer font-medium" onClick={() => { if (window.confirm("¿Empezar el curso desde cero? Se borra tu avance, no tus dibujos.")) curso.borrar(); }}>Empezar el curso de nuevo</button>}
      </footer>
    </>
  );
}
