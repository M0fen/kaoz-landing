"use client";

// Puente local con Streamer.bot (gratis, corre en el PC de OBS). Streamer.bot se conecta a Kick
// con su integración oficial y reenvía chat y eventos por su servidor WebSocket.
import { partir, type Alerta, type Mensaje, type Parte } from "./tipos";

type Manejadores = {
  onMensaje?: (m: Mensaje) => void;
  onAlerta?: (a: Alerta) => void;
  onQuitarUsuario?: (usuario: string) => void;
  debug?: boolean;
};

const EVENTOS_KICK = [
  "ChatMessage",
  "Follow",
  "Subscription",
  "Resubscription",
  "GiftSubscription",
  "MassGiftSubscription",
  "KicksGifted",
  "UserBanned",
  "UserTimedOut",
];

async function sha256b64(texto: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

/** Conecta a ws://direccion/ (por defecto 127.0.0.1:8080) y reintenta cada 5 s. */
export function conectarStreamerbot(direccion: string, clave: string, h: Manejadores): () => void {
  let ws: WebSocket | null = null;
  let cerrado = false;
  let espera: ReturnType<typeof setTimeout> | undefined;
  let sinHola: ReturnType<typeof setTimeout> | undefined;

  const suscribir = () =>
    ws?.send(JSON.stringify({ request: "Subscribe", id: "doble-eme", events: { Kick: EVENTOS_KICK } }));

  const programar = () => {
    if (!cerrado) espera = setTimeout(abrir, 5000);
  };

  function abrir() {
    try {
      ws = new WebSocket(`ws://${direccion}/`);
    } catch {
      programar();
      return;
    }
    // Streamer.bot saluda con "Hello" (y pide contraseña si está activada); si no saluda, suscribe igual
    ws.onopen = () => {
      sinHola = setTimeout(suscribir, 1500);
    };
    ws.onmessage = async (ev) => {
      let m: { request?: string; authentication?: { salt: string; challenge: string }; event?: { source?: string; type?: string }; data?: unknown };
      try {
        m = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (m.request === "Hello") {
        clearTimeout(sinHola);
        if (m.authentication && clave) {
          const secreto = await sha256b64(clave + m.authentication.salt);
          const auth = await sha256b64(secreto + m.authentication.challenge);
          ws?.send(JSON.stringify({ request: "Authenticate", id: "doble-eme-auth", authentication: auth }));
        }
        suscribir();
        return;
      }
      if (m.event?.source === "Kick" && m.event.type) procesar(m.event.type, m.data ?? {}, h);
    };
    ws.onclose = programar;
    ws.onerror = () => ws?.close();
  }

  abrir();
  return () => {
    cerrado = true;
    clearTimeout(espera);
    clearTimeout(sinHola);
    ws?.close();
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const nombreDe = (u: any): string => u?.name || u?.login || u?.username || "";

function procesar(tipo: string, d: any, h: Manejadores) {
  const ts = Date.now();
  const id = (pref: string) => `${pref}-${ts}-${Math.random().toString(36).slice(2, 7)}`;

  switch (tipo) {
    case "ChatMessage": {
      const usuario = nombreDe(d.user);
      if (!usuario) return;
      const partes: Parte[] =
        Array.isArray(d.parts) && d.parts.length
          ? d.parts.map((p: any): Parte =>
              p.type === "emote"
                ? { t: "emote", id: String(p.text ?? ""), nombre: String(p.text ?? ""), url: p.imageUrl }
                : { t: "texto", v: String(p.text ?? "") },
            )
          : partir(String(d.text ?? ""));
      const insignias = (d.user?.badges ?? []).map((b: any) => String(b.name ?? b.id ?? "").toLowerCase());
      if (d.user?.isSubscribed) insignias.push("subscriber");
      h.onMensaje?.({ id: String(d.messageId ?? id("msg")), usuario, color: d.user?.color || undefined, insignias, partes, ts });
      return;
    }
    case "Follow": {
      const usuario = nombreDe(d.user);
      if (usuario) h.onAlerta?.({ id: id("seg"), tipo: "seguidor", usuario, ts });
      return;
    }
    case "Subscription":
    case "Resubscription":
      h.onAlerta?.({
        id: id("sub"),
        tipo: tipo === "Resubscription" ? "renovacion" : "suscripcion",
        usuario: nombreDe(d.user) || "Alguien",
        meses: Number(d.duration) || 1,
        ts,
      });
      return;
    case "GiftSubscription":
    case "MassGiftSubscription":
      h.onAlerta?.({
        id: id("regalo"),
        tipo: "regalo",
        usuario: d.isAnonymous ? "Anónimo" : nombreDe(d.user) || nombreDe(d.gifter) || "Anónimo",
        cantidad: Array.isArray(d.recipients) && d.recipients.length ? d.recipients.length : Number(d.count ?? d.total) || 1,
        ts,
      });
      return;
    case "KicksGifted": {
      const usuario = nombreDe(d.user) || nombreDe(d.sender) || nombreDe(d.gifter);
      if (!usuario) return;
      h.onAlerta?.({
        id: id("kicks"),
        tipo: "kicks",
        usuario,
        cantidad: Number(d.amount ?? d.kicks ?? d.gift?.amount) || undefined,
        mensaje: d.message || d.text || d.gift?.message || undefined,
        ts,
      });
      return;
    }
    case "UserBanned":
    case "UserTimedOut": {
      const usuario = nombreDe(d.user) || nombreDe(d.targetUser) || nombreDe(d.target);
      if (usuario) h.onQuitarUsuario?.(usuario);
      return;
    }
    default:
      if (h.debug) console.info("[streamer.bot] evento sin usar", tipo, d);
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
