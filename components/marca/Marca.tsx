import type { CSSProperties } from "react";

/** Logo cromado (WebP con transparencia). */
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
