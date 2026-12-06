import type { CSSProperties } from "react";
import Image from "next/image";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { KICK, REDES, SITIO_URL } from "@/lib/config";
import { leerContenido, pesos, type Contenido, type Pieza } from "@/lib/contenido";
import { Fragment } from "react";
import { ALIADOS, CLIPS, ENCARGO, LOOKS, NOCHE, NOCHE_FILA_1, PORTADA, type Foto } from "@/lib/cromo";
import { BotonRunner, EstadoTaller, MediaTaller, PastillaEnVivo } from "@/components/sitio/Interactivos";
import { BotonFoto, Visor } from "@/components/sitio/Visor";
import { FormularioEncargo } from "@/components/sitio/Encargo";

const FORMATOS = [
  { nombre: "Taller", que: "Diseño y confección: de la idea al patrón y del patrón a la prenda." },
  { nombre: "Probador", que: "Charla con el chat sobre moda, procesos y lo que vaya saliendo." },
  { nombre: "Partida", que: "Juego, para bajar la aguja un rato." },
];

// Composición del lookbook en la retícula de 12 columnas
const DISPOSICION = [
  { celda: "col-span-2 md:col-span-7", sizes: "(min-width: 768px) 58vw, 100vw", recorte: "" },
  { celda: "md:col-span-5 md:self-end", sizes: "(min-width: 768px) 42vw, 50vw", recorte: "aspect-[3/4] md:aspect-auto" },
  { celda: "md:col-span-4", sizes: "(min-width: 768px) 33vw, 50vw", recorte: "aspect-[3/4] md:aspect-auto" },
  { celda: "md:col-span-4", sizes: "(min-width: 768px) 33vw, 50vw", recorte: "aspect-[3/4] md:aspect-auto" },
  { celda: "md:col-span-4", sizes: "(min-width: 768px) 33vw, 50vw", recorte: "aspect-[3/4] md:aspect-auto" },
];

export const revalidate = 300;

const externo = { target: "_blank", rel: "noopener noreferrer" } as const;
const retardo = (ms: number) => ({ "--retardo": `${ms}ms` }) as CSSProperties;

const datosEstructurados = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Doble Eme",
  jobTitle: "Diseñadora de modas",
  url: SITIO_URL,
  sameAs: [REDES.instagram.url, KICK.url],
};

export default async function Home() {
  const c = await leerContenido();
  return (
    <>
      <div className="hilo-progreso" aria-hidden="true" />
      <a href="#contenido" className="sr-only bg-tiza px-4 py-3 text-sm font-semibold text-noche focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]">
        Ir al contenido
      </a>
      <Encabezado piezas={c.piezas.length > 0} />
      <main id="contenido">
        <Portada fotos={c.portada.length ? c.portada : PORTADA} />
        <Taller anuncio={c.anuncio} horario={c.horario} />
        {c.sobre.texto && <SobreElla sobre={c.sobre} />}
        <Cromo looks={c.looks.length ? c.looks : LOOKS} />
        {c.piezas.length > 0 && <Piezas piezas={c.piezas} />}
        <Encargos encargos={c.encargos} />
      </main>
      <Pie mensaje={c.encargos.mensaje} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
      <Analytics />
      <SpeedInsights />
    </>
  );
}

function Encabezado({ piezas }: { piezas: boolean }) {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="flex items-center justify-between px-5 py-5 md:px-10 md:py-7">
        <a href="#" aria-label="Doble Eme, inicio" className="-m-2 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/mark-blanco.svg" alt="" width={54} height={36} className="h-8 w-auto md:h-9" />
        </a>
        <nav aria-label="Secciones" className="flex items-center gap-8">
          <ul className="hidden gap-8 text-[15px] font-medium md:flex">
            <li><a className="inline-flex min-h-11 items-center hover:underline hover:underline-offset-[0.3em]" href="#en-vivo">En vivo</a></li>
            <li><a className="inline-flex min-h-11 items-center hover:underline hover:underline-offset-[0.3em]" href="#cromo">Cromo</a></li>
            {piezas && <li><a className="inline-flex min-h-11 items-center hover:underline hover:underline-offset-[0.3em]" href="#piezas">Piezas</a></li>}
            <li><a className="inline-flex min-h-11 items-center hover:underline hover:underline-offset-[0.3em]" href="#encargos">Encargos</a></li>
          </ul>
          <PastillaEnVivo />
        </nav>
      </div>
    </header>
  );
}

function Portada({ fotos }: { fotos: Foto[] }) {
  const columnas = ["md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3"][Math.min(fotos.length, 3) - 1];
  return (
    <section className="relative isolate h-[100svh] min-h-[600px] overflow-hidden" aria-labelledby="titulo">
      <div className={`absolute inset-0 grid grid-cols-1 md:gap-[3px] ${columnas}`}>
        {fotos.slice(0, 3).map((foto, i) => (
          <div key={foto.src} className={`cortina relative ${i > 0 ? "hidden md:block" : ""}`} style={retardo(i * 140)}>
            <Image
              src={foto.src}
              alt={foto.alt}
              fill
              priority={i === 0}
              sizes={`(min-width: 768px) ${Math.ceil(100 / Math.min(fotos.length, 3))}vw, 100vw`}
              className="object-cover object-[50%_22%]"
            />
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-noche/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-noche via-noche/60 to-transparent" />

      <div className="relative flex h-full flex-col justify-end px-5 pb-8 md:px-10 md:pb-10">
        <h1 id="titulo" className="gotica tejer whitespace-nowrap text-[23.5vw] leading-[0.78] md:text-[24vw]" style={retardo(520)}>
          Doble Eme
        </h1>
        <div className="aparece mt-7 flex flex-col gap-7 md:mt-9 md:flex-row md:items-end md:justify-between" style={retardo(760)}>
          <p className="max-w-[32ch] text-lg leading-snug md:text-xl">
            Diseñadora de modas. Diseña y cose en vivo en Kick, y hace piezas a la medida.
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <a href={KICK.url} {...externo} className="boton-claro">
              Seguir en Kick
            </a>
            <a href="#encargos" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">
              Pedir una pieza
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Taller({ anuncio, horario }: Pick<Contenido, "anuncio" | "horario">) {
  return (
    <section id="en-vivo" className="picos seccion-roja relative z-10 -mt-px scroll-mt-0 bg-rojo text-noche" aria-labelledby="t-envivo">
      <div className="mx-auto grid max-w-[1320px] gap-14 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2 id="t-envivo" className="gotica tejer-al-ver text-[17vw] leading-[0.84] sm:text-8xl sm:leading-[0.84] lg:text-[8.5rem]">
            El taller en vivo
          </h2>
          <EstadoTaller />
          {anuncio.activo && (anuncio.cuando || anuncio.texto) && (
            <div className="mt-4 max-w-[40ch] text-lg leading-snug md:text-xl">
              <p className="font-semibold">Próximo directo{anuncio.cuando && `: ${anuncio.cuando}`}</p>
              {anuncio.texto && <p className="mt-1">{anuncio.texto}</p>}
            </div>
          )}
          <dl className="mt-10 border-t border-noche/30">
            {FORMATOS.map((f) => (
              <div key={f.nombre} className="grid gap-2 border-b border-noche/30 py-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-6">
                <dt className="gotica text-[2.6rem] leading-none">{f.nombre}</dt>
                <dd className="text-[17px] leading-snug">{f.que}</dd>
              </div>
            ))}
          </dl>
          {horario.length > 0 && (
            <div className="mt-8">
              <h3 className="text-[15px] font-semibold">Horario</h3>
              <ul className="mt-2 max-w-md text-[17px]">
                {horario.map((h) => (
                  <li key={h.dia + h.hora} className="flex justify-between gap-6 border-b border-noche/20 py-2">
                    <span className="font-semibold">
                      {h.dia}, {h.hora}
                    </span>
                    {h.que && <span>{h.que}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <a href={KICK.url} {...externo} className="boton-oscuro mt-10">
            Seguir en Kick
          </a>
        </div>
        <MediaTaller clips={CLIPS.slice(0, 3)} />
      </div>
    </section>
  );
}

function SobreElla({ sobre }: { sobre: Contenido["sobre"] }) {
  const parrafos = sobre.texto.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
  return (
    <section id="sobre" className="scroll-mt-0 pt-24 md:pt-36" aria-labelledby="t-sobre">
      <div className={`mx-auto grid max-w-[1320px] items-center gap-12 px-5 md:px-10 lg:gap-24 ${sobre.foto ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" : ""}`}>
        {sobre.foto && (
          <div className="cortar-al-ver">
            <Image src={sobre.foto.src} alt={sobre.foto.alt} width={sobre.foto.w} height={sobre.foto.h} sizes="(min-width: 768px) 44vw, 100vw" className="h-auto w-full bg-[#111]" />
          </div>
        )}
        <div>
          <h2 id="t-sobre" className="gotica tejer-al-ver text-[17vw] leading-[0.84] sm:text-8xl sm:leading-[0.84] lg:text-[8.5rem]">
            La diseñadora
          </h2>
          <div className="mt-8 max-w-[52ch] space-y-5 text-lg leading-relaxed text-tiza/85 md:text-xl">
            {parrafos.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Cromo({ looks }: { looks: Foto[] }) {
  return (
    <section id="cromo" className="scroll-mt-0 pb-20 pt-20 md:pb-28 md:pt-40" aria-labelledby="t-cromo">
      <Visor grupos={{ looks, noche: NOCHE }}>
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <div className="grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
          <h2 id="t-cromo">
            <Image
              src="/cromo/cromo-lettering.webp"
              alt="Cromo"
              width={1400}
              height={1400}
              sizes="(min-width: 768px) 460px, 80vw"
              className="-mb-6 -ml-[6%] w-[min(86vw,460px)] mix-blend-lighten md:-mb-10"
            />
          </h2>
          <p className="max-w-[34ch] text-xl leading-snug md:pb-6 md:text-2xl">
            La colección de Doble Eme, hecha por artistas para artistas. Salió a la calle el 28 de marzo de 2026 en Safari Disco Club.
          </p>
        </div>

        <h3 className="gotica tejer-al-ver mt-20 text-5xl md:mt-28 md:text-7xl">Lookbook</h3>
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:mt-10 md:grid-cols-12 md:gap-x-5 md:gap-y-16">
          {looks.map((foto, i) => {
            const d = DISPOSICION[Math.min(i, DISPOSICION.length - 1)];
            return (
            <li key={foto.src} className={d.celda}>
              <figure>
                <BotonFoto grupo="looks" i={i} className="cortar-al-ver">
                  <Image
                    src={foto.src}
                    alt={foto.alt}
                    width={foto.w}
                    height={foto.h}
                    sizes={d.sizes}
                    className={`h-auto w-full bg-[#111] object-cover ${d.recorte}`}
                  />
                </BotonFoto>
                <figcaption className="mt-3 text-sm leading-snug text-humo">{foto.alt}</figcaption>
              </figure>
            </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-28 md:mt-40">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-5 md:flex-row md:items-end md:justify-between md:px-10">
          <h3 className="gotica tejer-al-ver text-5xl md:text-7xl">La noche</h3>
          <p className="max-w-[40ch] text-humo md:pb-2 md:text-right">El lanzamiento de Cromo en Safari Disco Club, con DJs, tarima y el público estrenando las piezas.</p>
        </div>
        {/* Celular: cuadrícula pareja de dos columnas. Escritorio: dos filas justificadas (cada foto crece según su proporción). */}
        <ul className="mt-8 grid grid-cols-2 gap-1.5 px-1.5 md:mt-10 md:flex md:flex-wrap" aria-label="Fotos de la noche de lanzamiento">
          {NOCHE.map((foto, i) => (
            <Fragment key={foto.src}>
              {i === NOCHE_FILA_1 && <li aria-hidden="true" className="hidden h-0 basis-full md:-mb-1.5 md:block" />}
              <li className={`${i === 0 ? "col-span-2" : ""} md:[flex:var(--r)_1_0%]`} style={{ "--r": foto.w / foto.h } as CSSProperties}>
                <BotonFoto grupo="noche" i={i} className="cortar-al-ver">
                  <Image
                    src={foto.src}
                    alt={foto.alt}
                    width={foto.w}
                    height={foto.h}
                    sizes="(min-width: 768px) 30vw, 50vw"
                    className={`h-auto w-full bg-[#111] object-cover ${i === 0 ? "" : "aspect-[4/5] md:aspect-auto"}`}
                  />
                </BotonFoto>
              </li>
            </Fragment>
          ))}
        </ul>
      </div>

      <div className="mx-auto mt-14 flex max-w-[1320px] flex-col gap-5 px-5 md:flex-row md:items-center md:justify-between md:px-10">
        <p className="text-humo">
          Con {ALIADOS.slice(0, -1).map((a) => a.nombre).join(", ")} y {ALIADOS[ALIADOS.length - 1].nombre}.
        </p>
        <BotonRunner />
      </div>
      </Visor>
    </section>
  );
}

function Piezas({ piezas }: { piezas: Pieza[] }) {
  return (
    <section id="piezas" className="scroll-mt-0 border-t border-tiza/10 py-24 md:py-36" aria-labelledby="t-piezas">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 id="t-piezas" className="gotica tejer-al-ver text-[18vw] leading-[0.84] sm:text-8xl sm:leading-[0.84] lg:text-[9rem]">
            Piezas
          </h2>
          <p className="max-w-[36ch] text-humo md:pb-3 md:text-right">Lo que hay listo para llevar. Se piden por WhatsApp.</p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:mt-14 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {piezas.map((p) => (
            <li key={p.foto.src} className="flex flex-col">
              <div className="cortar-al-ver">
                <Image
                  src={p.foto.src}
                  alt={p.nombre}
                  width={p.foto.w}
                  height={p.foto.h}
                  sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                  className={`aspect-[4/5] h-auto w-full bg-[#111] object-cover ${p.agotada ? "opacity-50" : ""}`}
                />
              </div>
              <h3 className="mt-3 text-[17px] font-semibold leading-snug">{p.nombre}</h3>
              {p.nota && <p className="mt-0.5 text-sm text-humo">{p.nota}</p>}
              <p className="mt-1 text-[17px]">{p.agotada ? "Agotada" : p.precio > 0 ? pesos(p.precio) : "Precio por WhatsApp"}</p>
              {!p.agotada && (
                <a
                  href={REDES.whatsapp.url(`Hola, Doble Eme. Quiero la pieza «${p.nombre}»${p.precio > 0 ? ` (${pesos(p.precio)})` : ""}.`)}
                  {...externo}
                  className="enlace mt-auto inline-flex min-h-11 items-center self-start pt-1 text-[15px] font-medium"
                >
                  Pedir por WhatsApp
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Encargos({ encargos }: { encargos: Contenido["encargos"] }) {
  return (
    <section id="encargos" className="scroll-mt-0 border-t border-tiza/10 py-24 md:py-36" aria-labelledby="t-encargos">
      <div className="mx-auto grid max-w-[1320px] items-start gap-14 px-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:px-10 lg:gap-24">
        <div>
          <h2 id="t-encargos" className="gotica tejer-al-ver text-[18vw] leading-[0.84] sm:text-8xl sm:leading-[0.84] lg:text-[9rem]">
            Piezas a la medida
          </h2>
          <p className="mt-8 max-w-[38ch] text-lg leading-relaxed text-tiza/85 md:text-xl">
            {encargos.texto}
          </p>
          <FormularioEncargo saludo={encargos.mensaje} />
        </div>
        <div className="cortar-al-ver">
          <Image
            src={ENCARGO.src}
            alt={ENCARGO.alt}
            width={ENCARGO.w}
            height={ENCARGO.h}
            sizes="(min-width: 768px) 44vw, 100vw"
            className="h-auto w-full"
          />
        </div>
      </div>
    </section>
  );
}

function Pie({ mensaje }: { mensaje: string }) {
  const redes = [
    { red: "Instagram", texto: REDES.instagram.handle, url: REDES.instagram.url },
    { red: "Kick", texto: `/${KICK.slug}`, url: KICK.url },
    { red: "WhatsApp", texto: "Escribir", url: REDES.whatsapp.url(mensaje) },
  ];
  return (
    <footer className="border-t border-tiza/10 px-5 pb-10 pt-16 md:px-10 md:pt-20">
      <div className="mx-auto max-w-[1320px]">
        <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between">
          <Image src="/marca/cromo.webp" alt="Doble Eme" width={1000} height={711} sizes="208px" className="w-40 md:w-52" />
          <ul className="grid gap-6 sm:grid-cols-3 sm:gap-12">
            {redes.map((r) => (
              <li key={r.red}>
                <a href={r.url} {...externo} className="group block">
                  <span className="block text-sm text-humo">{r.red}</span>
                  <span className="enlace mt-1 inline-block text-xl font-medium">{r.texto}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-16 flex flex-col text-sm text-humo sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Doble Eme</p>
          <a className="enlace inline-flex min-h-11 items-center self-start" href={REDES.puntoNeutro} {...externo}>
            Sitio por PuntoNeutro
          </a>
        </div>
      </div>
    </footer>
  );
}
