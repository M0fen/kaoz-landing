import type { asasDeMarca } from "@/lib/taller/marcas";
import type { Hebra } from "@/lib/taller/puntos";

// De dónde se agarra lo elegido. Lo usan la mesa y las demostraciones; k son píxeles por milímetro.

/** Los puntos de una línea o de una pieza: cuadrado donde quiebra, redondo por donde pasa en curva. */
export function Nodos({ h, k, punto = -1 }: { h: Hebra; k: number; punto?: number }) {
  return h.nodos.map((x, i) => {
    const s = (i === punto ? 12.15 : 9) / k, pinta = { fill: i === punto ? "#ee1c25" : "#fff", stroke: i === punto ? "#000" : "#ee1c25", strokeWidth: 2, vectorEffect: "non-scaling-stroke" as const };
    return x.curvo ? <circle key={i} cx={x.p[0]} cy={x.p[1]} r={s} {...pinta} /> : <rect key={i} x={x.p[0] - s * 0.9} y={x.p[1] - s * 0.9} width={s * 1.8} height={s * 1.8} {...pinta} />;
  });
}

/** Las asas de una etiqueta, un sello o un piquete: con la redonda se gira y con la cuadrada cambia de tamaño. */
export function Asas({ a, k, girando = false }: { a: ReturnType<typeof asasDeMarca>; k: number; girando?: boolean }) {
  const r = 9 / k, une = `M${a.de.join(" ")}L${a.giro.join(" ")}`;
  return (
    <g stroke="#ee1c25" strokeWidth={2} fill="#fff">
      {a.marco.length > 0 && <path d={`M${a.marco.map((p) => p.join(" ")).join("L")}Z`} fill="none" strokeDasharray="5 4" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />}
      <path d={a.marco.length ? une : `${une}M${2 * a.centro[0] - a.de[0]} ${2 * a.centro[1] - a.de[1]}L${a.tam.join(" ")}`} vectorEffect="non-scaling-stroke" />
      <circle cx={a.giro[0]} cy={a.giro[1]} r={r * 1.25} fill={girando ? "#ee1c25" : "#fff"} vectorEffect="non-scaling-stroke" />
      <path d="M4.6 -3.2A5.6 5.6 0 1 0 5.6 1.2M5.2 -6.2L4.9 -2.8L1.6 -3.2" transform={`translate(${a.giro[0]} ${a.giro[1]}) scale(${1 / k})`} fill="none" stroke={girando ? "#000" : "#ee1c25"} strokeWidth={1.8} />
      <rect x={a.tam[0] - r} y={a.tam[1] - r} width={r * 2} height={r * 2} vectorEffect="non-scaling-stroke" />
    </g>
  );
}
