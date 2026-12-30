"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LECCIONES } from "@/lib/taller/guia/lecciones";
import { mira, type Escena } from "@/lib/taller/guia/mira";
import { crearMotor, sigue, type Estado, type Motor } from "@/lib/taller/guia/motor";
import { useCurso } from "@/lib/taller/guia/progreso";
import { Boton } from "./Boton";
import { Senales } from "./Senales";
import "./guia.css";

/** Pistas que son para arreglar algo: se leen siempre. */
const DEVUELTAS = ["deshacer", "rehacer", "g-repetir", "c-cerrar", "f-cerrar", "i-cerrar", "p-cerrar", "p-deshacer", "p-todo", "cancelar", "pt-listo", "corte", "ficha", "vertodo", "ayuda-cerrar"];
const B = "inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center px-4 text-[15px] font-semibold";

/** La tira de la guía: una instrucción a la vez, arriba de la mesa. Las señales van encima de todo. */
export default function Guia({ id, cargar, encuadrar }: { id: string; cargar: (e: Escena) => void; encuadrar: (c: [number, number, number, number]) => void }) {
  const [motor] = useState(() => crearMotor(id)), e = useSyncExternalStore(motor.oir, motor.ver, motor.ver), f = useSyncExternalStore(mira.oir, mira.ver, mira.ver);
  const tira = useRef<HTMLElement>(null), [mas, setMas] = useState(false);
  useEffect(() => {
    mira.poner({ tactil: window.matchMedia("(pointer: coarse)").matches });
    motor.empezar({ cargar, encuadrar });
    // El plano de corte, la ficha, la impresión y la copia de una prenda abren debajo de la tira
    const el = tira.current!, raiz = el.parentElement!, ojo = new ResizeObserver(() => raiz.style.setProperty("--guia", `${el.offsetHeight - 7}px`));
    ojo.observe(el);
    if (window.location.hash === "#robot") Object.assign(window, { __guia: { motor, mira } });
    return () => { motor.parar(); ojo.disconnect(); raiz.style.removeProperty("--guia"); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = e.leccion?.pasos.length ?? 0, paso = e.leccion?.pasos[e.n], reto = Boolean(paso?.reto), bien = e.fase === "bien";
  // La instrucción completa se cambia por la acción del momento si pidió que le muestren, o si hay que devolverse. En un reto la meta no se mueve: la pista va debajo
  const fijo = reto || e.opciones.length > 0, desvio = DEVUELTAS.includes(e.pista.senala ?? ""), di = bien || e.fase === "fin" ? e.logro : (!fijo && (e.muestra || desvio) && e.pista.di) || e.di, nota = fijo && e.muestra && e.pista.di ? e.pista.di : e.nota;
  const elegir = (fn: () => void) => () => { setMas(false); fn(); };
  return (
    <>
      <section ref={tira} data-guia="g-tira" aria-label="Guía de la lección" className="guia-tira" data-fase={e.fase} data-paso={paso?.id}>
        <div className="guia-cab">
          <p className="truncate text-[15px] font-semibold max-sm:sr-only">{e.leccion?.titulo ?? "Lección"}</p>
          <Puntadas total={total} van={e.fase === "fin" ? total : e.n} hecha={bien} />
          <div className="relative ml-auto flex shrink-0 items-center gap-2">
            {e.fase === "paso" && !e.opciones.length && e.pista.senala !== "g-repetir" && !e.muestra && (
              <button type="button" className={`${B} ${e.quieta ? "bg-rojo text-black" : "bg-black text-tiza"}`} onClick={motor.pedir}>{reto ? "Dame una pista" : "Muéstrame"}</button>
            )}
            {e.fase === "paso" && Boolean(e.opciones.length) && !e.muestra && <button type="button" className={`${B} bg-black text-tiza`} onClick={motor.pedir}>Dame una pista</button>}
            {e.pista.senala === "g-repetir" && e.fase === "paso" && <button type="button" data-guia="g-repetir" className={`${B} bg-black text-tiza`} onClick={motor.repetir}>Repetir este paso</button>}
            {bien && <button type="button" className={`${B} ${e.espera ? "bg-rojo" : "border border-black/40"} text-black`} onClick={motor.seguir}>{e.espera ? "Ahora tú sola" : "Seguir"}</button>}
            <button type="button" aria-expanded={mas} aria-label="Más opciones de la lección" className={`${B} w-11 border border-black/40 px-0`} onClick={() => setMas(!mas)}><svg width={18} height={4} viewBox="0 0 18 4" aria-hidden><circle cx={2} cy={2} r={2} /><circle cx={9} cy={2} r={2} /><circle cx={16} cy={2} r={2} /></svg></button>
            {mas && (
              <div className="absolute right-0 top-full z-10 mt-1 flex w-64 flex-col border border-black bg-tiza">
                {e.puedeReto && <Renglon t="Ya sé hacerlo: ir al reto" al={elegir(motor.alReto)} />}
                {e.puedeRepetir && <Renglon t="Repetir este paso" al={elegir(motor.repetir)} />}
                {e.puedeAtras && <Renglon t="Paso anterior" al={elegir(motor.atras)} />}
                <Link href="/admin/taller/tutorial" className="flex min-h-12 items-center px-4 text-[15px] font-semibold hover:bg-black/10">Salir de la lección</Link>
              </div>
            )}
          </div>
        </div>
        <p aria-live="polite" className={`guia-di ${bien || e.fase === "fin" ? "text-[#0a6b3d]" : ""}`} key={`${e.n}${bien}`}>
          {(bien || e.fase === "fin") && <svg viewBox="0 0 24 24" width={24} height={24} aria-hidden className="mr-2 inline-block align-[-5px]"><path d="M3 13L9.5 19.5L21 5.5" fill="none" stroke="currentColor" strokeWidth={4} pathLength={1} className="visto" /></svg>}
          {e.fase === "nada" ? e.fallo || (id === "repaso" ? "Todavía no hay nada que repasar. Primero termina una lección." : "Esa lección no existe.") : di}
        </p>
        {e.fase === "paso" && Boolean(e.hechos.length) && (
          <ul className="guia-lista" aria-label="Lo que falta">
            {paso?.criterios?.map(([t], i) => (
              <li key={t} className={e.hechos[i] ? "font-semibold text-[#0a6b3d]" : ""}>
                <svg viewBox="0 0 20 20" width={18} height={18} aria-hidden className="shrink-0">{e.hechos[i] ? <><rect width={20} height={20} fill="#0a6b3d" /><path d="M4.5 10.5L8.5 14.5L15.5 6" fill="none" stroke="#fff" strokeWidth={2.8} /></> : <rect x={1.25} y={1.25} width={17.5} height={17.5} fill="none" stroke="#000" strokeWidth={2.5} />}</svg>
                {t}<span className="sr-only">{e.hechos[i] ? ", listo" : ", falta"}</span>
              </li>
            ))}
          </ul>
        )}
        {e.fase === "paso" && Boolean(e.opciones.length) && (
          <div className="mt-1.5 flex flex-wrap gap-2">
            {e.opciones.map((o, i) => <button key={o.t} type="button" data-opcion={i} disabled={e.malas.includes(i)} className={`${B} border-2 border-black px-3 text-black hover:bg-black hover:text-tiza disabled:cursor-default disabled:border-black/25 disabled:bg-transparent disabled:text-black/40 disabled:line-through`} onClick={() => motor.responder(i)}>{o.t}</button>)}
          </div>
        )}
        {e.fase === "paso" && (e.fallo
          ? <p role="alert" className="guia-nota font-semibold text-[#a50f16]">{e.fallo}</p>
          : nota && (nota !== e.nota || !(e.hechos.length && e.opciones.length)) && <p className="guia-nota">{nota}</p>)}
      </section>
      <Senales e={e} f={f} />
      {e.fase === "fin" && <Fin e={e} motor={motor} id={id} />}
    </>
  );
}

const Renglon = ({ t, al }: { t: string; al: () => void }) => <button type="button" className="min-h-12 cursor-pointer border-b border-black/15 px-4 text-left text-[15px] font-semibold hover:bg-black/10" onClick={al}>{t}</button>;

/** El avance de la lección, cosido puntada a puntada. */
function Puntadas({ total, van, hecha }: { total: number; van: number; hecha: boolean }) {
  return (
    <span className="flex items-center gap-[7px]" role="img" aria-label={`Paso ${Math.min(van + 1, total)} de ${total}`}>
      {Array.from({ length: total }, (_, i) => <span key={i} data-guia={i === van ? "g-puntada" : undefined} className={`puntada ${i < van || (i === van && hecha) ? "bg-rojo" : i === van ? "puntada-hoy" : "bg-black/20"}`} />)}
    </span>
  );
}

/** Al terminar: el botón se cose y queda claro qué sigue. */
function Fin({ e, motor, id }: { e: Estado; motor: Motor; id: string }) {
  const { hechas, enCurso, repaso } = useCurso(), prox = sigue(hechas, enCurso, id), l = e.leccion!, retos = l.pasos.filter((p) => p.reto).length, todas = LECCIONES.filter((x) => !x.extra).every((x) => hechas[x.id]);
  const dias = repaso ? Math.max(1, Math.round((repaso.toca - new Date().setHours(4, 0, 0, 0)) / 86_400_000)) : 1;
  const esRepaso = id === "repaso";
  return (
    <div className="fixed inset-x-0 bottom-0 top-[var(--guia,0px)] z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
      <div role="dialog" aria-label="Lección terminada" className="fin w-full max-w-xl bg-tiza p-6 text-black sm:p-8">
        <div className="flex items-center gap-5">
          <Boton cosido anima claro={false} className="boton-tira w-24 shrink-0 sm:w-28" />
          <div>
            <h2 className="gotica text-5xl sm:text-6xl">{esRepaso ? "Repaso hecho" : todas && !l.extra && id === "papel" ? "Tu primera falda" : l.titulo}</h2>
            <p className="mt-2 text-[16px] font-semibold">{esRepaso ? `${e.solas} de ${retos} sin ayuda. El próximo es ${dias === 1 ? "mañana" : `en ${dias} días`}.` : e.solas ? `${e.logro} Y el reto, sin pedir ayuda.` : e.logro}</p>
          </div>
        </div>
        {!esRepaso && (
          <>
            <p className="mt-6 text-[16px]">Ya sabes hacer esto sin que te digan dónde:</p>
            <ul className="mt-2 space-y-1.5 text-[17px] font-semibold">{l.sabes.map((s) => <li key={s} className="flex gap-3"><span className="puntada mt-[11px] shrink-0 bg-rojo" />{s}</li>)}</ul>
            {todas && id === "papel" && <p className="mt-5 text-[16px]">Hiciste la falda completa. Mañana te espera un repaso corto: es lo que hace que no se te olvide.</p>}
          </>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-3">
          {prox && !esRepaso ? <Link href={`/admin/taller/mesa?leccion=${prox.id}`} className={`${B} min-h-[3.25rem] bg-rojo px-6 text-black`}>{l.extra ? "Volver a la falda" : "Seguir"}: {prox.titulo}</Link> : <Link href="/admin/taller/mesa" className={`${B} min-h-[3.25rem] bg-rojo px-6 text-black`}>Ir a mi mesa</Link>}
          <Link href="/admin/taller/tutorial" className={`${B} min-h-[3.25rem] border border-black/40`}>Volver al tutorial</Link>
          {!esRepaso && <button type="button" className={`${B} underline underline-offset-4`} onClick={motor.deNuevo}>Repetirla</button>}
        </div>
      </div>
    </div>
  );
}
