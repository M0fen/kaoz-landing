import type { CSSProperties, ReactNode } from "react";

/* Recursos gráficos de Doble Eme: puntada, pieza de patrón, etiqueta, EN VIVO y logo. */

type PuntadaProps = {
  ancho: number;
  grosor?: 2 | 4;
  zigzag?: boolean;
  animada?: boolean;
  corre?: boolean;
  className?: string;
  style?: CSSProperties;
};

/** La puntada roja. Recta (stroke-dasharray) o en zigzag como el logo. */
export function Puntada({ ancho, grosor = 4, zigzag = false, animada = false, corre = false, className, style }: PuntadaProps) {
  const patron = grosor === 4 ? "18 10" : "9 5";
  const alto = zigzag ? 28 : grosor * 2 + 2;
  const y = alto / 2;
  let d = `M${grosor} ${y} H${ancho - grosor}`;
  if (zigzag) {
    const paso = 16;
    const puntos: string[] = [];
    for (let x = grosor, i = 0; x <= ancho - grosor; x += paso, i++) puntos.push(`${x} ${i % 2 ? y + 9 : y - 9}`);
    d = `M${puntos.join(" L")}`;
  }
  const largo = zigzag ? Math.ceil(ancho * 1.6) : ancho;
  return (
    <svg
      width={ancho}
      height={alto}
      viewBox={`0 0 ${ancho} ${alto}`}
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke="var(--color-hilo)"
        strokeWidth={grosor}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={zigzag ? undefined : patron}
        style={
          animada
            ? ({ ["--largo" as string]: largo, strokeDasharray: largo, animation: "coser 1.4s cubic-bezier(.6,0,.2,1) both" } as CSSProperties)
            : corre
              ? { animation: "hilo-corre 0.9s linear infinite" }
              : undefined
        }
      />
    </svg>
  );
}

type PiezaProps = {
  ancho: number;
  alto: number;
  rotulo: string;
  className?: string;
  style?: CSSProperties;
  fondo?: boolean;
  lineaHilo?: boolean;
  children?: ReactNode;
};

/** Marco de cámara como pieza de patrón: corte, costura, piquetes y línea de hilo. */
export function Pieza({ ancho: w, alto: h, rotulo, className, style, fondo = false, lineaHilo = true, children }: PiezaProps) {
  const m = 10;
  const piquete = (x: number, y: number, dir: "arriba" | "abajo" | "izq" | "der") => {
    const s = 8;
    if (dir === "arriba") return `M${x - s} ${y} L${x} ${y + s * 1.4} L${x + s} ${y}`;
    if (dir === "abajo") return `M${x - s} ${y} L${x} ${y - s * 1.4} L${x + s} ${y}`;
    if (dir === "izq") return `M${x} ${y - s} L${x + s * 1.4} ${y} L${x} ${y + s}`;
    return `M${x} ${y - s} L${x - s * 1.4} ${y} L${x} ${y + s}`;
  };
  const hiloY = h - 34;
  const hiloX0 = w / 2 - Math.min(160, w / 4);
  const hiloX1 = w / 2 + Math.min(160, w / 4);
  return (
    <div className={className} style={{ position: "absolute", width: w, height: h, ...style }}>
      {fondo && <div style={{ position: "absolute", inset: 0, background: "var(--color-grafito)" }} />}
      {children}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
        aria-hidden="true"
      >
        <rect x="1" y="1" width={w - 2} height={h - 2} fill="none" stroke="var(--color-plata)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <rect
          x={m}
          y={m}
          width={w - m * 2}
          height={h - m * 2}
          fill="none"
          stroke="rgb(232 232 230 / .55)"
          strokeWidth="1"
          strokeDasharray="7 6"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={[piquete(w * 0.25, 0, "arriba"), piquete(w * 0.75, 0, "arriba"), piquete(w * 0.5, h, "abajo"), piquete(0, h / 2, "izq"), piquete(w, h / 2, "der")].join(" ")}
          fill="none"
          stroke="var(--color-plata)"
          strokeWidth="2"
        />
        {lineaHilo && h > 200 && (
          <path
            d={`M${hiloX0} ${hiloY} H${hiloX1} M${hiloX0} ${hiloY} l10 -6 M${hiloX0} ${hiloY} l10 6 M${hiloX1} ${hiloY} l-10 -6 M${hiloX1} ${hiloY} l-10 6`}
            fill="none"
            stroke="rgb(232 232 230 / .5)"
            strokeWidth="1.5"
          />
        )}
        <rect x="-1" y="-1" width="26" height="4" fill="var(--color-hilo)" />
      </svg>
      <div
        className="rotulo"
        style={{
          position: "absolute",
          left: 22,
          top: 20,
          fontSize: 12,
          color: "var(--color-plata)",
          background: "rgb(5 5 5 / .72)",
          padding: "4px 8px",
        }}
      >
        {rotulo}
      </div>
    </div>
  );
}

export function EnVivo({ escena, tamano = 16 }: { escena?: string; tamano?: number }) {
  return (
    <span className="rotulo" style={{ display: "inline-flex", alignItems: "center", gap: tamano * 0.7, fontSize: tamano }}>
      <span
        className="late"
        style={{ width: tamano * 0.75, height: tamano * 0.75, borderRadius: 9999, background: "var(--color-hilo)" }}
      />
      <span style={{ color: "var(--color-plata)" }}>En vivo</span>
      {escena && <span style={{ color: "var(--color-hilo-texto)" }}>{"// "}{escena}</span>}
    </span>
  );
}

export function Etiqueta({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`etiqueta ${className ?? ""}`} style={style}>
      {children}
    </div>
  );
}

export function Firma({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <span className={`firma-jp ${className ?? ""}`} style={style} lang="ja">
      ダブル・エム
    </span>
  );
}

/** Logo cromado (PNG/WebP con transparencia). */
export function LogoCromo({ ancho, className, style, prioridad = false }: { ancho: number; className?: string; style?: CSSProperties; prioridad?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/marca/cromo.webp"
      alt="Doble Eme"
      width={ancho}
      height={Math.round(ancho * 0.711)}
      className={className}
      style={style}
      loading={prioridad ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
