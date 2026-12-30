"use client";

import dynamic from "next/dynamic";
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

const personas = (n: number) => `${n} ${n === 1 ? "persona" : "personas"}`;

/** Enlace a Kick del encabezado: se vuelve rojo cuando hay directo. */
export function PastillaEnVivo() {
  const e = useEstadoKick();
  if (!e?.enVivo) {
    return (
      <a
        href={KICK.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-11 items-center border border-tiza/40 px-4 text-[15px] font-medium transition hover:border-tiza"
      >
        Kick
      </a>
    );
  }
  return (
    <a
      href={KICK.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-11 items-center gap-2.5 whitespace-nowrap bg-rojo px-4 text-[15px] font-semibold text-noche"
      aria-label={e.espectadores > 0 ? `Ver en vivo en Kick, ${personas(e.espectadores)} viendo` : "Ver en vivo en Kick"}
    >
      <span className="late h-2 w-2 rounded-full bg-noche" />
      Ver en vivo
    </a>
  );
}

/** Estado del taller dentro de la sección roja. */
export function EstadoTaller() {
  const e = useEstadoKick();
  if (e?.enVivo) {
    return (
      <p className="mt-8 flex items-start gap-3 text-lg font-semibold leading-snug md:text-xl">
        <span className="late mt-2 h-2.5 w-2.5 flex-none rounded-full bg-noche" />
        <span>
          {e.espectadores > 0 ? `Abierto ahora, con ${personas(e.espectadores)} viendo.` : "Abierto ahora. Entra, que está en vivo."}
          {e.titulo && <span className="mt-1 block font-normal">{e.titulo}</span>}
        </span>
      </p>
    );
  }
  return (
    <p className="mt-8 max-w-[40ch] text-lg leading-snug md:text-xl">
      Cerrado ahora. Sigue el canal y Kick te avisa cuando abra.
    </p>
  );
}

type ClipDatos = { src: string; poster: string; alt: string };

/** Lado visual de la sección: el directo cuando hay, clips del taller cuando no. */
export function MediaTaller({ clips }: { clips: ClipDatos[] }) {
  const e = useEstadoKick();
  if (e?.enVivo) {
    return (
      <div className="relative aspect-video w-full self-center bg-noche">
        <ReproductorKick />
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-3 gap-3 self-center md:gap-4" aria-label="Clips del taller">
      {clips.map((c, i) => (
        <li key={c.src} className={i === 1 ? "md:-translate-y-10" : undefined}>
          <Clip {...c} />
        </li>
      ))}
    </ul>
  );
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
    <button
      type="button"
      onClick={() => setActivo(true)}
      className="group absolute inset-0 flex h-full w-full cursor-pointer items-center justify-center bg-noche"
      aria-label="Cargar el directo de Kick"
    >
      <span className="boton-claro gap-3">
        <span aria-hidden="true" className="text-xs">▶</span> Ver el directo aquí
      </span>
    </button>
  );
}

/** Clips que se reproducen solos cuando entran en pantalla. */
export function Clip({ src, poster, alt }: ClipDatos) {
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
      className="aspect-[276/480] w-full bg-noche object-cover"
    />
  );
}

export function BotonRunner() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="enlace inline-flex min-h-11 cursor-pointer items-center self-start text-[15px] font-medium">
        Jugar Cromo Runner
      </button>
      {abierto && <CromoRunner onClose={() => setAbierto(false)} />}
    </>
  );
}
