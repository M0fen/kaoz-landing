import type { P } from "@/lib/taller/trazos";
import type { Gesto } from "@/lib/taller/guia/tipos";

const FLECHA = "M0 0L0 20L5 15.6L8.4 23.4L12 21.8L8.6 14.2L15.2 14Z";

/** La mano que muestra el gesto: una yema en la tablet, el cursor en el computador. */
function Mano({ dedo }: { dedo: boolean }) {
  return dedo
    ? <><circle r={18} fill="#000" fillOpacity={0.14} /><circle r={13} fill="#fff" stroke="#000" strokeWidth={2.4} /></>
    : <path d={FLECHA} fill="#000" stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />;
}
const via = (q: P[]) => `M${q.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")}`;

/**
 * Un gesto dibujado sobre la mesa, en bucle: dónde tocar, de dónde a dónde arrastrar, cuántos dedos.
 * u agranda o encoge el dibujo cuando no se está en píxeles (las demostraciones usan milímetros).
 */
export function Fantasma({ g, px, dedo, centro, u = 1, quieto = false }: { g: Gesto; px: (p: P) => P; dedo: boolean; centro: P; u?: number; quieto?: boolean }) {
  if (g.t === "toca") {
    const [x, y] = px(g.p);
    return (
      <g transform={`translate(${x} ${y}) scale(${u})`}>
        <circle r={24} className={quieto ? undefined : "onda"} fill="none" stroke="#ee1c25" strokeWidth={3} />
        <g className={quieto ? undefined : "mano-toca"}><Mano dedo={dedo} /></g>
      </g>
    );
  }
  if (g.t === "arrastra" || g.t === "plano" || g.t === "traza") {
    const q = g.t === "traza" ? g.q.map(px) : [px(g.de), px(g.a)], d = via(q), fin = q[q.length - 1], dur = g.t === "traza" ? "3.4s" : "2.5s";
    return (
      <>
        <path d={d} fill="none" stroke="#fff" strokeOpacity={0.85} strokeWidth={6 * u} strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} fill="none" stroke="#ee1c25" strokeWidth={3 * u} strokeDasharray={`${9 * u} ${7 * u}`} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={fin[0]} cy={fin[1]} r={7 * u} fill="#fff" stroke="#ee1c25" strokeWidth={3 * u} />
        {quieto
          ? <g transform={`translate(${q[0][0]} ${q[0][1]}) scale(${u})`}><Mano dedo={dedo} /></g>
          : <g><animateMotion path={d} dur={dur} repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.16;0.74;1" /><g transform={`scale(${u})`}><Mano dedo={dedo} /></g></g>}
      </>
    );
  }
  if (g.t === "dedos") {
    const n = g.n, dx = [-34, 34, 0].slice(0, n), dy = n === 3 ? [6, 6, -22] : [0, 0];
    return (
      <g transform={`translate(${centro[0]} ${centro[1]}) scale(${u})`}>
        {dx.map((x, i) => g.que === "abre"
          ? <g key={i} className={quieto ? undefined : i ? "dedo-abre" : "dedo-abre-izq"} transform={quieto ? `translate(${x} 0)` : undefined}><circle r={24} fill="#000" fillOpacity={0.14} /><circle r={18} fill="#fff" stroke="#000" strokeWidth={2.6} /></g>
          : (
            <g key={i} transform={`translate(${x} ${dy[i]})`}>
              <circle r={27} className={quieto ? undefined : "onda-corta"} fill="none" stroke="#ee1c25" strokeWidth={3} />
              <g className={quieto ? undefined : "dedo-toca"}><circle r={24} fill="#000" fillOpacity={0.14} /><circle r={18} fill="#fff" stroke="#000" strokeWidth={2.6} /></g>
            </g>
          ))}
      </g>
    );
  }
  return (
    <g transform={`translate(${centro[0]} ${centro[1]}) scale(${u})`} fill="#fff" stroke="#000" strokeWidth={2.6}>
      <rect x={-23} y={-36} width={46} height={72} rx={23} />
      <path d="M0 -36V-6M-23 -6H23" fill="none" />
      <rect x={-4} y={-27} width={8} height={15} rx={4} fill="#ee1c25" stroke="none" className={quieto ? undefined : "rueda-gira"} />
      <path d="M38 -10L46 -20L54 -10" fill="none" stroke="#ee1c25" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
