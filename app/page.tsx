import Image from "next/image";
import { KICK, REDES } from "@/lib/config";
import { ALIADOS, CLIPS, LOOKS, NOCHE } from "@/lib/cromo";
import { Etiqueta, Firma, LogoCromo, Pieza, Puntada } from "@/components/marca/Marca";
import { BotonRunner, Clip, LineaEstado, PastillaEnVivo, ReproductorKick } from "@/components/sitio/Interactivos";

const ESCENAS_TALLER = [
  { nombre: "Taller", que: "Diseño y confección en vivo: de la idea al patrón, del patrón a la prenda." },
  { nombre: "Probador", que: "Charla con el chat sobre moda, procesos y lo que vaya saliendo." },
  { nombre: "Partida", que: "Juego, para bajar la aguja un rato." },
];

export default function Home() {
  return (
    <>
      <a href="#contenido" className="rotulo sr-only bg-plata px-4 py-2 text-xs text-negro focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]">
        Ir al contenido
      </a>
      <Encabezado />
      <main id="contenido">
        <Portada />
        <EnVivoSeccion />
        <CromoSeccion />
        <Encargos />
      </main>
      <Pie />
    </>
  );
}

function Encabezado() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-plata/10 bg-negro/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
        <a href="#" className="flex items-center gap-3" aria-label="Doble Eme, inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/mark-blanco.svg" alt="" width={40} height={27} />
          <span className="display text-lg tracking-tight">Doble Eme</span>
        </a>
        <nav aria-label="Secciones" className="flex items-center gap-6">
          <ul className="rotulo hidden gap-7 text-[11px] text-tenue md:flex">
            <li><a className="hover:text-plata" href="#en-vivo">En vivo</a></li>
            <li><a className="hover:text-plata" href="#cromo">Cromo</a></li>
            <li><a className="hover:text-plata" href="#encargos">Encargos</a></li>
          </ul>
          <PastillaEnVivo />
        </nav>
      </div>
    </header>
  );
}

function Portada() {
  return (
    <section className="relative flex min-h-[100svh] items-end overflow-hidden md:items-center" aria-labelledby="titulo">
      <Image
        src="/marca/kv-a.webp"
        alt="El logo de Doble Eme en cromo, cosido con hilo rojo sobre tela negra"
        fill
        priority
        sizes="100vw"
        className="object-cover object-[22%_50%] md:object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-negro via-negro/60 to-negro/20 md:bg-gradient-to-r md:from-transparent md:via-negro/30 md:to-negro/85" />
      <div className="relative mx-auto w-full max-w-7xl px-5 pb-16 pt-32 md:px-8 md:pb-0">
        <div className="md:ml-auto md:w-[46%]">
          <p className="rotulo text-xs text-hilo-texto md:text-sm">{"// "}Taller en vivo</p>
          <h1 id="titulo" className="display mt-4 text-[18.5vw] leading-[0.86] md:text-[8.5vw] xl:text-[132px]">
            Doble
            <br />
            Eme
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-cromo-claro md:text-lg">
            Diseño, confección, charla y juego. En vivo desde el taller.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={KICK.url} target="_blank" rel="noopener noreferrer" className="rotulo bg-hilo px-6 py-4 text-xs text-plata transition hover:bg-[#ff1a1a]">
              Ver en Kick
            </a>
            <a href={REDES.instagram.url} target="_blank" rel="noopener noreferrer" className="rotulo border border-plata/50 px-6 py-4 text-xs text-plata transition hover:border-plata">
              Instagram
            </a>
          </div>
          <div className="mt-10 flex items-center gap-4 text-xs text-tenue">
            <Firma />
            <span className="rotulo">Hecho a mano</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Titular({ antes, titulo, id }: { antes: string; titulo: string; id: string }) {
  return (
    <div>
      <p className="rotulo text-xs text-hilo-texto">{"// "}{antes}</p>
      <h2 id={id} className="display mt-3 text-5xl md:text-7xl">{titulo}</h2>
      <Puntada ancho={260} className="mt-5" />
    </div>
  );
}

function EnVivoSeccion() {
  return (
    <section id="en-vivo" className="papel scroll-mt-16 py-24 md:py-32" aria-labelledby="t-envivo">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Titular antes="Kick" titulo="En vivo" id="t-envivo" />
          <LineaEstado />
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="relative aspect-video w-full border border-plata/60 bg-grafito">
            <ReproductorKick />
            <span className="rotulo pointer-events-none absolute left-4 top-4 bg-negro/70 px-2 py-1 text-[10px] text-plata">Pieza 01 · Directo</span>
          </div>
          <ul className="flex flex-col gap-4">
            {ESCENAS_TALLER.map((e, i) => (
              <li key={e.nombre} className="etiqueta tejido">
                <div className="text-[11px] text-tenue">Escena 0{i + 1}</div>
                <div className="display mt-1 text-2xl tracking-tight text-plata">{e.nombre}</div>
                <p className="mt-2 text-sm normal-case leading-relaxed tracking-normal text-cromo-claro">{e.que}</p>
              </li>
            ))}
            <li>
              <a href={KICK.url} target="_blank" rel="noopener noreferrer" className="rotulo block border border-hilo px-5 py-4 text-center text-xs text-plata transition hover:bg-hilo">
                Seguir en Kick
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function CromoSeccion() {
  return (
    <section id="cromo" className="scroll-mt-16 border-t border-plata/10 py-24 md:py-32" aria-labelledby="t-cromo">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="rotulo text-xs text-hilo-texto">{"// "}Colección</p>
            <h2 id="t-cromo" className="sr-only">Cromo</h2>
            <Image src="/cromo/cromo-lettering.webp" alt="Cromo, en letras góticas de metal que chorrean" width={640} height={640} className="mt-2 w-full max-w-md mix-blend-lighten" />
          </div>
          <div>
            <p className="text-lg leading-relaxed text-cromo-claro md:text-xl">
              La colección de Doble Eme y la noche en que salió a la calle. Hecho por artistas, para artistas.
            </p>
            <Etiqueta className="tejido mt-8 inline-block text-xs text-plata">
              Lanzamiento
              <br />
              <span className="text-tenue">28 de marzo de 2026</span>
              <br />
              <span className="text-tenue">Safari Disco Club</span>
            </Etiqueta>
          </div>
        </div>

        <h3 className="rotulo mt-24 text-xs text-tenue">Lookbook</h3>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {LOOKS.map((l, i) => (
            <li key={l.src} className="group relative overflow-hidden bg-grafito">
              <Image
                src={l.src}
                alt={l.alt}
                width={l.w}
                height={l.h}
                sizes="(min-width: 768px) 25vw, 50vw"
                className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
              <span className="rotulo absolute bottom-3 left-3 bg-negro/70 px-2 py-1 text-[10px] text-plata">Look {String(i + 1).padStart(2, "0")}</span>
            </li>
          ))}
        </ul>

        <h3 className="rotulo mt-24 text-xs text-tenue">La noche</h3>
        <ul className="-mx-5 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-4 md:mx-0 md:px-0" aria-label="Fotos de la noche de lanzamiento">
          {NOCHE.map((n) => (
            <li key={n.src} className="w-[70vw] flex-none snap-start md:w-[22rem]">
              <Image src={n.src} alt={n.alt} width={n.w} height={n.h} sizes="(min-width: 768px) 352px, 70vw" className="aspect-[4/5] w-full bg-grafito object-cover" />
            </li>
          ))}
        </ul>

        <h3 className="rotulo mt-20 text-xs text-tenue">Detrás del taller</h3>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CLIPS.map((c) => (
            <li key={c.src}>
              <Clip {...c} />
            </li>
          ))}
        </ul>

        <div className="mt-20 flex flex-col gap-10 border-t border-dashed border-plata/15 pt-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="rotulo text-xs text-tenue">Con</h3>
            <ul className="mt-5 flex flex-wrap items-center gap-6">
              {ALIADOS.map((a) => (
                <li key={a.nombre}>
                  <Image src={a.src} alt={a.nombre} width={120} height={80} className="h-16 w-auto object-contain opacity-80 grayscale transition hover:opacity-100" />
                </li>
              ))}
            </ul>
          </div>
          <BotonRunner />
        </div>
      </div>
    </section>
  );
}

function Encargos() {
  return (
    <section id="encargos" className="relative scroll-mt-16 overflow-hidden border-t border-plata/10 py-24 md:py-32" aria-labelledby="t-encargos">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 md:grid-cols-2 md:px-8">
        <div>
          <Titular antes="Encargos" titulo="Piezas a la medida" id="t-encargos" />
          <p className="mt-8 max-w-md text-base leading-relaxed text-cromo-claro md:text-lg">
            Diseño y confección por encargo. Cuéntame qué quieres y lo cortamos juntos.
          </p>
          <a
            href={REDES.whatsapp.url("Hola, Doble Eme. Quiero una pieza a la medida.")}
            target="_blank"
            rel="noopener noreferrer"
            className="rotulo mt-10 inline-block bg-hilo px-6 py-4 text-xs text-plata transition hover:bg-[#ff1a1a]"
          >
            Escribir por WhatsApp
          </a>
        </div>
        <div className="relative mx-auto aspect-[4/3] w-full max-w-lg">
          <Pieza ancho={520} alto={390} rotulo="Pieza 04 · Encargo" className="!relative !h-auto !w-full" style={{ aspectRatio: "4 / 3" }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <LogoCromo ancho={300} />
            </div>
          </Pieza>
        </div>
      </div>
    </section>
  );
}

function Pie() {
  return (
    <footer className="papel border-t border-plata/10 pb-10 pt-20">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <ul className="grid gap-px border border-plata/15 bg-plata/15 md:grid-cols-2">
          <li className="bg-negro">
            <a href={REDES.instagram.url} target="_blank" rel="noopener noreferrer" className="group block p-6 sm:p-8 md:p-10">
              <span className="rotulo text-xs text-tenue">Instagram</span>
              <span className="display mt-3 block text-[6.2vw] group-hover:text-hilo-texto sm:text-3xl md:text-[1.35rem] lg:text-[2rem] xl:text-[2.5rem]">{REDES.instagram.handle}</span>
            </a>
          </li>
          <li className="bg-negro">
            <a href={KICK.url} target="_blank" rel="noopener noreferrer" className="group block p-6 sm:p-8 md:p-10">
              <span className="rotulo text-xs text-tenue">Kick</span>
              <span className="display mt-3 block text-[6.2vw] group-hover:text-hilo-texto sm:text-3xl md:text-[1.35rem] lg:text-[2rem] xl:text-[2.5rem]">/{KICK.slug}</span>
            </a>
          </li>
        </ul>
        <div className="mt-14 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <Etiqueta className="inline-block self-start text-[11px] text-plata">
            Doble Eme
            <br />
            <Firma className="text-tenue" />
            <br />
            <span className="text-tenue">Hecho a mano</span>
          </Etiqueta>
          <p className="rotulo text-[10px] leading-relaxed text-tenue">
            © {new Date().getFullYear()} Doble Eme ·{" "}
            <a className="underline decoration-plata/30 underline-offset-4 hover:text-plata" href={REDES.puntoNeutro} target="_blank" rel="noopener noreferrer">
              Sitio por PuntoNeutro
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
