/** Un botón de camisa: vacío mientras falta la lección, cosido con hilo rojo cuando la termina. */
export function Boton({ cosido, anima = false, claro = true, className = "" }: { cosido: boolean; anima?: boolean; claro?: boolean; className?: string }) {
  const cara = claro ? "#ecebe8" : "#000", borde = claro ? "#bdbbb5" : "#3a3a3a", hueco = claro ? "#000" : "#ecebe8";
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {cosido ? (
        <>
          <circle cx={50} cy={50} r={47} fill={cara} />
          <circle cx={50} cy={50} r={36} fill="none" stroke={borde} strokeWidth={3} />
        </>
      ) : <circle cx={50} cy={50} r={45} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={3} strokeDasharray="9 7.1" strokeLinecap="round" />}
      {[[38, 38], [62, 38], [62, 62], [38, 62]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={cosido ? 5.5 : 4} fill={cosido ? hueco : "currentColor"} fillOpacity={cosido ? 1 : 0.5} />)}
      {cosido && (
        <g stroke="#ee1c25" strokeWidth={6.5} strokeLinecap="round" fill="none">
          <path d="M38 38L62 62" pathLength={1} className={anima ? "puntada-1" : undefined} />
          <path d="M62 38L38 62" pathLength={1} className={anima ? "puntada-2" : undefined} />
        </g>
      )}
    </svg>
  );
}
