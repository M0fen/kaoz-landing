"use client";

import { camino, puntos, type P } from "@/lib/taller/trazos";
import type { Estado } from "@/lib/taller/guia/motor";
import type { Foto } from "@/lib/taller/guia/mira";
import { Fantasma } from "./Fantasma";
import { useCaja, useQuieto, type Caja } from "./useCaja";

/** El aro de puntadas alrededor de un control, y la etiqueta con lo que hay que escribir o elegir. */
export function Aro({ caja: c, texto, quieto }: { caja: Caja; texto?: string; quieto: boolean }) {
  const m = 5, x = Math.max(3, c.x - m), y = Math.max(3, c.y - m), w = Math.min(window.innerWidth - 3, c.x + c.w + m) - x, h = Math.min(window.innerHeight - 3, c.y + c.h + m) - y;
  if (w < 8 || h < 8) return null;
  const ancho = (texto?.length ?? 0) * 9.4 + 26, tx = Math.min(window.innerWidth - ancho - 6, Math.max(6, x + w / 2 - ancho / 2)), arriba = y + h + 70 > window.innerHeight, ty = arriba ? y - 46 : y + h + 12;
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="#fff" strokeWidth={6} />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="#ee1c25" strokeWidth={4} strokeDasharray="12 8" strokeLinecap="butt" className={quieto ? undefined : "aro"} />
      {texto && (
        <g>
          <path d={arriba ? `M${x + w / 2 - 8} ${ty + 33}l8 9l8 -9z` : `M${x + w / 2 - 8} ${ty + 1}l8 -9l8 9z`} fill="#ee1c25" />
          <rect x={tx} y={ty} width={ancho} height={34} fill="#ee1c25" />
          <text x={tx + ancho / 2} y={ty + 23} textAnchor="middle" fontSize={17} fontWeight={700} fill="#000">{texto}</text>
        </g>
      )}
    </>
  );
}

export function Senales({ e, f }: { e: Estado; f: Foto }) {
  const quieto = useQuieto(), p = e.pista, paso = e.leccion?.pasos[e.n], ver = e.fase === "paso" && e.muestra && f.quieto;
  const blanco = useCaja(ver ? p.senala : undefined, "siempre"), hoy = useCaja(ver && p.senala ? "g-puntada" : undefined), tira = useCaja(ver && p.senala ? "g-tira" : undefined);
  const lienzo = useCaja("lienzo"), enTela = ver && p.gesto?.t === "plano", plano = useCaja(enTela ? "c-plano" : undefined), agarre = useCaja(enTela ? "c-agarre" : undefined, "centro"), enFoto = ver && p.gesto?.t === "foto", prenda = useCaja(enFoto ? "p-lienzo" : undefined, "centro");
  const sobre = lienzo && !f.corte && !f.ficha && !f.imprime && !f.copia, v = f.vista;
  const px = ([x, y]: P): P => [(lienzo?.x ?? 0) + v.x + x * v.k, (lienzo?.y ?? 0) + v.y + y * v.k];
  const van = f.tmp?.t === "pieza" ? puntos({ ...f.tmp, t: "linea" }).length : 0, marcas = paso?.puntos, abierta = e.fase === "paso" && marcas && !(e.pista.senala === "deshacer" && !f.tmp);
  const g = p.gesto, enPlano = g?.t === "plano";
  const texto = p.escribe ? `Escribe ${p.escribe}` : p.elige ? `Elige ${p.elige[1]}` : undefined;
  return (
    <svg className="pointer-events-none fixed inset-0 z-[60] h-full w-full" aria-hidden>
      {lienzo && <defs><clipPath id="g-lienzo"><rect x={lienzo.x} y={lienzo.y} width={lienzo.w} height={lienzo.h} /></clipPath></defs>}
      {sobre && (
        <g clipPath="url(#g-lienzo)">
          {e.fase === "paso" && paso?.modelo && <g transform={`translate(${lienzo.x + v.x} ${lienzo.y + v.y}) scale(${v.k})`}>{paso.modelo.map((m) => <path key={m.id} d={camino(m)} fill="#ee1c25" fillOpacity={0.05} stroke="#8f8f96" strokeWidth={2} strokeDasharray="4 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}</g>}
          {abierta && marcas.map((m, i) => {
            const [x, y] = px(m), ya = i < van, toca = i === van || (van >= marcas.length && i === 0);
            return ya && !toca ? null : (
              <g key={i} transform={`translate(${x} ${y})`}>
                {toca && !quieto && <circle r={19} className="onda" fill="none" stroke="#ee1c25" strokeWidth={3} />}
                <circle r={14} fill={toca ? "#ee1c25" : "#fff"} stroke={toca ? "#fff" : "#000"} strokeWidth={2} />
                <text y={5.5} textAnchor="middle" fontSize={16} fontWeight={700} fill="#000">{i + 1}</text>
              </g>
            );
          })}
          {ver && g && !enPlano && !(g.t === "toca" && abierta) && <Fantasma g={g} px={px} dedo={f.tactil} centro={[lienzo.x + lienzo.w / 2, lienzo.y + lienzo.h / 2]} quieto={quieto} />}
        </g>
      )}
      {ver && g && enPlano && plano && agarre && !agarre.fuera && <Fantasma g={g} px={(q) => [plano.x + q[0], plano.y + q[1]]} dedo={f.tactil} centro={[0, 0]} quieto={quieto} />}
      {g?.t === "foto" && enFoto && prenda && f.copia && <Fantasma g={{ t: "traza", q: g.q }} px={([x, y]) => [prenda.x + f.copia!.vista.x + x * f.copia!.vista.k, prenda.y + f.copia!.vista.y + y * f.copia!.vista.k]} dedo={f.tactil} centro={[0, 0]} quieto={quieto} />}
      {ver && blanco && !blanco.fuera && (
        <>
          {hoy && tira && <Hebra key={`${e.n}${p.senala}`} de={[hoy.x + hoy.w / 2, tira.y + tira.h - 12]} a={blanco} quieto={quieto} />}
          <Aro caja={blanco} texto={texto} quieto={quieto} />
        </>
      )}
    </svg>
  );
}

/** El hilo que sale de la tira, debajo de la puntada que se está cosiendo, y llega al botón que hay que tocar. */
function Hebra({ de: [x0, y0], a, quieto }: { de: P; a: Caja; quieto: boolean }) {
  const debajo = a.y > y0, x1 = a.x + a.w / 2, y1 = debajo ? a.y - 5 : a.y + a.h + 5, k = Math.max(40, Math.abs(y1 - y0) * 0.55);
  const d = `M${x0} ${y0}C${x0} ${y0 + k} ${x1} ${y1 - (debajo ? k : -k)} ${x1} ${y1}`;
  return quieto ? null : (
    <g className="hebra">
      <defs><mask id="g-hebra" maskUnits="userSpaceOnUse" x={0} y={0} width="100%" height="100%"><path d={d} pathLength={1} fill="none" stroke="#fff" strokeWidth={12} className="hebra-corre" /></mask></defs>
      <g mask="url(#g-hebra)" fill="none" strokeLinecap="round"><path d={d} stroke="#fff" strokeWidth={6} strokeOpacity={0.9} /><path d={d} stroke="#ee1c25" strokeWidth={3} strokeDasharray="11 8" /></g>
    </g>
  );
}
