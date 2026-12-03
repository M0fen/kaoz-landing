// Datos fijos de Doble Eme. Los IDs de Kick salen de kick.com/api/v2/channels/dobleemekaoz.

export const KICK = {
  slug: "dobleemekaoz",
  usuario: "Dobleemekaoz",
  broadcasterUserId: 50571101,
  channelId: 49454608,
  chatroomId: 49166261,
  url: "https://kick.com/dobleemekaoz",
  embed: "https://player.kick.com/dobleemekaoz",
} as const;

export const REDES = {
  instagram: { handle: "@dobleemekaoz", url: "https://instagram.com/dobleemekaoz" },
  kick: { handle: "kick.com/dobleemekaoz", url: KICK.url },
  whatsapp: {
    numero: "573223737487",
    url: (mensaje: string) => `https://wa.me/573223737487?text=${encodeURIComponent(mensaje)}`,
  },
  puntoNeutro: "https://instagram.com/puntoneutr0",
} as const;

export const SITIO_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://kaoz-landing.vercel.app");

// Socket público de Kick (no oficial). Kick cambió su configuración en 2026: queda apagado
// salvo que se definan estas variables. El camino principal es la API oficial (webhooks).
export const PUSHER = {
  key: process.env.NEXT_PUBLIC_KICK_PUSHER_KEY ?? "",
  cluster: process.env.NEXT_PUBLIC_KICK_PUSHER_CLUSTER ?? "",
};
export const socketDisponible = () => Boolean(PUSHER.key && PUSHER.cluster);

export const EMOTE_URL = (id: string) => `https://files.kick.com/emotes/${id}/fullsize`;

export const ESCENAS = [
  { slug: "enhebrando", nombre: "Enhebrando", uso: "Empezamos pronto", fondo: true },
  { slug: "taller", nombre: "Taller", uso: "Diseño y confección: cámara de mesa + cámara de cara", fondo: false },
  { slug: "probador", nombre: "Probador", uso: "Charla: una cámara grande y el chat", fondo: false },
  { slug: "partida", nombre: "Partida", uso: "Juego a pantalla completa y cámara pequeña", fondo: false },
  { slug: "cambio-de-hilo", nombre: "Cambio de hilo", uso: "Pausa: ya volvemos", fondo: true },
  { slug: "remate", nombre: "Remate", uso: "Cierre del directo", fondo: true },
] as const;

export type EscenaSlug = (typeof ESCENAS)[number]["slug"] | "chat" | "alertas";

/** Horario fijo de directos. Vacío = no se muestra. Ej.: { dia: "Martes", hora: "7:00 p. m.", que: "Taller" } */
export const HORARIO: { dia: string; hora: string; que?: string }[] = [];
