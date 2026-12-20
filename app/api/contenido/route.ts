import { leerContenido, vivoManual } from "@/lib/contenido";

// Lo que el overlay necesita del panel: tema, tarjeta en pantalla, piezas, horario y encargos.
export async function GET() {
  const c = await leerContenido();
  const ahora = Date.now();
  return Response.json(
    {
      tema: c.tema,
      enVivo: vivoManual(c),
      pantalla: c.pantalla && Date.parse(c.pantalla.hasta) > ahora ? c.pantalla : null,
      piezas: c.piezas.map((p) => ({ nombre: p.nombre, precio: p.precio, nota: p.nota, agotada: p.agotada, foto: { src: p.foto.src } })),
      horario: c.horario,
      encargos: c.encargos.texto,
    },
    { headers: { "Cache-Control": "public, s-maxage=4, stale-while-revalidate=10" } },
  );
}
