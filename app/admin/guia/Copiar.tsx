"use client";

import { useState } from "react";

/** Bloque de texto con botón para copiarlo. */
export function Copiar({ titulo, texto }: { titulo?: string; texto: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="border border-tiza/20 bg-[#0c0c0c] p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {titulo && <p className="text-[15px] font-semibold">{titulo}</p>}
          <p className="mt-1 whitespace-pre-line break-words text-[15px] leading-relaxed text-tiza/85">{texto}</p>
        </div>
        <button
          type="button"
          className="enlace inline-flex min-h-11 flex-none cursor-pointer items-center text-[15px] font-medium"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(texto);
              setCopiado(true);
              setTimeout(() => setCopiado(false), 1800);
            } catch {}
          }}
        >
          {copiado ? "Copiado" : "Copiar"}
        </button>
      </div>
    </div>
  );
}
