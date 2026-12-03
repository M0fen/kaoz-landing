"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { EMOTE_URL } from "@/lib/config";
import { textoAlerta, type Alerta, type Mensaje } from "@/lib/tipos";
import { LogoCromo } from "@/components/marca/Marca";
import { sonarPuntada } from "./sonido";

/* ── Chat ─────────────────────────────────────────────────────── */
export function Chat({
  mensajes,
  variante = "panel",
  vida = 0,
  max = 10,
  style,
}: {
  mensajes: Mensaje[];
  variante?: "panel" | "flotante";
  vida?: number;
  max?: number;
  style?: CSSProperties;
}) {
  const visibles = mensajes.slice(-max);
  return (
    <div className={`chat chat-${variante}`} style={style} aria-live="polite">
      {visibles.map((m) => (
        <div
          key={m.id}
          className="chat-msg"
          style={vida > 0 ? { animation: `entra .5s cubic-bezier(.2,.8,.2,1) both, desvanece .8s ${vida}s forwards` } : undefined}
        >
          <div className="chat-usuario" style={{ color: m.color || "var(--color-tiza)" }}>
            {m.insignias.includes("moderator") && <span className="chat-insignia">Mod</span>}
            {m.insignias.includes("subscriber") && <span className="chat-insignia rojo">Sub</span>}
            {m.usuario}
          </div>
          <div className="chat-texto">
            {m.partes.map((p, i) =>
              p.t === "texto" ? (
                <span key={i}>{p.v}</span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} className="chat-emote" src={p.url ?? EMOTE_URL(p.id)} alt={p.nombre} />
              ),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Alertas ──────────────────────────────────────────────────── */
export function Alertas({
  cola,
  quitar,
  duracion = 6500,
  sonido = true,
  style,
}: {
  cola: Alerta[];
  quitar: (id: string) => void;
  duracion?: number;
  sonido?: boolean;
  style?: CSSProperties;
}) {
  const actual = cola[0];
  useEffect(() => {
    if (!actual) return;
    if (sonido) sonarPuntada();
    const t = setTimeout(() => quitar(actual.id), duracion);
    return () => clearTimeout(t);
  }, [actual, quitar, duracion, sonido]);

  if (!actual) return null;
  const { titulo, linea } = textoAlerta(actual);
  return (
    <div
      key={actual.id}
      className="alerta picos"
      style={{ ...style, ["--sale" as string]: `${(duracion - 600) / 1000}s` } as CSSProperties}
      role="status"
    >
      <LogoCromo ancho={140} className="alerta-logo" prioridad />
      <div className="alerta-texto">
        <div className="gotico alerta-titulo">{titulo}</div>
        <div className="alerta-linea">{linea}</div>
        {actual.mensaje && <div className="alerta-mensaje">«{actual.mensaje}»</div>}
      </div>
    </div>
  );
}

/* ── Cuenta regresiva ─────────────────────────────────────────── */
export function Cuenta({ minutos = 5, hasta }: { minutos?: number; hasta?: string }) {
  const [objetivo] = useState(() => {
    if (hasta && /^\d{1,2}:\d{2}$/.test(hasta)) {
      const [h, m] = hasta.split(":").map(Number);
      const d = new Date();
      d.setHours(h, m, 0, 0);
      if (d.getTime() < Date.now() - 60_000) d.setDate(d.getDate() + 1);
      return d.getTime();
    }
    return Date.now() + minutos * 60_000;
  });
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const resto = Math.max(0, objetivo - ahora);
  if (resto === 0) return <span className="cuenta">Ya casi</span>;
  const s = Math.ceil(resto / 1000);
  const texto = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return <span className="cuenta">{texto}</span>;
}
