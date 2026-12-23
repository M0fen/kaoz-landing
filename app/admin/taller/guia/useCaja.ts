"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export type Caja = { x: number; y: number; w: number; h: number };

/** Dónde está en pantalla un control de la mesa (por su data-guia), siguiéndolo si se mueve. Con traer, lo pone a la vista. */
export function useCaja(clave: string | undefined, traer = false): Caja | null {
  const [v, setV] = useState<{ clave: string; caja: Caja } | null>(null);
  useEffect(() => {
    if (!clave) return;
    let id = 0, antes = "", intentos = traer ? 0 : 3, ultimo = 0;
    const ver = () => {
      const el = document.querySelector(`[data-guia="${clave}"]`), b = el?.getBoundingClientRect();
      if (el && b && b.width > 0) {
        // Se trae a la vista al aparecer; si algo cortó el viaje y sigue por fuera, se intenta un par de veces más
        const fuera = b.top < 0 || b.left < 0 || b.bottom > window.innerHeight || b.right > window.innerWidth, ya = performance.now();
        if (intentos < 3 && ya - ultimo > 800 && (intentos === 0 || fuera)) { intentos++; ultimo = ya; el.scrollIntoView({ block: "nearest", inline: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
        const t = [b.left, b.top, b.width, b.height].map((n) => Math.round(n)).join();
        if (t !== antes) { antes = t; setV({ clave, caja: { x: b.left, y: b.top, w: b.width, h: b.height } }); }
      } else if (antes) { antes = ""; setV(null); }
      id = requestAnimationFrame(ver);
    };
    id = requestAnimationFrame(ver);
    return () => cancelAnimationFrame(id);
  }, [clave, traer]);
  return v && v.clave === clave ? v.caja : null;
}

const consulta = (q: string) => ({ oir: (f: () => void) => { const m = window.matchMedia(q); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, ver: () => window.matchMedia(q).matches });
const QUIETO = consulta("(prefers-reduced-motion: reduce)"), DEDO = consulta("(pointer: coarse)");
export const useQuieto = () => useSyncExternalStore(QUIETO.oir, QUIETO.ver, () => false);
export const useDedo = () => useSyncExternalStore(DEDO.oir, DEDO.ver, () => false);
