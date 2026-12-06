import { leerContenido, vivoManual } from "@/lib/contenido";
import { estadoCanal } from "@/lib/kick-server";

// En vivo: lo dice la API oficial de Kick si hay llaves; si no, el interruptor «Estoy en vivo» del panel.
export async function GET() {
  const cabeceras = { "Cache-Control": "public, s-maxage=20, stale-while-revalidate=40" };
  try {
    const estado = await estadoCanal();
    if (!estado.configurado || !estado.enVivo) {
      const manual = vivoManual(await leerContenido({ fresco: true }));
      if (manual) return Response.json({ ...estado, enVivo: true, manual: true }, { headers: cabeceras });
    }
    return Response.json(estado, { headers: cabeceras });
  } catch {
    return Response.json({ configurado: true, enVivo: false, espectadores: 0, titulo: "", categoria: "", error: true });
  }
}
