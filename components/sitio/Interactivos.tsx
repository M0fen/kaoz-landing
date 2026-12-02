"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { KICK } from "@/lib/config";

const CromoRunner = dynamic(() => import("@/components/CromoRunner"), { ssr: false });

type Estado = { configurado: boolean; enVivo: boolean; espectadores: number; titulo: string; categoria: string };

function useEstadoKick() {
  const [estado, setEstado] = useState<Estado | null>(null);
  useEffect(() => {
    let vivo = true;
    const leer = () =>
      fetch("/api/kick/status")
        .then((r) => r.json())
        .then((e: Estado) => vivo && setEstado(e))
        .catch(() => {});
    leer();
    const t = setInterval(leer, 60_000);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, []);
  return estado;
}

/** Pastilla EN VIVO del encabezado: solo aparece cuando hay directo. */
export function PastillaEnVivo() {
  const e = useEstadoKick();
  if (!e?.enVivo) {
    return (
      <a href={KICK.url} target="_blank" rel="noopener noreferrer" className="rotulo border border-plata/40 px-3 py-2 text-[11px] text-plata hover:border-hilo">
        Kick
      </a>
    );
  }
  return (
    <a
      href={KICK.url}
      target="_blank"
      rel="noopener noreferrer"
      className="rotulo inline-flex items-center gap-2 bg-hilo px-3 py-2 text-[11px] text-plata"
      aria-label={`En vivo en Kick, ${e.espectadores} personas viendo`}
    >
      <span className="late h-2 w-2 rounded-full bg-plata" />
      En vivo · {e.espectadores}
    </a>
  );
}

/** Línea de estado de la sección En vivo. */
export function LineaEstado() {
  const e = useEstadoKick();
  if (e?.enVivo) {
    return (
      <p className="rotulo text-xs text-plata md:text-sm">
        <span className="late mr-2 inline-block h-2.5 w-2.5 rounded-full bg-hilo align-middle" />
        En vivo ahora · {e.espectadores} {e.espectadores === 1 ? "persona" : "personas"}
        {e.titulo && <span className="mt-2 block normal-case tracking-normal text-tenue">{e.titulo}</span>}
      </p>
    );
  }
  return <p className="rotulo text-xs text-tenue md:text-sm">Taller cerrado por ahora · sigue el canal y Kick te avisa</p>;
}

/** Reproductor de Kick con fachada: el iframe solo carga al dar clic. */
export function ReproductorKick() {
  const [activo, setActivo] = useState(false);
  if (activo) {
    return (
      <iframe
        src={`${KICK.embed}?autoplay=true&muted=false`}
        title="Directo de Doble Eme en Kick"
        className="absolute inset-0 h-full w-full"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return (
    <button type="button" onClick={() => setActivo(true)} className="group absolute inset-0 h-full w-full cursor-pointer" aria-label="Cargar el directo de Kick">
      <Image src="/marca/kv-b.webp" alt="" fill sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover opacity-80 transition group-hover:opacity-100" />
      <span className="absolute inset-0 bg-gradient-to-t from-negro/80 via-negro/10 to-transparent" />
      <span className="rotulo absolute bottom-6 left-6 inline-flex items-center gap-3 bg-hilo px-5 py-3 text-xs text-plata md:bottom-8 md:left-8">
        <span aria-hidden="true">▶</span> Ver el directo
      </span>
    </button>
  );
}

/** Clips que se reproducen solos cuando entran en pantalla. */
export function Clip({ src, poster, alt }: { src: string; poster: string; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducir) return;
    const io = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) void v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={alt}
      className="aspect-[276/480] w-full bg-grafito object-cover"
    />
  );
}

export function BotonRunner() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="rotulo border border-plata/50 px-5 py-3 text-xs text-plata transition hover:border-hilo hover:text-hilo-texto"
      >
        Jugar Cromo Runner
      </button>
      {abierto && <CromoRunner onClose={() => setAbierto(false)} />}
    </>
  );
}
