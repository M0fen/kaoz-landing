"use client";

import type { Alerta, Mensaje } from "./tipos";

/** Canal privado de alertas: lo define la clave del overlay (?k=). */
export const temaAlertas = (clave: string) => `doble-eme-alertas-${clave}`;

export const realtimeDisponible = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

/**
 * Escucha chat y alertas que llegan por la API oficial de Kick
 * (webhook → /api/kick/webhook → Supabase Realtime → overlay).
 */
export async function escucharKickOficial(
  clave: string,
  onAlerta: (a: Alerta) => void,
  onMensaje: (m: Mensaje) => void,
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !llave || !clave) return null;

  const { createClient } = await import("@supabase/supabase-js");
  const sb = createClient(url, llave, { auth: { persistSession: false, autoRefreshToken: false } });
  const canal = sb
    .channel(temaAlertas(clave))
    .on("broadcast", { event: "alerta" }, ({ payload }) => onAlerta(payload as Alerta))
    .on("broadcast", { event: "mensaje" }, ({ payload }) => onMensaje(payload as Mensaje))
    .subscribe();

  return () => {
    sb.removeChannel(canal);
  };
}
