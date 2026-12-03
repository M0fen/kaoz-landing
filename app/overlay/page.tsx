import Link from "next/link";
import { ESCENAS } from "@/lib/config";

export default function IndiceOverlay() {
  return (
    <main className="min-h-screen bg-noche px-6 py-14 font-texto text-tiza md:px-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="gotica text-6xl md:text-8xl">Escenas del taller</h1>
        <p className="mt-8 max-w-2xl leading-relaxed text-tiza/85">
          En OBS: Fuente, Navegador, 1920 × 1080. Pega el enlace de la escena y deja marcado «Controlar audio desde OBS» para
          escuchar las alertas. El chat y las alertas en vivo llegan desde Streamer.bot abierto en el mismo PC. Con{" "}
          <code className="text-tiza">?demo=1</code> ves chat y alertas de prueba mientras acomodas las cámaras.
        </p>
        <ul className="mt-12 border-t border-tiza/15">
          {ESCENAS.map((e) => (
            <li key={e.slug} className="flex flex-col gap-3 border-b border-tiza/15 py-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="gotica text-4xl">{e.nombre}</h2>
                <p className="mt-2 text-sm text-humo">{e.uso}</p>
              </div>
              <div className="flex gap-6 text-[15px] font-medium">
                <Link className="enlace" href={`/overlay/${e.slug}`}>
                  Abrir
                </Link>
                <Link className="enlace text-humo" href={`/overlay/${e.slug}?demo=1`}>
                  Ver demo
                </Link>
              </div>
            </li>
          ))}
          <li className="flex flex-col gap-3 border-b border-tiza/15 py-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="gotica text-4xl">Chat y alertas sueltos</h2>
              <p className="mt-2 text-sm text-humo">Para armar escenas propias: chat (448 × 700) y alertas (1920 × 1080).</p>
            </div>
            <div className="flex gap-6 text-[15px] font-medium">
              <Link className="enlace" href="/overlay/chat?demo=1">
                Chat
              </Link>
              <Link className="enlace" href="/overlay/alertas?demo=1">
                Alertas
              </Link>
            </div>
          </li>
        </ul>
        <h2 className="mt-12 text-[15px] font-semibold">Opciones del enlace</h2>
        <ul className="mt-3 space-y-1.5 text-sm text-humo">
          <li>
            <code className="text-tiza">tema=</code> texto de la barra
          </li>
          <li>
            <code className="text-tiza">min=5</code> o <code className="text-tiza">hasta=20:30</code> para la cuenta de Enhebrando
          </li>
          <li>
            <code className="text-tiza">chat=0</code>, <code className="text-tiza">alertas=0</code> y <code className="text-tiza">sonido=0</code> para apagar cada parte
          </li>
          <li>
            <code className="text-tiza">sb=</code> dirección de Streamer.bot (por defecto 127.0.0.1:8080) y <code className="text-tiza">sbclave=</code> si tiene contraseña
          </li>
        </ul>
      </div>
    </main>
  );
}
