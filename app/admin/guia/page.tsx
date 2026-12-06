import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { ESCENAS, KICK, REDES, SITIO_URL } from "@/lib/config";
import { sesionValida } from "@/lib/sesion";
import { Copiar } from "./Copiar";

export const dynamic = "force-dynamic";

const sitio = SITIO_URL.replace(/^https?:\/\//, "");

const PANELES = [
  {
    titulo: "Sobre mí",
    texto: `Soy Doble Eme, diseñadora de modas. Aquí diseño y coso en vivo, charlo con el chat y a veces jugamos. Todo lo mío está en ${sitio}`,
  },
  { titulo: "Horario", texto: `Los días y las horas de directo están en ${sitio}. Sigue el canal y Kick te avisa cuando abra el taller.` },
  { titulo: "Redes", texto: `Instagram: ${REDES.instagram.handle}\nPágina: ${sitio}` },
  {
    titulo: "Reglas",
    texto: "1. Respeto con todo el mundo.\n2. Sin spam ni autopromoción.\n3. Nada de odio, acoso ni contenido sexual.\n4. Las opiniones sobre las prendas, con cariño.\n5. Lo que digan los mods se respeta.",
  },
  { titulo: "Encargos", texto: `Hago piezas a la medida. Cuéntame tu idea en ${sitio}/#encargos` },
];

export default async function Guia() {
  if (!(await sesionValida())) redirect("/admin");
  return (
    <main className="mx-auto max-w-2xl px-5 pb-24 pt-10 md:pt-16">
      <Link href="/admin" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">
        Volver al panel
      </Link>
      <h1 className="gotica mt-4 text-6xl md:text-7xl">Guía de Kick</h1>
      <p className="mt-4 text-lg leading-relaxed text-tiza/85">
        Los pasos 1 a 3 se hacen una sola vez, en el computador desde el que transmites (Windows). El paso 4 es lo de cada directo.
      </p>

      <Paso n={1} titulo="Arma tu canal">
        <p>
          Entra a <a className="enlace" href={KICK.url} target="_blank" rel="noopener noreferrer">kick.com</a> desde el navegador del computador
          (no desde la app) y abre el panel de creador. Sube las imágenes de la carpeta <b>kick</b> del kit: foto de perfil, banner e imagen de
          canal desconectado.
        </p>
        <p>En la parte de abajo del canal, crea un panel por cada imagen <b>kick-panel</b> y pega su texto:</p>
        <div className="space-y-3">
          {PANELES.map((p) => (
            <Copiar key={p.titulo} titulo={p.titulo} texto={p.texto} />
          ))}
        </div>
        <p>
          Los emotes de la carpeta <b>emotes</b> se suben en la sección de emotes del canal con estos nombres: dmeme, dmtijera, dmimperdible,
          dmhebilla, dmcierre y dmboton.
        </p>
      </Paso>

      <Paso n={2} titulo="Conecta el chat y las alertas">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Descarga Streamer.bot desde <a className="enlace" href="https://streamer.bot" target="_blank" rel="noopener noreferrer">streamer.bot</a> y
            ábrelo. Es gratis.
          </li>
          <li>En Platforms, entra a Kick y conecta tu cuenta.</li>
          <li>En Servers/Clients, abre WebSocket Server. Deja la dirección 127.0.0.1 y el puerto 8080, marca Auto Start y dale Start Server.</li>
        </ol>
        <p>Streamer.bot tiene que estar abierto cada vez que transmitas. Sin él, las escenas se ven pero sin chat ni alertas.</p>
      </Paso>

      <Paso n={3} titulo="Prepara OBS">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Descarga las{" "}
            <a className="enlace" href="/kit/doble-eme-escenas-obs.json" download>
              escenas de Doble Eme para OBS
            </a>
            . En OBS: Colección de escenas, Importar, elige ese archivo y luego selecciónalo en el mismo menú.
          </li>
          <li>
            Abre las propiedades de <b>Cámara mesa</b> y <b>Cámara cara</b> y elige tu cámara en cada una. En <b>Juego</b>, elige el juego cuando
            vayas a jugar.
          </li>
          <li>
            En Transiciones de escena, agrega una de tipo Stinger con el archivo <b>obs/doble-eme-stinger.webm</b> del kit. Punto de transición:
            600 ms.
          </li>
          <li>
            En Ajustes, Emisión, elige Personalizado y pega la URL y la clave de transmisión que te da Kick en tu panel de creador. Esa clave es
            secreta: no la compartas ni la muestres en cámara.
          </li>
          <li>En Ajustes, Salida: 1920 × 1080, 60 fps, 6000 kbps, fotograma clave cada 2 s.</li>
        </ol>
        <p>Si prefieres armar las escenas a mano, cada una es una fuente de Navegador de 1920 × 1080 con «Controlar audio desde OBS» marcado:</p>
        <div className="space-y-3">
          {ESCENAS.map((e) => (
            <Copiar key={e.slug} titulo={`${e.nombre}: ${e.uso}`} texto={`${SITIO_URL}/overlay/${e.slug}`} />
          ))}
        </div>
        <p>
          Para ensayar sin estar en vivo, agrega <b>?demo=1</b> al final del enlace: salen chat y alertas de prueba.
        </p>
      </Paso>

      <Paso n={4} titulo="En cada directo">
        <ol className="list-decimal space-y-2 pl-5">
          <li>Abre Streamer.bot y revisa que Kick y el WebSocket estén conectados.</li>
          <li>
            En el <Link className="enlace" href="/admin">panel</Link>, escribe el tema de hoy y toca <b>Estoy en vivo</b>.
          </li>
          <li>En OBS, ponte en la escena Enhebrando y dale Iniciar transmisión. La cuenta regresiva arranca sola.</li>
          <li>Cambia de escena según lo que hagas: Taller para coser, Probador para charlar, Partida para jugar, Cambio de hilo para las pausas.</li>
          <li>Para cerrar, pasa a Remate, despídete y detén la transmisión.</li>
          <li>
            En el panel, toca <b>Terminé el directo</b>.
          </li>
        </ol>
      </Paso>

      <Paso n={5} titulo="Si algo falla">
        <ul className="list-disc space-y-2 pl-5">
          <li>No aparece el chat: Streamer.bot está cerrado o el WebSocket Server no está encendido.</li>
          <li>Las alertas no suenan: en la fuente de navegador falta marcar «Controlar audio desde OBS».</li>
          <li>Una escena se ve vieja: en sus propiedades, dale «Actualizar caché de la página actual».</li>
          <li>La página no te muestra en vivo: toca «Estoy en vivo» en el panel.</li>
        </ul>
      </Paso>
    </main>
  );
}

function Paso({ n, titulo, children }: { n: number; titulo: string; children: ReactNode }) {
  return (
    <section className="mt-14 border-t border-tiza/15 pt-8">
      <h2 className="gotica text-4xl md:text-5xl">
        {n}. {titulo}
      </h2>
      <div className="mt-5 space-y-4 text-[17px] leading-relaxed text-tiza/85">{children}</div>
    </section>
  );
}
