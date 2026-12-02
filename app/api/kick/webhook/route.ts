import { alertaDesdeWebhook, emitir, firmaValida, mensajeDesdeWebhook } from "@/lib/kick-server";

// Kick envía aquí los eventos suscritos (ver /api/kick/setup).
export async function POST(req: Request) {
  const cuerpo = await req.text();
  const id = req.headers.get("kick-event-message-id") ?? "";
  const ts = req.headers.get("kick-event-message-timestamp") ?? "";
  const firma = req.headers.get("kick-event-signature") ?? "";
  const tipo = req.headers.get("kick-event-type") ?? "";

  if (!id || !firma || !(await firmaValida(id, ts, cuerpo, firma))) {
    return new Response("firma inválida", { status: 401 });
  }

  let datos: unknown;
  try {
    datos = JSON.parse(cuerpo);
  } catch {
    return new Response("cuerpo inválido", { status: 400 });
  }

  if (tipo === "chat.message.sent") {
    const mensaje = mensajeDesdeWebhook(datos, id);
    if (mensaje) await emitir("mensaje", mensaje);
  } else {
    const alerta = alertaDesdeWebhook(tipo, datos, id);
    if (alerta) await emitir("alerta", alerta);
  }
  return Response.json({ ok: true });
}
