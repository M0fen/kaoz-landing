"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/** Con fuera, el control existe pero una barra que se desliza lo tiene escondido. */
export type Caja = { x: number; y: number; w: number; h: number; fuera?: boolean };

/** Las barras y hojas que se deslizan recortan lo que llevan adentro: por ellas un control puede existir y no verse. */
function recortes(el: Element): Element[] {
  const o: Element[] = [];
  for (let p = el.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(s.overflowX + s.overflowY)) o.push(p); }
  return o;
}
/** Qué parte del control se alcanza a ver, de 0 a 1. */
function seVe(b: DOMRect, por: Element[]): number {
  let x0 = Math.max(0, b.left), y0 = Math.max(0, b.top), x1 = Math.min(window.innerWidth, b.right), y1 = Math.min(window.innerHeight, b.bottom);
  for (const p of por) { const r = p.getBoundingClientRect(); x0 = Math.max(x0, r.left); y0 = Math.max(y0, r.top); x1 = Math.min(x1, r.right); y1 = Math.min(y1, r.bottom); }
  return (Math.max(0, x1 - x0) * Math.max(0, y1 - y0)) / (b.width * b.height);
}

const escribiendo = (menos: Element) => { const e = document.activeElement; return Boolean(e) && e !== menos && e!.matches("input, textarea, select"); };

/**
 * Dónde está en pantalla un control de la mesa (por su data-guia), siguiéndolo si se mueve.
 * Con traer, lo pone a la vista (en el centro, si se pide así) y, si ella desliza la barra y lo esconde, a los dos segundos de quietud lo vuelve a traer.
 */
export function useCaja(clave: string | undefined, traer: "" | "siempre" | "centro" = ""): Caja | null {
  const [v, setV] = useState<{ clave: string; caja: Caja } | null>(null);
  useEffect(() => {
    if (!clave) return;
    let id = 0, antes = "", el: Element | null = null, por: Element[] = [], traido = false, movio = 0, enVano = "";
    const ver = () => {
      const hoy = document.querySelector(`[data-guia="${clave}"]`), b = hoy?.getBoundingClientRect(), ya = performance.now();
      if (hoy !== el) { el = hoy; por = hoy && traer ? recortes(hoy) : []; traido = false; enVano = ""; }
      if (el && b && b.width > 0) {
        const t = [b.left, b.top, b.width, b.height].map((n) => Math.round(n)).join(), parte = traer ? seVe(b, por) : 1, fuera = parte < 0.45, firma = `${t}${fuera}`;
        if (firma !== antes) { antes = firma; movio = ya; enVano = ""; setV({ clave, caja: { x: b.left, y: b.top, w: b.width, h: b.height, fuera } }); }
        // Si ya se intentó desde ahí y no se movió, no hay cómo mostrarlo: no se insiste. Tampoco mientras escribe en otra casilla
        if (traer && t !== enVano && (!traido || (parte < 0.9 && ya - movio > 1800 && !escribiendo(el)))) { traido = true; enVano = t; movio = ya; el.scrollIntoView({ block: traer === "centro" ? "center" : "nearest", inline: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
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
