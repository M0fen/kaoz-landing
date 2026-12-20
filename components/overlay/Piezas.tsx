"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { EMOTE_URL, KICK, REDES } from "@/lib/config";
import { textoAlerta, type Alerta, type Mensaje } from "@/lib/tipos";
import { LogoCromo } from "@/components/marca/Marca";
import { sonarPuntada } from "./sonido";

const retardo = (ms: number) => ({ ["--d" as string]: `${ms}ms` }) as CSSProperties;
const pesos = (n: number) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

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
      {visibles.map((m, i) => {
        const destacado = m.insignias.includes("subscriber") || m.insignias.includes("moderator") || m.insignias.includes("broadcaster");
        return (
          <div
            key={m.id}
            className={`chat-msg${destacado ? " destacado" : ""}`}
            style={{
              ...retardo(Math.min(i, 6) * 40),
              ...(vida > 0 ? { animation: `chat-entra .45s cubic-bezier(.2,.8,.2,1) both, desvanece .8s ${vida}s forwards` } : {}),
            }}
          >
            <div className="chat-usuario" style={{ color: m.color || "var(--color-tiza)" }}>
              {m.insignias.includes("moderator") && <span className="chat-insignia">Mod</span>}
              {m.insignias.includes("subscriber") && <span className="chat-insignia rojo">Sub</span>}
              {m.usuario}
            </div>
            <div className="chat-texto">
              {m.partes.map((p, j) =>
                p.t === "texto" ? (
                  <span key={j}>{p.v}</span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={j} className="chat-emote" src={p.url ?? EMOTE_URL(p.id)} alt={p.nombre} />
                ),
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Alertas: tres tamaños según el apoyo ─────────────────────── */
type Nivel = "chica" | "media" | "grande";

function nivel(a: Alerta): Nivel {
  if (a.tipo === "seguidor") return "chica";
  if ((a.tipo === "regalo" && (a.cantidad ?? 1) >= 5) || (a.tipo === "kicks" && (a.cantidad ?? 0) >= 100)) return "grande";
  return "media";
}
const DURACION: Record<Nivel, number> = { chica: 5000, media: 6500, grande: 8500 };
const LOGO: Record<Nivel, number> = { chica: 100, media: 140, grande: 168 };

export function Alertas({
  cola,
  quitar,
  sonido = true,
  style,
}: {
  cola: Alerta[];
  quitar: (id: string) => void;
  sonido?: boolean;
  style?: CSSProperties;
}) {
  const actual = cola[0];
  const tam = actual ? nivel(actual) : "media";
  useEffect(() => {
    if (!actual) return;
    if (sonido) sonarPuntada(tam === "grande" ? 0.6 : 0.5, tam === "chica" ? 6 : tam === "grande" ? 20 : 12);
    const t = setTimeout(() => quitar(actual.id), DURACION[tam]);
    return () => clearTimeout(t);
  }, [actual, quitar, sonido, tam]);

  if (!actual) return null;
  const { titulo, linea } = textoAlerta(actual);
  return (
    <div
      key={actual.id}
      className={`alerta picos ${tam}`}
      style={{ ...style, ["--sale" as string]: `${(DURACION[tam] - 600) / 1000}s` } as CSSProperties}
      role="status"
    >
      <LogoCromo ancho={LOGO[tam]} className="alerta-logo" prioridad />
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
  if (resto === 0) return <span className="cuenta e-pop">Ya casi</span>;
  const s = Math.ceil(resto / 1000);
  const texto = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return (
    <span className={`cuenta${s <= 10 ? " ultimos" : ""}`} key={s <= 10 ? s : "cuenta"}>
      {texto}
    </span>
  );
}

/* ── Tarjetas en pantalla: comandos del chat, botones del panel y la pausa ── */
export type Turno = { dia: string; hora: string; que: string };
export type PiezaPantalla = { nombre: string; precio: number; nota: string; agotada: boolean; foto?: { src: string } };
export type DatosTarjeta =
  | { tipo: "redes" }
  | { tipo: "encargos"; texto: string }
  | { tipo: "horario"; turnos: Turno[] }
  | { tipo: "pieza"; pieza: PiezaPantalla }
  | { tipo: "mensaje"; texto: string };

export function Tarjeta({ datos, style }: { datos: DatosTarjeta; style?: CSSProperties }) {
  let sobre = "Doble Eme";
  let titulo = "";
  let lineas: string[] = [];
  let foto: string | undefined;
  switch (datos.tipo) {
    case "redes":
      sobre = "Sígueme";
      titulo = "Doble Eme";
      lineas = [`Instagram ${REDES.instagram.handle}`, `Kick /${KICK.slug}`];
      break;
    case "encargos":
      sobre = "Encargos";
      titulo = "A la medida";
      lineas = [datos.texto, "Escríbeme por WhatsApp: el enlace está en el canal."];
      break;
    case "horario":
      sobre = "Horario";
      titulo = "En vivo";
      lineas = datos.turnos.slice(0, 3).map((t) => [t.dia, t.hora, t.que].filter(Boolean).join(" · "));
      break;
    case "pieza":
      sobre = datos.pieza.agotada ? "Agotada" : "Pieza en venta";
      titulo = datos.pieza.nombre;
      lineas = [
        [datos.pieza.precio > 0 ? pesos(datos.pieza.precio) : "", datos.pieza.nota].filter(Boolean).join(" · "),
        datos.pieza.agotada ? "Pregunta por una a tu medida." : "Pídela por WhatsApp: el enlace está en el canal.",
      ].filter(Boolean);
      foto = datos.pieza.foto?.src;
      break;
    case "mensaje":
      titulo = datos.texto;
      break;
  }
  return (
    <div className={`tarjeta e-corta${foto ? " con-foto" : ""}`} style={style}>
      <div className="franja" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {foto && <img className="tarjeta-foto" src={foto} alt="" />}
      <div className="tarjeta-cuerpo">
        <div className="tarjeta-sobre e-izq" style={retardo(220)}>
          {sobre}
        </div>
        <div className={`gotico tarjeta-titulo tejer${titulo.length > 22 ? " largo" : ""}`} style={{ ["--retardo" as string]: "260ms" }}>
          {titulo}
        </div>
        {lineas.map((l, i) => (
          <div key={i} className="tarjeta-linea e-sube" style={retardo(420 + i * 90)}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}
