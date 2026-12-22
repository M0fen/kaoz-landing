"use client";

import { useEffect, useState, useTransition } from "react";
import { docValido, type Doc } from "@/lib/taller/datos";
import { guardarTaller } from "./acciones";

export const LOCAL = "doble-eme:taller";
export type Aviso = { error: boolean; texto: string } | null;

/** El documento del taller. Sin almacenamiento en Vercel queda en este navegador. */
export function useDoc(inicial: Doc, nube: boolean) {
  const [doc, setDoc] = useState(inicial);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [ocupado, iniciar] = useTransition();
  useEffect(() => {
    if (nube) return;
    try {
      const d = localStorage.getItem(LOCAL);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lo guardado en el navegador solo existe después de cargar
      if (d) setDoc(docValido(JSON.parse(d)));
    } catch {}
  }, [nube]);
  const guardar = (nuevo: Doc, hecho: string, nubeF: (d: Doc) => Promise<{ ok: boolean; error?: string }> = guardarTaller, hechoF?: () => void) =>
    iniciar(async () => {
      if (!nube) {
        try {
          localStorage.setItem(LOCAL, JSON.stringify(nuevo));
          setDoc(nuevo);
          setAviso({ error: false, texto: `${hecho} Queda solo en este navegador.` });
          hechoF?.();
        } catch {
          setAviso({ error: true, texto: "Este navegador no dejó guardar." });
        }
        return;
      }
      const r = await nubeF(nuevo);
      if (r.ok) { setDoc(nuevo); setAviso({ error: false, texto: hecho }); hechoF?.(); }
      else setAviso({ error: true, texto: r.error ?? "No se pudo guardar. Intenta de nuevo." });
    });
  return { doc, guardar, aviso, setAviso, ocupado };
}
