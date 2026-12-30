"use client";

import { memo } from "react";
import type { Trazo } from "@/lib/taller/datos";
import { SELLO } from "@/lib/taller/sello";
import { alSello, camino, flechas, letra, margen } from "@/lib/taller/trazos";

export const ANCHOS = [0, 1.2, 2, 3.6];

/** Lo dibujado, en milímetros. Lo usan la mesa y las demostraciones del tutorial. Las medidas puestas van aparte, encima de todo. */
export const Capa = memo(function Capa({ els, sel = "" }: { els: Trazo[]; sel?: string }) {
  const orden = [...els.filter((e) => e.t === "foto"), ...els.filter((e) => e.t !== "foto")];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {orden.map((e) => {
        const s = e.id === sel;
        if (e.t === "foto") return (
          <g key={e.id}>
            <image href={e.s} x={e.p[0]} y={e.p[1]} width={e.p[2]} height={e.p[3]} opacity={e.o ?? 1} preserveAspectRatio="none" style={e.k ? { mixBlendMode: "multiply" } : undefined} />
            {s && <rect x={e.p[0]} y={e.p[1]} width={e.p[2]} height={e.p[3]} stroke="#ee1c25" strokeWidth={2} strokeDasharray={e.fijo ? "6 4" : undefined} vectorEffect="non-scaling-stroke" />}
          </g>
        );
        if (e.f === "medida") return null;
        if (e.t === "sello") return <path key={e.id} d={SELLO} fill={e.c} stroke="none" transform={alSello(e)} />;
        if (e.t === "nota") return (
          <text key={e.id} x={e.p[0]} y={e.p[1]} fontSize={letra(e)} fill={e.c} stroke="none" transform={e.a ? `rotate(${e.a} ${e.p[0]} ${e.p[1]})` : undefined}>
            {(e.s ?? "").split("\n").map((l, i) => <tspan key={i} x={e.p[0]} dy={i ? letra(e) * 1.2 : 0}>{l}</tspan>)}
          </text>
        );
        const m = margen(e), f = flechas(e);
        return (
          <g key={e.id}>
            <path d={camino(e)} stroke={e.c} strokeWidth={ANCHOS[e.w ?? 2] + (s ? 1.4 : 0)} strokeDasharray={e.g ? "7 5" : undefined} vectorEffect="non-scaling-stroke" />
            {m && <path d={m} stroke={e.c} strokeWidth={1.2} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />}
            {f && <path d={f} fill={e.c} stroke="none" />}
          </g>
        );
      })}
    </g>
  );
});
