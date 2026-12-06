import { LOOKS } from "@/lib/cromo";
import { almacenamientoListo, fotosListas, leerContenido, vivoManual } from "@/lib/contenido";
import { panelAbierto, sesionValida } from "@/lib/sesion";
import { Entrar } from "./Entrar";
import { Panel } from "./Panel";

export const dynamic = "force-dynamic";

export default async function Admin() {
  if (!(await sesionValida())) return <Entrar />;
  const contenido = await leerContenido({ fresco: true });
  return <Panel inicial={contenido} abierto={panelAbierto()} enVivo={vivoManual(contenido)} looksBase={LOOKS} almacenamiento={almacenamientoListo()} fotos={fotosListas()} />;
}
