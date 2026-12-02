"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import { REDES, type EscenaSlug } from "@/lib/config";
import { EnVivo, Etiqueta, Firma, LogoCromo, Pieza, Puntada } from "@/components/marca/Marca";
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
    <Alertas cola={cola} quitar={quitarAlerta} sonido={opciones.sonido} style={
        escena === "partida" || escena === "alertas"
          ? { left: 580, top: 40 }
          : escena === "taller" || escena === "probador"
            ? ALERTA_CENTRO_MESA
            : { left: 48, top: 48 }
      } />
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
      {escena === "taller" && <Taller tema={opciones.tema || "Diseño y confección"} mensajes={mensajes} />}
      {escena === "probador" && <Probador tema={opciones.tema || "Charla"} mensajes={mensajes} />}
      {escena === "partida" && <Partida tema={opciones.tema} mensajes={mensajes} chat={opciones.chat !== "0"} />}
      {escena === "enhebrando" && (
        <Enhebrando tema={opciones.tema} mensajes={mensajes} chat={opciones.chat !== "0"} minutos={opciones.minutos} hasta={opciones.hasta} />
      )}
      {escena === "cambio-de-hilo" && <CambioDeHilo mensajes={mensajes} chat={opciones.chat !== "0"} />}
      {escena === "remate" && <Remate mensajes={mensajes} chat={opciones.chat === "1"} />}
      {alertas}
    </main>
  );
}

type ConChat = { mensajes: ReturnType<typeof useKickEnVivo>["mensajes"] };

/* ── Barra inferior de las escenas con cámara ─────────────────── */
function Barra({ escena, tema }: { escena: string; tema: string }) {
  return (
    <div className="barra entra">
      <Puntada ancho={1344} className="barra-puntada" />
      <div className="barra-izq">
        <EnVivo escena={escena} tamano={17} />
        <div className="display barra-tema">{tema}</div>
        <div className="rotulo barra-redes">
          IG {REDES.instagram.handle} <span className="sep">·</span> {REDES.kick.handle}
        </div>
      </div>
      <div className="barra-der">
        <LogoCromo ancho={170} prioridad />
        <Firma style={{ fontSize: 13, color: "var(--color-tenue)" }} />
      </div>
    </div>
  );
}

function ColumnaChat({ mensajes, top = 332, alto = 700, max = 10 }: ConChat & { top?: number; alto?: number; max?: number }) {
  return (
    <Pieza ancho={448} alto={alto} rotulo="Pieza 03 · Chat" fondo lineaHilo={false} style={{ left: 1424, top }} className="entra">
      <Chat mensajes={mensajes} max={max} style={{ position: "absolute", inset: "64px 20px 22px 22px" }} />
    </Pieza>
  );
}

function Taller({ tema, mensajes }: ConChat & { tema: string }) {
  return (
    <>
      <Pieza ancho={1344} alto={756} rotulo="Pieza 02 · Mesa · Cortar ×1" style={{ left: 48, top: 48 }} className="entra" />
      <Pieza ancho={448} alto={252} rotulo="Pieza 01 · Cara" style={{ left: 1424, top: 48 }} className="entra" />
      <ColumnaChat mensajes={mensajes} />
      <Barra escena="Taller" tema={tema} />
    </>
  );
}

function Probador({ tema, mensajes }: ConChat & { tema: string }) {
  return (
    <>
      <Pieza ancho={1344} alto={756} rotulo="Pieza 01 · Cara · Probador" style={{ left: 48, top: 48 }} className="entra" />
      <ColumnaChat mensajes={mensajes} top={48} alto={984} max={14} />
      <Barra escena="Probador" tema={tema} />
    </>
  );
}

function Partida({ tema, mensajes, chat }: ConChat & { tema: string; chat: boolean }) {
  return (
    <>
      <div className="partida-sello entra">
        <EnVivo escena="Partida" tamano={14} />
        {tema && <div className="rotulo partida-tema">{tema}</div>}
      </div>
      <Pieza ancho={448} alto={252} rotulo="Pieza 01 · Cara" style={{ left: 1440, top: 780 }} className="entra" />
      {chat && <Chat mensajes={mensajes} variante="flotante" vida={45} max={6} style={{ position: "absolute", left: 32, bottom: 32, width: 440, height: 400 }} />}
    </>
  );
}

function Fondo({ kv }: { kv: "a" | "b" }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/marca/kv-${kv}.webp`} alt="" className="fondo-kv" />
      <div className="fondo-sombra" />
    </>
  );
}

function Redes({ style }: { style?: CSSProperties }) {
  return (
    <Etiqueta style={{ position: "absolute", fontSize: 15, background: "rgb(5 5 5 / .78)", ...style }}>
      <span style={{ color: "var(--color-plata)" }}>Doble Eme</span>
      <br />
      <span style={{ color: "var(--color-tenue)" }}>IG {REDES.instagram.handle}</span>
      <br />
      <span style={{ color: "var(--color-tenue)" }}>{REDES.kick.handle}</span>
    </Etiqueta>
  );
}

function Enhebrando({ tema, mensajes, chat, minutos, hasta }: ConChat & { tema: string; chat: boolean; minutos: number; hasta?: string }) {
  return (
    <>
      <Fondo kv="a" />
      <div className="bloque entra" style={{ left: 900, top: 320, width: 500 }}>
        <div className="rotulo" style={{ color: "var(--color-hilo-texto)", fontSize: 17 }}>{"// "}Arrancamos en</div>
        <Cuenta minutos={minutos} hasta={hasta} />
        <div className="display" style={{ fontSize: 54, marginTop: 8 }}>Enhebrando</div>
        <Puntada ancho={480} corre style={{ marginTop: 26 }} />
        {tema && <div className="rotulo" style={{ fontSize: 15, color: "var(--color-cromo-claro)", marginTop: 20 }}>Hoy: {tema}</div>}
      </div>
      {chat && <ColumnaChat mensajes={mensajes} top={48} alto={984} max={14} />}
      <Redes style={{ left: 48, bottom: 48 }} />
    </>
  );
}

function CambioDeHilo({ mensajes, chat }: ConChat & { chat: boolean }) {
  return (
    <>
      <Fondo kv="b" />
      <div className="bloque entra" style={{ left: 900, top: 330, width: 500 }}>
        <div className="rotulo" style={{ color: "var(--color-hilo-texto)", fontSize: 17 }}>{"// "}Pausa</div>
        <div className="display" style={{ fontSize: 96, marginTop: 18 }}>
          Cambio
          <br />
          de hilo
        </div>
        <Puntada ancho={480} corre style={{ marginTop: 30 }} />
        <div className="rotulo" style={{ fontSize: 17, color: "var(--color-plata)", marginTop: 22 }}>Ya volvemos</div>
      </div>
      {chat && <ColumnaChat mensajes={mensajes} top={48} alto={984} max={14} />}
      <Redes style={{ left: 48, bottom: 48 }} />
    </>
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
    <>
      <Fondo kv="a" />
      <div className="bloque entra" style={{ left: 900, top: 230, width: chat ? 500 : 900 }}>
        <div className="rotulo" style={{ color: "var(--color-hilo-texto)", fontSize: 17 }}>{"// "}Fin del directo</div>
        <div className="display" style={{ fontSize: 128, marginTop: 14 }}>Remate</div>
        <Puntada ancho={chat ? 480 : 640} animada style={{ marginTop: 26 }} />
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 22, marginTop: 24, color: "var(--color-plata)" }}>Gracias por estar en el taller.</div>
        {apoyos.length > 0 && (
          <div style={{ marginTop: 34 }}>
            <div className="rotulo" style={{ fontSize: 14, color: "var(--color-tenue)" }}>Hoy cosieron con nosotros</div>
            <div className="apoyos">
              {apoyos.slice(0, 10).map((a) => (
                <span key={a.usuario}>{a.usuario}</span>
              ))}
            </div>
          </div>
        )}
      </div>
      {chat && <ColumnaChat mensajes={mensajes} top={48} alto={984} max={14} />}
      <Redes style={{ left: 48, bottom: 48 }} />
    </>
  );
}
