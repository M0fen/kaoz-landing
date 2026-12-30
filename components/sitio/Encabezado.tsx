"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { KICK, REDES } from "@/lib/config";
import { PastillaEnVivo } from "./Interactivos";

export type Enlace = { id: string; texto: string };

const externo = { target: "_blank", rel: "noopener noreferrer" } as const;

/**
 * Barra de arriba. Sobre la portada no tiene fondo; apenas se baja queda negra y sigue a la vista.
 * En el celular las secciones salen en el menú: una tela roja que cae desde arriba.
 */
export function Encabezado({ enlaces, whatsapp }: { enlaces: Enlace[]; whatsapp: string }) {
  const [abajo, setAbajo] = useState(false);
  const [actual, setActual] = useState("");
  const menu = useRef<HTMLDialogElement>(null);
  const cerrar = () => menu.current?.close();

  useEffect(() => {
    const leer = () => setAbajo(window.scrollY > 24);
    leer();
    window.addEventListener("scroll", leer, { passive: true });
    return () => window.removeEventListener("scroll", leer);
  }, []);

  // Queda marcada la sección que cruza la mitad de la pantalla
  useEffect(() => {
    const io = new IntersectionObserver(
      (entradas) => {
        for (const { target, isIntersecting } of entradas) setActual((a) => (isIntersecting ? target.id : a === target.id ? "" : a));
      },
      { rootMargin: "-50% 0px" },
    );
    for (const { id } of enlaces) {
      const seccion = document.getElementById(id);
      if (seccion) io.observe(seccion);
    }
    return () => io.disconnect();
  }, [enlaces]);

  // Al girar o agrandar la pantalla ya caben los enlaces en la barra: el menú sobra
  useEffect(() => {
    const ancha = window.matchMedia("(min-width: 48rem)");
    const alCambiar = () => ancha.matches && menu.current?.close();
    ancha.addEventListener("change", alCambiar);
    return () => ancha.removeEventListener("change", alCambiar);
  }, []);

  const fila = `flex items-center justify-between px-5 transition-[height] duration-300 md:px-10 ${abajo ? "h-16 md:h-[72px]" : "h-[84px] md:h-[100px]"}`;

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${abajo ? "bg-noche" : ""}`}>
        <div className={fila}>
          <a href="#" aria-label="Doble Eme, inicio" className="-m-2 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/mark-blanco.svg" alt="" width={54} height={36} className="h-8 w-auto md:h-9" />
          </a>
          <div className="flex items-center md:gap-8">
            <nav aria-label="Secciones" className="hidden md:block">
              <ul className="flex gap-8 text-[15px] font-medium">
                {enlaces.map(({ id, texto }) => (
                  <li key={id}>
                    <a className="enlace-barra inline-flex min-h-11 items-center" href={`#${id}`} aria-current={actual === id ? "location" : undefined}>
                      {texto}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <PastillaEnVivo />
            <button
              type="button"
              className="-ml-px inline-flex h-11 cursor-pointer items-center border border-tiza/40 px-4 text-[15px] font-semibold md:hidden"
              aria-haspopup="dialog"
              aria-controls="menu-celular"
              onClick={() => menu.current?.showModal()}
            >
              Menú
            </button>
          </div>
        </div>
        <div className="hilo-progreso" aria-hidden="true" />
      </header>

      <dialog ref={menu} id="menu-celular" className="menu-celular seccion-roja" aria-label="Menú" onClick={(e) => e.target === e.currentTarget && cerrar()}>
        <div className="menu-tela">
          <div className={fila}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/mark-negro.svg" alt="" width={54} height={36} className="h-8 w-auto" />
            <button type="button" className="inline-flex h-11 cursor-pointer items-center bg-noche px-4 text-[15px] font-semibold text-tiza" onClick={cerrar}>
              Cerrar
            </button>
          </div>
          <nav aria-label="Secciones">
            <ul className="mx-5 border-t border-noche/30">
              {enlaces.map(({ id, texto }, i) => (
                <li key={id} className="border-b border-noche/30">
                  <a className="block py-3" href={`#${id}`} onClick={cerrar}>
                    <span className="gotica tejer block text-[clamp(2.25rem,min(15vw,11svh),5.5rem)] leading-[0.95]" style={{ "--retardo": `${60 + i * 60}ms` } as CSSProperties}>
                      {texto}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ul className="flex flex-wrap gap-x-7 px-5 pt-4 text-[15px] font-semibold" aria-label="Redes">
            {[["WhatsApp", whatsapp], ["Instagram", REDES.instagram.url], ["Kick", KICK.url]].map(([red, url]) => (
              <li key={red}>
                <a className="enlace inline-flex min-h-11 items-center" href={url} {...externo}>
                  {red}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
