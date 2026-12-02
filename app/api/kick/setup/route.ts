import { KICK } from "@/lib/config";
import { EVENTOS_KICK, kickApi, kickConfigurado } from "@/lib/kick-server";

// Uso, una sola vez: /api/kick/setup?clave=OVERLAY_KEY&accion=suscribir
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const clave = process.env.OVERLAY_KEY;
  if (!clave || params.get("clave") !== clave) return new Response("no autorizado", { status: 401 });
  if (!kickConfigurado()) return Response.json({ error: "Faltan KICK_CLIENT_ID y KICK_CLIENT_SECRET" }, { status: 500 });

  const actuales = await kickApi(`/events/subscriptions?broadcaster_user_id=${KICK.broadcasterUserId}`).then((r) => r.json());

  if (params.get("accion") !== "suscribir") return Response.json({ suscripciones: actuales });

  const existentes = new Set(((actuales?.data ?? []) as { event?: string; name?: string }[]).map((s) => s.event ?? s.name));
  const faltan = EVENTOS_KICK.filter((e) => !existentes.has(e));
  if (!faltan.length) return Response.json({ ok: true, mensaje: "Ya estaba todo suscrito", suscripciones: actuales });

  const r = await kickApi("/events/subscriptions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      broadcaster_user_id: KICK.broadcasterUserId,
      method: "webhook",
      events: faltan.map((name) => ({ name, version: 1 })),
    }),
  });
  return Response.json({ ok: r.ok, estado: r.status, respuesta: await r.json().catch(() => null) });
}
