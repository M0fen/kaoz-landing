// Solo servidor: API oficial de Kick (token de app, estado del canal, firma de webhooks).
import { createVerify } from "node:crypto";
import { KICK } from "./config";
import { partir, type Alerta, type Mensaje } from "./tipos";

const ID = "https://id.kick.com";
const API = "https://api.kick.com/public/v1";

export const EVENTOS_KICK = [
  "chat.message.sent",
  "channel.followed",
  "channel.subscription.new",
  "channel.subscription.renewal",
  "channel.subscription.gifts",
  "kicks.gifted",
  "livestream.status.updated",
] as const;

export const kickConfigurado = () => Boolean(process.env.KICK_CLIENT_ID && process.env.KICK_CLIENT_SECRET);

let token: { valor: string; vence: number } | null = null;

/** Token de app (client credentials). Sirve para datos públicos y para suscribir eventos por user ID. */
export async function tokenApp(): Promise<string> {
  if (token && token.vence > Date.now() + 60_000) return token.valor;
  const r = await fetch(`${ID}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.KICK_CLIENT_ID ?? "",
      client_secret: process.env.KICK_CLIENT_SECRET ?? "",
    }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Kick token ${r.status}`);
  const j = (await r.json()) as { access_token: string; expires_in?: number | string };
  token = { valor: j.access_token, vence: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return token.valor;
}

export async function kickApi(ruta: string, init: RequestInit = {}) {
  const t = await tokenApp();
  return fetch(`${API}${ruta}`, {
    ...init,
    headers: { Authorization: `Bearer ${t}`, Accept: "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  });
}

export type EstadoCanal = {
  configurado: boolean;
  enVivo: boolean;
  espectadores: number;
  titulo: string;
  categoria: string;
};

export async function estadoCanal(): Promise<EstadoCanal> {
  const vacio = { configurado: kickConfigurado(), enVivo: false, espectadores: 0, titulo: "", categoria: "" };
  if (!kickConfigurado()) return vacio;
  const r = await kickApi(`/channels?slug=${KICK.slug}`);
  if (!r.ok) return vacio;
  const j = (await r.json()) as {
    data?: { stream_title?: string; category?: { name?: string }; stream?: { is_live?: boolean; viewer_count?: number } }[];
  };
  const c = j.data?.[0];
  return {
    configurado: true,
    enVivo: Boolean(c?.stream?.is_live),
    espectadores: c?.stream?.viewer_count ?? 0,
    titulo: c?.stream_title ?? "",
    categoria: c?.category?.name ?? "",
  };
}

let llave: { pem: string; t: number } | null = null;

async function llavePublica(renovar = false): Promise<string> {
  if (!renovar && llave && Date.now() - llave.t < 3_600_000) return llave.pem;
  const r = await kickApi("/public-key");
  if (!r.ok) throw new Error(`Kick public-key ${r.status}`);
  const j = (await r.json()) as { data?: { public_key?: string } };
  llave = { pem: j.data?.public_key ?? "", t: Date.now() };
  return llave.pem;
}

/** Verifica Kick-Event-Signature: RSA-SHA256 sobre "id.timestamp.cuerpo". */
export async function firmaValida(id: string, ts: string, cuerpo: string, firma: string): Promise<boolean> {
  const probar = (pem: string) => {
    const v = createVerify("RSA-SHA256");
    v.update(`${id}.${ts}.${cuerpo}`);
    v.end();
    return v.verify(pem, firma, "base64");
  };
  try {
    if (probar(await llavePublica())) return true;
    return probar(await llavePublica(true)); // la llave pudo rotar
  } catch {
    return false;
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function alertaDesdeWebhook(tipo: string, d: any, id: string): Alerta | null {
  const ts = Date.now();
  switch (tipo) {
    case "channel.followed":
      return d.follower?.username ? { id, tipo: "seguidor", usuario: d.follower.username, ts } : null;
    case "channel.subscription.new":
      return { id, tipo: "suscripcion", usuario: d.subscriber?.username ?? "Alguien", meses: Number(d.duration) || 1, ts };
    case "channel.subscription.renewal":
      return { id, tipo: "renovacion", usuario: d.subscriber?.username ?? "Alguien", meses: Number(d.duration) || 1, ts };
    case "channel.subscription.gifts":
      return {
        id,
        tipo: "regalo",
        usuario: d.gifter?.is_anonymous || !d.gifter?.username ? "Anónimo" : d.gifter.username,
        cantidad: Array.isArray(d.giftees) ? d.giftees.length : 1,
        ts,
      };
    case "kicks.gifted":
      return {
        id,
        tipo: "kicks",
        usuario: d.sender?.username ?? "Alguien",
        cantidad: Number(d.gift?.amount) || undefined,
        mensaje: d.gift?.message || undefined,
        ts,
      };
    default:
      return null;
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/* eslint-disable @typescript-eslint/no-explicit-any */
export function mensajeDesdeWebhook(d: any, id: string): Mensaje | null {
  if (!d?.content || !d?.sender?.username) return null;
  return {
    id: String(d.message_id ?? id),
    usuario: d.sender.username,
    color: d.sender.identity?.username_color || undefined,
    insignias: (d.sender.identity?.badges ?? []).map((b: any) => String(b.type)),
    partes: partir(String(d.content)),
    ts: Date.now(),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Envía un evento ("alerta" o "mensaje") al canal de Supabase Realtime que escucha el overlay. */
export async function emitir(evento: "alerta" | "mensaje", payload: Alerta | Mensaje): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llaveServidor = process.env.SUPABASE_SECRET_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const clave = process.env.OVERLAY_KEY;
  if (!url || !llaveServidor || !clave) return false;
  const headers: Record<string, string> = { "Content-Type": "application/json", apikey: llaveServidor };
  if (llaveServidor.startsWith("eyJ")) headers.Authorization = `Bearer ${llaveServidor}`;
  const r = await fetch(`${url}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers,
    body: JSON.stringify({ messages: [{ topic: `doble-eme-alertas-${clave}`, event: evento, payload }] }),
  });
  return r.ok;
}
