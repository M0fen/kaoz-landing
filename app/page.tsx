import type { CSSProperties } from "react";
import Image from "next/image";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { HORARIO, KICK, REDES, SITIO_URL } from "@/lib/config";
import { Fragment } from "react";
import { ALIADOS, CLIPS, ENCARGO, LOOKS, NOCHE, NOCHE_FILA_1, PORTADA } from "@/lib/cromo";
import { BotonRunner, EstadoTaller, MediaTaller, PastillaEnVivo } from "@/components/sitio/Interactivos";
import { BotonFoto, Visor } from "@/components/sitio/Visor";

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

const externo = { target: "_blank", rel: "noopener noreferrer" } as const;
const retardo = (ms: number) => ({ "--retardo": `${ms}ms` }) as CSSProperties;
const mensajeEncargo = "Hola, Doble Eme. Quiero una pieza a la medida.";

const datosEstructurados = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Doble Eme",
  jobTitle: "Diseñadora de modas",
  url: SITIO_URL,
  sameAs: [REDES.instagram.url, KICK.url],
};

export default function Home() {
  return (
    <>
      <a href="#contenido" className="sr-only bg-tiza px-4 py-3 text-sm font-semibold text-noche focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]">
        Ir al contenido
      </a>
      <Encabezado />
      <main id="contenido">
        <Portada />
        <Taller />
        <Cromo />
        <Encargos />
      </main>
      <Pie />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
      <Analytics />
      <SpeedInsights />
    </>
  );
}

function Encabezado() {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="flex items-center justify-between px-5 py-5 md:px-10 md:py-7">
        <a href="#" aria-label="Doble Eme, inicio" className="-m-2 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/mark-blanco.svg" alt="" width={54} height={36} className="h-8 w-auto md:h-9" />
        </a>
        <nav aria-label="Secciones" className="flex items-center gap-8">
          <ul className="hidden gap-8 text-[15px] font-medium md:flex">
            <li><a className="hover:underline hover:underline-offset-[0.3em]" href="#en-vivo">En vivo</a></li>
            <li><a className="hover:underline hover:underline-offset-[0.3em]" href="#cromo">Cromo</a></li>
            <li><a className="hover:underline hover:underline-offset-[0.3em]" href="#encargos">Encargos</a></li>
          </ul>
          <PastillaEnVivo />
        </nav>
      </div>
    </header>
  );
}

function Portada() {
  return (
    <section className="relative isolate h-[100svh] min-h-[600px] overflow-hidden" aria-labelledby="titulo">
      <div className="absolute inset-0 grid grid-cols-1 md:grid-cols-3 md:gap-[3px]">
        {PORTADA.map((foto, i) => (
          <div key={foto.src} className={`cortina relative ${i > 0 ? "hidden md:block" : ""}`} style={retardo(i * 140)}>
            <Image
              src={foto.src}
              alt={foto.alt}
              fill
              priority={i === 0}
              sizes="(min-width: 768px) 34vw, 100vw"
              className="object-cover"
              style={{ objectPosition: foto.foco }}
            />
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-noche/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-noche via-noche/60 to-transparent" />

      <div className="relative flex h-full flex-col justify-end px-5 pb-8 md:px-10 md:pb-10">
        <h1 id="titulo" className="gotica aparece whitespace-nowrap text-[23.5vw] leading-[0.78] md:text-[24vw]" style={retardo(520)}>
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
            <a href="#encargos" className="enlace text-[15px] font-medium">
              Pedir una pieza
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Taller() {
  return (
    <section id="en-vivo" className="picos seccion-roja relative z-10 -mt-px scroll-mt-0 bg-rojo text-noche" aria-labelledby="t-envivo">
      <div className="mx-auto grid max-w-[1320px] gap-14 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2 id="t-envivo" className="gotica text-[17vw] leading-[0.84] sm:text-8xl sm:leading-[0.84] lg:text-[8.5rem]">
            El taller en vivo
          </h2>
          <EstadoTaller />
          <dl className="mt-10 border-t border-noche/30">
            {FORMATOS.map((f) => (
              <div key={f.nombre} className="grid gap-2 border-b border-noche/30 py-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-6">
                <dt className="gotica text-[2.6rem] leading-none">{f.nombre}</dt>
                <dd className="text-[17px] leading-snug">{f.que}</dd>
              </div>
            ))}
          </dl>
          {HORARIO.length > 0 && (
            <div className="mt-8">
              <h3 className="text-[15px] font-semibold">Horario</h3>
              <ul className="mt-2 space-y-1 text-[17px]">
                {HORARIO.map((h) => (
                  <li key={h.dia + h.hora}>
                    {h.dia}, {h.hora}
                    {h.que && <span>: {h.que}</span>}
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

function Cromo() {
  return (
    <section id="cromo" className="scroll-mt-0 pb-20 pt-28 md:pb-28 md:pt-40" aria-labelledby="t-cromo">
      <Visor grupos={{ looks: LOOKS, noche: NOCHE }}>
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <div className="grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
          <h2 id="t-cromo">
            <Image
              src="/cromo/cromo-lettering.webp"
              alt="Cromo"
              width={640}
              height={640}
              sizes="(min-width: 768px) 460px, 80vw"
              className="-mb-6 -ml-[6%] w-[min(86vw,460px)] mix-blend-lighten md:-mb-10"
            />
          </h2>
          <p className="max-w-[34ch] text-xl leading-snug md:pb-6 md:text-2xl">
            La colección de Doble Eme, hecha por artistas para artistas. Salió a la calle el 28 de marzo de 2026 en Safari Disco Club.
          </p>
        </div>

        <h3 className="gotica mt-20 text-5xl md:mt-28 md:text-7xl">Lookbook</h3>
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:mt-10 md:grid-cols-12 md:gap-x-5 md:gap-y-16">
          {LOOKS.map((foto, i) => (
            <li key={foto.src} className={DISPOSICION[i].celda}>
              <figure>
                <BotonFoto grupo="looks" i={i}>
                  <Image
                    src={foto.src}
                    alt={foto.alt}
                    width={foto.w}
                    height={foto.h}
                    sizes={DISPOSICION[i].sizes}
                    className={`h-auto w-full bg-[#111] object-cover ${DISPOSICION[i].recorte}`}
                  />
                </BotonFoto>
                <figcaption className="mt-3 text-sm leading-snug text-humo">{foto.alt}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-28 md:mt-40">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-5 md:flex-row md:items-end md:justify-between md:px-10">
          <h3 className="gotica text-5xl md:text-7xl">La noche</h3>
          <p className="max-w-[40ch] text-humo md:pb-2 md:text-right">El lanzamiento de Cromo en Safari Disco Club, con DJs, tarima y el público estrenando las piezas.</p>
        </div>
        {/* Celular: dos columnas. Escritorio: dos filas justificadas (cada foto crece según su proporción). */}
        <ul className="mt-8 columns-2 gap-1.5 px-1.5 md:mt-10 md:flex md:flex-wrap md:columns-auto" aria-label="Fotos de la noche de lanzamiento">
          {NOCHE.map((foto, i) => (
            <Fragment key={foto.src}>
              {i === NOCHE_FILA_1 && <li aria-hidden="true" className="hidden h-0 basis-full md:-mb-1.5 md:block" />}
              <li className="mb-1.5 break-inside-avoid md:mb-0 md:[flex:var(--r)_1_0%]" style={{ "--r": foto.w / foto.h } as CSSProperties}>
                <BotonFoto grupo="noche" i={i}>
                  <Image
                    src={foto.src}
                    alt={foto.alt}
                    width={foto.w}
                    height={foto.h}
                    sizes="(min-width: 768px) 30vw, 50vw"
                    className="h-auto w-full bg-[#111]"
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

function Encargos() {
  return (
    <section id="encargos" className="scroll-mt-0 border-t border-tiza/10 py-24 md:py-36" aria-labelledby="t-encargos">
      <div className="mx-auto grid max-w-[1320px] items-center gap-14 px-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:px-10 lg:gap-24">
        <div>
          <h2 id="t-encargos" className="gotica text-[18vw] leading-[0.84] sm:text-8xl sm:leading-[0.84] lg:text-[9rem]">
            Piezas a la medida
          </h2>
          <p className="mt-8 max-w-[38ch] text-lg leading-relaxed text-tiza/85 md:text-xl">
            Diseño y confección por encargo. Escríbeme con tu idea, tus medidas y para cuándo la necesitas, y la cortamos juntos.
          </p>
          <a href={REDES.whatsapp.url(mensajeEncargo)} {...externo} className="boton-claro mt-10">
            Escribir por WhatsApp
          </a>
        </div>
        <Image
          src={ENCARGO.src}
          alt={ENCARGO.alt}
          width={ENCARGO.w}
          height={ENCARGO.h}
          sizes="(min-width: 768px) 44vw, 100vw"
          className="h-auto w-full"
        />
      </div>
    </section>
  );
}

function Pie() {
  const redes = [
    { red: "Instagram", texto: REDES.instagram.handle, url: REDES.instagram.url },
    { red: "Kick", texto: `/${KICK.slug}`, url: KICK.url },
    { red: "WhatsApp", texto: "Escribir", url: REDES.whatsapp.url(mensajeEncargo) },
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
        <div className="mt-16 flex flex-col gap-2 text-sm text-humo sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Doble Eme</p>
          <a className="enlace" href={REDES.puntoNeutro} {...externo}>
            Sitio por PuntoNeutro
          </a>
        </div>
      </div>
    </footer>
  );
}
