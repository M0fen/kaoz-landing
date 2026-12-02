import { estadoCanal } from "@/lib/kick-server";

export async function GET() {
  try {
    const estado = await estadoCanal();
    return Response.json(estado, {
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" },
    });
  } catch {
    return Response.json({ configurado: true, enVivo: false, espectadores: 0, titulo: "", categoria: "", error: true });
  }
}
