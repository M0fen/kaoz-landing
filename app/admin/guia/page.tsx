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
        Los pasos 1 a 3 se hacen una sola vez, en el computador con Windows desde el que transmites. El paso 4 es lo de cada directo.
      </p>
      <p className="mt-3 border-l-4 border-rojo pl-4 text-lg leading-relaxed text-tiza/85">
        En tu computador ya quedaron listos los pasos 2 y 3: OBS, Streamer.bot y tu cuenta de Kick conectados. Si ya subiste las imágenes del
        canal, solo te queda el paso 4.
      </p>
      <section className="mt-6 border-l-4 border-rojo bg-[#140405] p-4 text-lg leading-relaxed text-tiza/85">
        <p className="font-semibold text-tiza">¿Lag, o la cámara se pone negra al cambiar de escena? Arréglalo así:</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Termina el directo y cierra OBS.</li>
          <li>
            Descarga{" "}
            <a className="enlace" href="/kit/doble-eme-arreglar-obs.zip" download>
              Arreglar OBS
            </a>
            , ábrelo y dale Extraer todo.
          </li>
          <li>
            Doble clic en «Arreglar OBS Doble Eme». Si Windows avisa, toca Más información y Ejecutar de todas formas. Al terminar, OBS
            se abre solo, ya ajustado.
          </li>
        </ol>
      </section>

      <Paso n={1} titulo="Arma tu canal">
        <p>
          Entra a <a className="enlace" href={KICK.url} target="_blank" rel="noopener noreferrer">kick.com</a> desde el navegador del computador
          (no desde la app) y abre el panel de creador. Descarga el{" "}
          <a className="enlace" href="/kit/doble-eme-kit-kick.zip" download>
            kit de Doble Eme
          </a>
          , descomprímelo y sube las imágenes de la carpeta <b>kick</b>: foto de perfil, banner e imagen de canal desconectado.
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

      <Paso n={2} titulo="Instala todo con un doble clic">
        <div className="border-l-4 border-rojo pl-4">
          <p className="font-semibold text-tiza">Antes: el código de Kick</p>
          <p className="mt-1">
            Para mostrar la clave de transmisión, Kick pide un código de 6 números de una app de autenticación del celular. Si nunca la
            activaste: instala Google Authenticator, entra a{" "}
            <a className="enlace" href="https://kick.com/settings/security" target="_blank" rel="noopener noreferrer">
              kick.com/settings/security
            </a>
            , toca Enable 2FA, escanea el código QR con la app y escribe los 6 números. Si ya estaba activa, abre la app donde la tengas
            (Google Authenticator, Microsoft Authenticator o Authy) y busca «Kick». Si el código no sirve, revisa que la hora del celular
            esté bien.
          </p>
        </div>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Descarga el{" "}
            <a className="enlace" href="/kit/doble-eme-instalador.zip" download>
              instalador de Doble Eme
            </a>{" "}
            y descomprímelo (clic derecho, Extraer todo).
          </li>
          <li>
            Abre la carpeta y dale doble clic a <b>Instalar Doble Eme</b>. Si Windows muestra un aviso azul, toca «Más información» y luego
            «Ejecutar de todas formas».
          </li>
          <li>Responde lo que te va preguntando. Cuando pida la URL y la clave de transmisión, cópialas de tu panel de creador de Kick.</li>
        </ol>
        <p>
          El instalador deja OBS con las seis escenas, la transición y la calidad, guarda tu clave solo en tu computador, descarga Streamer.bot
          y crea en el escritorio el acceso <b>Empezar directo</b>. La clave es secreta: no la compartas ni la muestres en cámara.
        </p>
      </Paso>

      <Paso n={3} titulo="Tres cosas a mano, una sola vez">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            En OBS, doble clic en <b>Cámara mesa</b> y elige tu cámara. Si tienes una segunda cámara, elígela en <b>Cámara cara</b>; si
            no, déjala vacía y corre Arreglar OBS, que usa la misma cámara en todas las escenas. En <b>Juego</b>, elige el juego cuando vayas a jugar. Si OBS ofrece un asistente de configuración al abrir, dile que no.
          </li>
          <li>
            En Streamer.bot, primero dale Login abajo a la izquierda e inicia sesión en la web de Streamer.bot (Kick no conecta sin eso).
            Luego entra a Platforms, Kick, y en Broadcaster Account dale Log In para autorizar tu cuenta de Kick. Después, en
            Servers/Clients, abre WebSocket Server, marca Auto Start y dale Start Server.
          </li>
          <li>
            En la{" "}
            <a className="enlace" href="https://streamer.bot/user/integrations/kick" target="_blank" rel="noopener noreferrer">
              web de Streamer.bot, en Kick
            </a>
            , dale Connect Kick hasta que diga Active. Para probar, en esa misma página elige Send a test event, Chat message, y dale Send:
            el mensaje tiene que salir en el overlay de OBS. No se publica en Kick.
          </li>
          <li>
            Para leer tu chat dentro de OBS: en OBS, Paneles, Paneles de navegador personalizados. Escribe Chat como nombre, pega esta
            dirección y dale Aplicar. Ahí solo se lee; para escribir, usa kick.com o el celular.
            <div className="mt-3">
              <Copiar titulo="Chat de Kick para OBS" texto="https://kick.com/popout/dobleemekaoz/chat" />
            </div>
          </li>
        </ol>
        <details className="border border-tiza/20 p-4">
          <summary className="cursor-pointer text-[15px] font-semibold">Si el instalador no funciona: armar OBS a mano</summary>
          <div className="mt-4 space-y-4">
            <p>
              Descarga las{" "}
              <a className="enlace" href="/kit/doble-eme-escenas-obs.json" download>
                escenas para OBS
              </a>{" "}
              y en OBS ve a Colección de escenas, Importar. La transición es de tipo Stinger con el archivo doble-eme-stinger.webm, punto de
              transición 600 ms. En Ajustes, Emisión, elige Personalizado y pega la URL y la clave de Kick. En Ajustes, Salida: 1920 × 1080,
              30 fps, 4500 kbps.
            </p>
            <p>Cada escena es una fuente de Navegador de 1920 × 1080 con «Controlar audio desde OBS» marcado:</p>
            <div className="space-y-3">
              {ESCENAS.map((e) => (
                <Copiar key={e.slug} titulo={`${e.nombre}: ${e.uso}`} texto={`${SITIO_URL}/overlay/${e.slug}`} />
              ))}
            </div>
          </div>
        </details>
      </Paso>

      <Paso n={4} titulo="En cada directo">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Cierra las videollamadas y apps que usen la cámara: solo puede estar en una app a la vez. Luego, doble clic en{" "}
            <b>Empezar directo</b>, en el escritorio. Abre Streamer.bot, OBS y este panel.
          </li>
          <li>
            En el <Link className="enlace" href="/admin">panel</Link>, escribe el tema de hoy y toca <b>Estoy en vivo</b>.
          </li>
          <li>En OBS, ponte en la escena Enhebrando y dale Iniciar transmisión. La cuenta regresiva arranca sola.</li>
          <li>Cambia de escena según lo que hagas: Taller para coser, Probador para charlar, Partida para jugar, Cambio de hilo para las pausas.</li>
          <li>Para cerrar, pasa a Remate, despídete y detén la transmisión.</li>
          <li>
            En el panel, toca <b>Terminé el directo</b>. Luego cierra OBS y Streamer.bot, así el próximo «Empezar directo» los abre limpios.
          </li>
        </ol>
      </Paso>

      <Paso n={5} titulo="Si algo falla">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            No aparece el chat: Streamer.bot está cerrado, el WebSocket Server no está encendido o en la web de Streamer.bot Kick no dice
            Active. Si Streamer.bot muestra un aviso amarillo de Kick, dale clic y vuelve a conectar Kick.
          </li>
          <li>
            La cámara se ve negra: ciérrala en las otras apps. Si sigue negra, en OBS abre sus propiedades y dale Desactivar y luego
            Activar.
          </li>
          <li>OBS avisa que ya está abierto: toca Salir, ya lo tienes abierto. Pasa si le das a «Empezar directo» sin haberlo cerrado.</li>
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
