import Link from "next/link";
import { ESCENAS } from "@/lib/config";
import { Firma, Puntada } from "@/components/marca/Marca";

export default function IndiceOverlay() {
  return (
    <main className="papel min-h-screen px-6 py-12 md:px-12">
      <div className="mx-auto max-w-4xl">
        <p className="rotulo text-hilo-texto text-xs">{"// "}Overlay de Kick</p>
        <h1 className="display mt-3 text-5xl md:text-7xl">Escenas del taller</h1>
        <Puntada ancho={320} className="mt-6" />
        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-tenue">
          En OBS: Fuente → Navegador, ancho 1920, alto 1080. Pega el enlace de la escena y deja marcado «Controlar audio
          desde OBS» para escuchar las alertas. Añade <code className="text-plata">?demo=1</code> para ver chat y alertas de
          prueba mientras acomodas las cámaras. El chat y las alertas en vivo llegan desde Streamer.bot abierto en el mismo PC.
        </p>
        <ul className="mt-10 divide-y divide-dashed divide-acero border-y border-dashed border-acero">
          {ESCENAS.map((e) => (
            <li key={e.slug} className="flex flex-col gap-1 py-5 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="display text-2xl">{e.nombre}</div>
                <div className="mt-1 text-sm text-tenue">{e.uso}</div>
              </div>
              <div className="flex gap-4 text-sm">
                <Link className="rotulo text-plata underline decoration-hilo underline-offset-4" href={`/overlay/${e.slug}`}>
                  Abrir
                </Link>
                <Link className="rotulo text-tenue underline decoration-acero underline-offset-4" href={`/overlay/${e.slug}?demo=1`}>
                  Demo
                </Link>
              </div>
            </li>
          ))}
          <li className="flex flex-col gap-1 py-5 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="display text-2xl">Chat y alertas sueltos</div>
              <div className="mt-1 text-sm text-tenue">Para armar escenas propias: chat (448×700) y alertas (1920×1080).</div>
            </div>
            <div className="flex gap-4 text-sm">
              <Link className="rotulo text-plata underline decoration-hilo underline-offset-4" href="/overlay/chat?demo=1">
                Chat
              </Link>
              <Link className="rotulo text-plata underline decoration-hilo underline-offset-4" href="/overlay/alertas?demo=1">
                Alertas
              </Link>
            </div>
          </li>
        </ul>
        <p className="mt-10 text-xs leading-relaxed text-tenue">
          Opciones del enlace: <code className="text-plata">tema=</code> texto de la barra · <code className="text-plata">min=5</code> o{" "}
          <code className="text-plata">hasta=20:30</code> para la cuenta de Enhebrando · <code className="text-plata">chat=0</code> ·{" "}
          <code className="text-plata">alertas=0</code> · <code className="text-plata">sonido=0</code> · <code className="text-plata">sb=</code> dirección de Streamer.bot (por defecto 127.0.0.1:8080).
        </p>
        <Firma className="mt-12 block text-xs text-tenue" />
      </div>
    </main>
  );
}
