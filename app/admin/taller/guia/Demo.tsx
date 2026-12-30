"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Demo as Datos } from "@/lib/taller/guia/demos";
import { asasDeMarca } from "@/lib/taller/marcas";
import { leer } from "@/lib/taller/puntos";
import type { P } from "@/lib/taller/trazos";
import { Asas, Nodos } from "../Asas";
import { Capa } from "./Capa";
import { Fantasma } from "./Fantasma";
import { useDedo, useQuieto } from "./useCaja";
import "./guia.css";

const suave = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);

/** Una demostración en bucle, dibujada en vivo. Solo corre mientras se ve; con movimiento reducido muestra el resultado. */
export function Demo({ demo, nombre, ancho = 420, conPie = false, className = "" }: { demo: Datos; nombre: string; ancho?: number; conPie?: boolean; className?: string }) {
  const marco = useRef<SVGSVGElement>(null), quieto = useQuieto(), dedo = useDedo(), reja = useId(), [pos, setPos] = useState({ i: 0, t: 0 });
  useEffect(() => {
    if (quieto) return;
    let id = 0, desde = 0, i = 0;
    const cuadro = (ahora: number) => {
      const c = demo.cuadros[i];
      desde ||= ahora;
      const u = (ahora - desde) / c.ms;
      if (u >= 1) { i = (i + 1) % demo.cuadros.length; desde = ahora; setPos({ i, t: 0 }); }
      else if (typeof c.els === "function") setPos({ i, t: suave(u) });
      id = requestAnimationFrame(cuadro);
    };
    const ojo = new IntersectionObserver(([e]) => { cancelAnimationFrame(id); desde = 0; if (e.isIntersecting) id = requestAnimationFrame(cuadro); }, { threshold: 0.3 });
    ojo.observe(marco.current!);
    return () => { cancelAnimationFrame(id); ojo.disconnect(); };
  }, [demo, quieto]);

  const c = demo.cuadros[quieto ? demo.cuadros.length - 1 : pos.i] ?? demo.cuadros[0], [x, y, w, h] = demo.caja, u = w / ancho, centro: P = [x + w / 2, y + h / 2];
  const fina = ancho / w > 0.55, ya = quieto ? 1 : pos.t, els = typeof c.els === "function" ? c.els(ya) : c.els, texto = typeof c.texto === "function" ? c.texto(ya) : c.texto, hebra = c.nodos ? els.filter((e) => e.id === c.nodos).map(leer)[0] : null, marca = c.asas ? els.find((e) => e.id === c.asas) : undefined;
  return (
    <figure className={className}>
      <svg ref={marco} viewBox={demo.caja.join(" ")} role="img" aria-label={nombre} className="block w-full bg-white" style={{ aspectRatio: `${w} / ${h}` }}>
        <defs>
          <pattern id={`${reja}a`} width={10} height={10} patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#ececef" strokeWidth={1} vectorEffect="non-scaling-stroke" /></pattern>
          <pattern id={`${reja}b`} width={50} height={50} patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#d3d3d9" strokeWidth={1} vectorEffect="non-scaling-stroke" /></pattern>
        </defs>
        {fina && <rect x={x} y={y} width={w} height={h} fill={`url(#${reja}a)`} />}
        <rect x={x} y={y} width={w} height={h} fill={`url(#${reja}b)`} />
        <Capa els={els} />
        {c.bordes?.map(([q, color], i) => <path key={i} d={`M${q.map((p) => p.join(" ")).join("L")}`} fill="none" stroke={color} strokeWidth={6} strokeOpacity={0.6} strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
        {c.puntos?.map((p, i) => (
          <g key={i} transform={`translate(${p[0]} ${p[1]}) scale(${u})`}>
            <circle r={11} fill={i < (c.van ?? 0) ? "#ee1c25" : "#fff"} stroke="#000" strokeWidth={2} />
            <text y={4.6} textAnchor="middle" fontSize={13} fontWeight={700} fill="#000">{i + 1}</text>
          </g>
        ))}
        {hebra && <Nodos h={hebra} k={1 / u} />}
        {marca && <Asas a={asasDeMarca(marca, 1 / u)} k={1 / u} />}
        {texto && <text x={texto[1][0]} y={texto[1][1]} fontSize={19 * u} fontWeight={700} fill="#000" stroke="#fff" strokeWidth={5 * u} paintOrder="stroke" strokeLinejoin="round">{texto[0]}</text>}
        {c.gesto && !quieto && <Fantasma key={pos.i} g={c.gesto} px={(p) => p} dedo={dedo} centro={centro} u={u} />}
      </svg>
      {conPie && <figcaption className="mt-3 min-h-6 text-[15px] font-semibold" aria-hidden>{c.pie}</figcaption>}
    </figure>
  );
}
