import { leerContenido } from "@/lib/contenido";

// Lo que el overlay necesita del panel: el tema del directo.
export async function GET() {
  const { tema } = await leerContenido({ fresco: true });
  return Response.json(
    { tema },
    { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } },
  );
}
