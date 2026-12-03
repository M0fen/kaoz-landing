"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { KICK, REDES, type EscenaSlug } from "@/lib/config";
import { LogoCromo } from "@/components/marca/Marca";
import { leerApoyos, useKickEnVivo } from "./useKickEnVivo";
import { Alertas, Chat, Cuenta } from "./Piezas";

const ALERTA_CENTRO_MESA: CSSProperties = { left: 340, top: 88 };

export default function Escena({ escena }: { escena: EscenaSlug }) {
  const p = useSearchParams();
  const demo = p.get("demo") === "1";
  const opciones = {
    clave: p.get("k") ?? "",
    tema: p.get("tema") ?? "",
    chat: p.get("chat"),
    alertas: p.get("alertas") !== "0",
    sonido: p.get("sonido") !== "0",
    minutos: Number(p.get("min") ?? 5) || 5,
    hasta: p.get("hasta") ?? undefined,
  };
  const { mensajes, cola, quitarAlerta } = useKickEnVivo({
    demo,
    clave: opciones.clave,
    debug: p.get("debug") === "1",
    sb: p.get("sb") ?? "127.0.0.1:8080",
    sbClave: p.get("sbclave") ?? "",
  });

  // Tema del directo desde el panel, revisado cada 30 s
  const [temaPanel, setTemaPanel] = useState("");
  useEffect(() => {
    if (demo) return;
    const leer = () =>
      fetch("/api/contenido")
        .then((r) => r.json())
        .then((d: { tema?: string }) => setTemaPanel(d.tema ?? ""))
        .catch(() => {});
    leer();
    const t = setInterval(leer, 30_000);
    return () => clearInterval(t);
  }, [demo]);
  const tema = opciones.tema || temaPanel;

  // OBS: al volver a mostrar la fuente, se repiten las animaciones de entrada
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    const alVer = (e: Event) => {
      if ((e as CustomEvent<{ visible: boolean }>).detail?.visible) setVuelta((v) => v + 1);
    };
    window.addEventListener("obsSourceVisibleChanged", alVer);
    return () => window.removeEventListener("obsSourceVisibleChanged", alVer);
  }, []);

  const alertas = opciones.alertas ? (
    <Alertas
      cola={cola}
      quitar={quitarAlerta}
      sonido={opciones.sonido}
      style={
        escena === "partida" || escena === "alertas"
          ? { left: 580, top: 40 }
          : escena === "taller" || escena === "probador"
            ? ALERTA_CENTRO_MESA
            : { left: 48, top: 48 }
      }
    />
  ) : null;

  if (escena === "chat") {
    return (
      <div className="chat-suelto">
        <Chat mensajes={mensajes} max={12} />
      </div>
    );
  }
  if (escena === "alertas") return <main className="lienzo">{alertas}</main>;

  return (
    <main className="lienzo" key={vuelta}>
      {escena === "taller" && <Taller tema={tema || "Diseño y confección"} mensajes={mensajes} />}
      {escena === "probador" && <Probador tema={tema || "Charla"} mensajes={mensajes} />}
      {escena === "partida" && <Partida tema={tema} mensajes={mensajes} chat={opciones.chat !== "0"} />}
      {escena === "enhebrando" && (
        <Enhebrando tema={tema} mensajes={mensajes} chat={opciones.chat !== "0"} minutos={opciones.minutos} hasta={opciones.hasta} />
      )}
      {escena === "cambio-de-hilo" && <CambioDeHilo mensajes={mensajes} chat={opciones.chat !== "0"} />}
      {escena === "remate" && <Remate mensajes={mensajes} chat={opciones.chat === "1"} />}
      {alertas}
    </main>
  );
}

type ConChat = { mensajes: ReturnType<typeof useKickEnVivo>["mensajes"] };

/** Marco de cámara: la cámara va justo debajo de este rectángulo en OBS. */
function Marco({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <div className="marco entra" style={{ left: x, top: y, width: w, height: h }} />;
}

function Redes() {
  return (
    <div className="redes">
      <span>
        Instagram <b>{REDES.instagram.handle}</b>
      </span>
      <span>
        Kick <b>/{KICK.slug}</b>
      </span>
    </div>
  );
}

/* ── Barra inferior de las escenas con cámara ─────────────────── */
function Barra({ escena, tema }: { escena: string; tema: string }) {
  return (
    <div className="barra entra">
      <div className="barra-izq">
        <div className="barra-fila">
          <span className="pildora">En vivo</span>
          {escena}
        </div>
        <div className="gotico barra-tema">{tema}</div>
        <Redes />
      </div>
      <LogoCromo ancho={170} prioridad />
    </div>
  );
}

function PanelChat({ mensajes, top = 332, alto = 700, max = 10 }: ConChat & { top?: number; alto?: number; max?: number }) {
  return (
    <div className="panel entra" style={{ left: 1424, top, width: 448, height: alto }}>
      <div className="franja" />
      <Chat mensajes={mensajes} max={max} />
    </div>
  );
}

function Taller({ tema, mensajes }: ConChat & { tema: string }) {
  return (
    <>
      <Marco x={48} y={48} w={1344} h={756} />
      <Marco x={1424} y={48} w={448} h={252} />
      <PanelChat mensajes={mensajes} />
      <Barra escena="Taller" tema={tema} />
    </>
  );
}

function Probador({ tema, mensajes }: ConChat & { tema: string }) {
  return (
    <>
      <Marco x={48} y={48} w={1344} h={756} />
      <PanelChat mensajes={mensajes} top={48} alto={984} max={14} />
      <Barra escena="Probador" tema={tema} />
    </>
  );
}

function Partida({ tema, mensajes, chat }: ConChat & { tema: string; chat: boolean }) {
  return (
    <>
      <div className="partida-sello entra">
        <span className="pildora">En vivo</span>
        <span>Partida{tema ? `: ${tema}` : ""}</span>
      </div>
      <Marco x={1440} y={780} w={448} h={252} />
      {chat && (
        <Chat mensajes={mensajes} variante="flotante" vida={45} max={6} style={{ position: "absolute", left: 32, bottom: 32, width: 440, height: 400 }} />
      )}
    </>
  );
}

/* ── Escenas de pausa: fondo de marca, bloque de texto y chat opcional ─ */
function Pausa({ kv, chat, mensajes, children, ancho = 500, top = 300 }: ConChat & { kv: "a" | "b"; chat: boolean; children: ReactNode; ancho?: number; top?: number }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/marca/kv-${kv}.webp`} alt="" className="fondo-kv" />
      <div className="fondo-sombra" />
      <div className="bloque entra" style={{ left: 900, top, width: chat ? ancho : 900 }}>
        {children}
      </div>
      {chat && <PanelChat mensajes={mensajes} top={48} alto={984} max={14} />}
      <div className="firma-redes entra">
        <div className="gotico" style={{ fontSize: 48 }}>Doble Eme</div>
        <Redes />
      </div>
    </>
  );
}

function Enhebrando({ tema, mensajes, chat, minutos, hasta }: ConChat & { tema: string; chat: boolean; minutos: number; hasta?: string }) {
  return (
    <Pausa kv="a" chat={chat} mensajes={mensajes} top={290}>
      <div className="bloque-sobre">Empezamos en</div>
      <Cuenta minutos={minutos} hasta={hasta} />
      <div className="gotico" style={{ fontSize: 104, marginTop: 18 }}>Enhebrando</div>
      {tema && <div className="bloque-texto" style={{ marginTop: 22 }}>Hoy: {tema}</div>}
    </Pausa>
  );
}

function CambioDeHilo({ mensajes, chat }: ConChat & { chat: boolean }) {
  return (
    <Pausa kv="b" chat={chat} mensajes={mensajes} top={320}>
      <div className="bloque-sobre">Pausa</div>
      <div className="gotico" style={{ fontSize: 132, marginTop: 20 }}>
        Cambio
        <br />
        de hilo
      </div>
      <div className="bloque-texto" style={{ marginTop: 26 }}>Ya volvemos.</div>
    </Pausa>
  );
}

function Remate({ mensajes, chat }: ConChat & { chat: boolean }) {
  const [apoyos, setApoyos] = useState<ReturnType<typeof leerApoyos>>([]);
  useEffect(() => {
    const leer = () => setApoyos(leerApoyos());
    leer();
    const t = setInterval(leer, 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <Pausa kv="a" chat={chat} mensajes={mensajes} top={230}>
      <div className="bloque-sobre">Fin del directo</div>
      <div className="gotico" style={{ fontSize: 176, marginTop: 16 }}>Remate</div>
      <div className="bloque-texto" style={{ marginTop: 26 }}>Gracias por estar en el taller.</div>
      {apoyos.length > 0 && (
        <div style={{ marginTop: 36 }}>
          <div style={{ fontSize: 17, color: "var(--color-humo)" }}>Hoy cosieron con nosotros</div>
          <div className="apoyos">
            {apoyos.slice(0, 10).map((a) => (
              <span key={a.usuario}>{a.usuario}</span>
            ))}
          </div>
        </div>
      )}
    </Pausa>
  );
}
