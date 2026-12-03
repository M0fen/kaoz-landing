"use client";

import Image from "next/image";
import { createContext, useCallback, useContext, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Foto } from "@/lib/cromo";

// Visor de fotos a pantalla completa. La miniatura se transforma en la foto grande con la
// API de View Transitions del navegador; donde no existe, el visor abre sin animación.

type Estado = { grupo: string; i: number; previa: string } | null;
type Abrir = (grupo: string, i: number, boton: HTMLElement) => void;

const NOMBRE = "foto-abierta";
const Contexto = createContext<Abrir>(() => {});

function conTransicion(cambio: () => void): Promise<void> {
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reducir) {
    cambio();
    return Promise.resolve();
  }
  return document.startViewTransition(() => flushSync(cambio)).finished.catch(() => {});
}

const imgDe = (grupo: string, i: number) =>
  document.querySelector<HTMLImageElement>(`[data-foto="${grupo}-${i}"] img`);

export function Visor({ grupos, children }: { grupos: Record<string, Foto[]>; children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const toque = useRef<number | null>(null);

  const abrir = useCallback<Abrir>((grupo, i, boton) => {
    const miniatura = boton.querySelector("img");
    if (miniatura) miniatura.style.viewTransitionName = NOMBRE;
    void conTransicion(() => {
      if (miniatura) miniatura.style.viewTransitionName = "";
      setEstado({ grupo, i, previa: miniatura?.currentSrc ?? "" });
      dialogo.current?.showModal();
    });
  }, []);

  const cerrar = () => {
    if (!estado) return;
    const miniatura = imgDe(estado.grupo, estado.i);
    void conTransicion(() => {
      dialogo.current?.close();
      setEstado(null);
      if (miniatura) miniatura.style.viewTransitionName = NOMBRE;
    }).then(() => {
      if (miniatura) miniatura.style.viewTransitionName = "";
    });
  };

  const fotos = estado ? grupos[estado.grupo] : [];
  const mover = (paso: number) => {
    if (!estado || fotos.length < 2) return;
    const i = (estado.i + paso + fotos.length) % fotos.length;
    void conTransicion(() => setEstado({ grupo: estado.grupo, i, previa: imgDe(estado.grupo, i)?.currentSrc ?? "" }));
  };

  const foto = estado ? fotos[estado.i] : null;

  return (
    <Contexto.Provider value={abrir}>
      {children}
      <dialog
        ref={dialogo}
        className="visor"
        aria-label={foto ? `Foto ampliada: ${foto.alt}` : "Foto ampliada"}
        onCancel={(e) => {
          e.preventDefault();
          cerrar();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") mover(1);
          if (e.key === "ArrowLeft") mover(-1);
        }}
      >
        {foto && estado && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between px-5 py-2 text-[15px] md:px-10 md:py-4">
              <p className="text-humo" aria-live="polite">
                {estado.i + 1} de {fotos.length}
              </p>
              <button type="button" onClick={cerrar} className="enlace inline-flex min-h-11 cursor-pointer items-center font-medium">
                Cerrar
              </button>
            </div>
            <div
              className="visor-area min-h-0 flex-1 touch-pan-y px-2 md:px-10"
              onClick={(e) => e.target === e.currentTarget && cerrar()}
              onPointerDown={(e) => (toque.current = e.clientX)}
              onPointerUp={(e) => {
                if (toque.current === null) return;
                const dx = e.clientX - toque.current;
                toque.current = null;
                if (Math.abs(dx) > 50) mover(dx < 0 ? 1 : -1);
              }}
            >
              <div className="visor-foto" style={{ "--r": foto.w / foto.h } as CSSProperties}>
                {/* La miniatura ya cargada sirve de base mientras llega la versión grande */}
                {estado.previa && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={estado.previa} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
                )}
                <Image key={foto.src} src={foto.src} alt={foto.alt} fill sizes="100vw" quality={90} className="object-cover" />
              </div>
            </div>
            <div className="flex flex-col gap-1 px-5 py-2 sm:flex-row sm:items-center sm:justify-between md:px-10 md:py-4">
              <p className="text-sm text-humo">{foto.alt}</p>
              {fotos.length > 1 && (
                <div className="flex gap-8 text-[15px] font-medium">
                  <button type="button" onClick={() => mover(-1)} className="enlace inline-flex min-h-11 cursor-pointer items-center">
                    Anterior
                  </button>
                  <button type="button" onClick={() => mover(1)} className="enlace inline-flex min-h-11 cursor-pointer items-center">
                    Siguiente
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </Contexto.Provider>
  );
}

/** Envuelve una miniatura y la abre en el visor. */
export function BotonFoto({ grupo, i, children, className = "" }: { grupo: string; i: number; children: ReactNode; className?: string }) {
  const abrir = useContext(Contexto);
  return (
    <button
      type="button"
      data-foto={`${grupo}-${i}`}
      aria-haspopup="dialog"
      onClick={(e) => abrir(grupo, i, e.currentTarget)}
      className={`block w-full cursor-zoom-in ${className}`}
    >
      {children}
    </button>
  );
}
