"use client";

import { KICK, PUSHER } from "./config";
import { partir, type Alerta, type Mensaje } from "./tipos";

export type EstadoSocket = "conectando" | "conectado" | "desconectado";

type Manejadores = {
  onMensaje?: (m: Mensaje) => void;
  onBorrado?: (id: string) => void;
  onAlerta?: (a: Alerta) => void;
  onEstado?: (e: EstadoSocket) => void;
  debug?: boolean;
};

const CANALES = [
  `chatrooms.${KICK.chatroomId}.v2`,
  `chatroom_${KICK.chatroomId}`,
  `channel.${KICK.channelId}`,
  `channel_${KICK.channelId}`,
];

/**
 * Conecta al socket público de Kick (protocolo Pusher 7) y reconecta solo.
 * Devuelve una función para cerrar la conexión.
 */
export function conectarKick(h: Manejadores): () => void {
  const url = `wss://ws-${PUSHER.cluster}.pusher.com/app/${PUSHER.key}?protocol=7&client=js&version=8.4.0&flash=false`;
  let ws: WebSocket | null = null;
  let cerrado = false;
  let intento = 0;
  let espera: ReturnType<typeof setTimeout> | undefined;

  const abrir = () => {
    h.onEstado?.("conectando");
    ws = new WebSocket(url);

    ws.onmessage = (ev) => {
      let msg: { event?: string; data?: unknown; channel?: string };
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      const evento = msg.event ?? "";
      if (evento === "pusher:connection_established") {
        intento = 0;
        h.onEstado?.("conectado");
        for (const canal of CANALES) {
          ws?.send(JSON.stringify({ event: "pusher:subscribe", data: { auth: "", channel: canal } }));
        }
        return;
      }
      if (evento === "pusher:ping") {
        ws?.send(JSON.stringify({ event: "pusher:pong", data: {} }));
        return;
      }
      if (evento.startsWith("pusher")) return;

      let data: Record<string, unknown>;
      try {
        data = (typeof msg.data === "string" ? JSON.parse(msg.data) : msg.data) as Record<string, unknown>;
      } catch {
        return;
      }
      procesar(evento, data ?? {}, h);
    };

    ws.onclose = () => {
      h.onEstado?.("desconectado");
      if (cerrado) return;
      espera = setTimeout(abrir, Math.min(30_000, 1000 * 2 ** intento++));
    };
    ws.onerror = () => ws?.close();
  };

  abrir();
  return () => {
    cerrado = true;
    clearTimeout(espera);
    ws?.close();
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function procesar(evento: string, d: any, h: Manejadores) {
  const nombre = evento.split("\\").pop() ?? evento;
  const ahora = Date.now();

  switch (nombre) {
    case "ChatMessageEvent": {
      if (d.type && d.type !== "message" && d.type !== "reply") return;
      if (!d.content || !d.sender?.username) return;
      h.onMensaje?.({
        id: String(d.id ?? `${ahora}-${Math.random()}`),
        usuario: d.sender.username,
        color: d.sender.identity?.color,
        insignias: (d.sender.identity?.badges ?? []).map((b: any) => String(b.type)),
        partes: partir(String(d.content)),
        ts: ahora,
      });
      return;
    }
    case "MessageDeletedEvent":
      if (d.message?.id) h.onBorrado?.(String(d.message.id));
      return;
    case "SubscriptionEvent":
      if (!d.username) return;
      h.onAlerta?.({
        id: `sub-${d.username}-${ahora}`,
        tipo: Number(d.months) > 1 ? "renovacion" : "suscripcion",
        usuario: d.username,
        meses: Number(d.months) || 1,
        ts: ahora,
      });
      return;
    case "GiftedSubscriptionsEvent":
      h.onAlerta?.({
        id: `regalo-${ahora}`,
        tipo: "regalo",
        usuario: d.gifter_username || "Anónimo",
        cantidad: Array.isArray(d.gifted_usernames) ? d.gifted_usernames.length : 1,
        ts: ahora,
      });
      return;
    case "StreamHostEvent":
      if (!d.host_username) return;
      h.onAlerta?.({
        id: `host-${ahora}`,
        tipo: "host",
        usuario: d.host_username,
        cantidad: Number(d.number_viewers) || 0,
        mensaje: d.optional_message || undefined,
        ts: ahora,
      });
      return;
    case "FollowersUpdated":
      if (d.followed && d.username) {
        h.onAlerta?.({ id: `seg-${d.username}-${ahora}`, tipo: "seguidor", usuario: d.username, ts: ahora });
      }
      return;
    default:
      if (/kicks/i.test(nombre) && /gift/i.test(nombre)) {
        const usuario = d.sender?.username ?? d.username;
        if (usuario) {
          h.onAlerta?.({
            id: `kicks-${ahora}`,
            tipo: "kicks",
            usuario,
            cantidad: Number(d.gift?.amount ?? d.amount) || undefined,
            mensaje: d.gift?.message ?? d.message ?? undefined,
            ts: ahora,
          });
        }
        return;
      }
      if (h.debug) console.info("[kick] evento sin usar", evento, d);
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
