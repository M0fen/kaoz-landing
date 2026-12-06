import { LOOKS } from "@/lib/cromo";
import { almacenamientoListo, fotosListas, leerContenido, vivoManual } from "@/lib/contenido";
import { adminListo, sesionValida } from "@/lib/sesion";
import { Entrar } from "./Entrar";
import { Panel } from "./Panel";

export const dynamic = "force-dynamic";

export default async function Admin() {
  if (!adminListo()) {
    return (
      <main className="mx-auto flex min-h-[100svh] max-w-xl flex-col justify-center px-5 py-16">
        <h1 className="gotica text-6xl">Falta la contraseña</h1>
        <p className="mt-6 text-lg leading-relaxed text-tiza/85">
          Para abrir el panel, agrega la variable <code>ADMIN_PASSWORD</code> en Vercel (Settings, Environment Variables) y vuelve a
          desplegar.
        </p>
      </main>
    );
  }
  if (!(await sesionValida())) return <Entrar />;
  const contenido = await leerContenido({ fresco: true });
  return <Panel inicial={contenido} enVivo={vivoManual(contenido)} looksBase={LOOKS} almacenamiento={almacenamientoListo()} fotos={fotosListas()} />;
}
