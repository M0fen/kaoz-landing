"use client";

import { memo } from "react";
import { EN_PANTALLA, enCm, letrero, rotulables, separa, type Lado, type PiezaMedida } from "@/lib/taller/cotas";
import { ROJO_MEDIDA, separado, type Puesta } from "@/lib/taller/medir";

const AZUL = "#1456c4";
const HALO = { paintOrder: "stroke" as const, stroke: "#fff", strokeWidth: 4, strokeLinejoin: "round" as const };

/** Las medidas de las piezas sobre el dibujo. La letra se ve del mismo tamaño a cualquier acercamiento; k son píxeles por milímetro. */
export const Cotas = memo(function Cotas({ piezas, k, titulos = false, toca, marcado }: { piezas: PiezaMedida[]; k: number; titulos?: boolean; toca?: (p: PiezaMedida, l: Lado) => void; marcado?: Lado | null }) {
  const f = 1 / k;
  return (
    <g style={toca ? undefined : { pointerEvents: "none" }}>
      {piezas.map((p) => {
        // Donde no cabe el número, no se pone: al acercarse aparece
        const van = rotulables(p, EN_PANTALLA * f), hueco = titulos && p.ancho * k > 130 ? p.alto * k : 0, doble = hueco > 92 && p.ancho * k > 165;
        return (
          <g key={p.id}>
            {marcado && p.lados.includes(marcado) && <path d={`M${marcado.p.map((q) => q.join(" ")).join("L")}`} fill="none" stroke="#ee1c25" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
            {van.map((l, i) => {
              const t = letrero(l, separa(l) * f), si = marcado === l, s = `${l.cerrado ? "Contorno " : ""}${enCm(l.l)}`, w = s.length * 7.4 + 12;
              return (
                <g key={i} transform={`translate(${t.x} ${t.y}) rotate(${t.giro}) scale(${f})`} {...(toca ? { role: "button", tabIndex: 0, "data-guia": `cota-${p.n}-${Math.round(l.l)}`, "aria-label": `Pieza ${p.n}, lado de ${enCm(l.l)} centímetros`, className: "cursor-pointer", onClick: () => toca(p, l), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toca(p, l); } } } : {})}>
                  {toca && <rect x={-w / 2 - 6} y={-20} width={w + 12} height={40} fill="transparent" />}
                  {si && <rect x={-w / 2} y={-11} width={w} height={22} fill="#ee1c25" />}
                  <text textAnchor="middle" y={4.6} fontSize={13} fontWeight={600} fill={si ? "#000" : AZUL} {...(si ? {} : HALO)}>{s}</text>
                </g>
              );
            })}
            {hueco > 58 && (
              <g transform={`translate(${p.sitio[0]} ${p.sitio[1]}) scale(${f})`} fill={AZUL} textAnchor="middle" {...HALO}>
                <text y={doble ? -4 : 5} fontSize={15} fontWeight={700}>{p.n}. {p.nombre || "Pieza"}</text>
                {doble && <text y={14} fontSize={13} fontWeight={600}>{enCm(p.ancho)} × {enCm(p.alto)} cm</text>}
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
});

/** Las medidas que ella dejó puestas. Como las demás, la letra no cambia de tamaño al acercarse; van en rojo para distinguirlas. */
export const Puestas = memo(function Puestas({ van, k, sel = "" }: { van: Puesta[]; k: number; sel?: string }) {
  const f = 1 / k;
  return (
    <g style={{ pointerEvents: "none" }}>
      {van.map((p) => {
        const { l } = p, t = letrero(l, separado(p) * f), si = sel === p.id, s = enCm(l.l), w = s.length * 7.4 + 12, puntas = [l.p[0], l.p[l.p.length - 1]];
        return (
          <g key={p.id} data-guia={`puesta-${Math.round(l.l)}`}>
            {(p.recta || si) && <path d={`M${l.p.map((q) => q.join(" ")).join("L")}`} fill="none" stroke={p.recta ? ROJO_MEDIDA : "#ee1c25"} strokeWidth={p.recta ? (si ? 3 : 1.8) : 5} strokeDasharray={p.recta ? "7 5" : undefined} vectorEffect="non-scaling-stroke" />}
            {p.recta && <path d={puntas.map(([x, y]) => `M${x - l.n[0] * 7 * f} ${y - l.n[1] * 7 * f}L${x + l.n[0] * 7 * f} ${y + l.n[1] * 7 * f}`).join("")} stroke={ROJO_MEDIDA} strokeWidth={2} vectorEffect="non-scaling-stroke" />}
            <g transform={`translate(${t.x} ${t.y}) rotate(${t.giro}) scale(${f})`}>
              {si && <rect x={-w / 2} y={-11} width={w} height={22} fill="#ee1c25" />}
              <text textAnchor="middle" y={4.6} fontSize={13.5} fontWeight={700} fill={si ? "#000" : ROJO_MEDIDA} {...(si ? {} : HALO)}>{s}</text>
            </g>
          </g>
        );
      })}
    </g>
  );
});
