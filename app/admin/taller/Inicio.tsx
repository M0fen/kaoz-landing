"use client";

import Image from "next/image";
import Link from "next/link";
import { DISENOS, GRUPOS, type Doc } from "@/lib/taller/datos";
import { borrarMesa } from "./acciones";
import { AlCurso } from "./guia/AlCurso";
import { useDoc } from "./useDoc";

const fecha = (iso: string) => (iso ? new Date(iso).toLocaleDateString("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" }) : "");
const PUERTAS = [
  ["/admin/taller/mesa", "Mesa de dibujo", "Dibuja a tamaño real, calca tus fotos a escala, arma piezas con margen de costura y exporta."],
  ["/admin/taller/mesa?copiar=1", "Copiar una prenda", "Tómale una foto con una hoja carta al lado y sale su contorno a tamaño real, sin el fondo."],
  ["/admin/taller/medidas", "Medidas", "Guarda las medidas de cada persona para sacar sus moldes."],
  ["/admin/taller/pava", "Pava Desfase", "La pava de ala en espiral, con vista 3D y moldes."],
];

export function Inicio({ doc: inicial, nube }: { doc: Doc; nube: boolean }) {
  const { doc, guardar, aviso, ocupado } = useDoc(inicial, nube);
  const nombreDe = (id: string) => DISENOS.find((d) => d.id === id)?.nombre ?? "";
  const borrarDibujo = (id: string, nombre: string) => {
    if (!nube) try { localStorage.removeItem(`doble-eme:mesa:${id}`); } catch {}
    guardar({ ...doc, dibujos: doc.dibujos.filter((x) => x.id !== id) }, `Borrado «${nombre}».`, (d) => borrarMesa(id, d));
  };
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-10 md:pt-16">
      <Link href="/admin" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">Volver al panel</Link>
      <Image src="/marca/mark-blanco.svg" alt="Doble Eme" width={118} height={80} unoptimized className="mt-6" />
      <h1 className="gotica mt-4 text-6xl md:text-7xl">Taller Doble Eme</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-tiza/85">Tu mesa de trabajo, Eme: saca un molde base a la medida o copia una prenda que ya tienes, dibuja encima y llévatelo a tamaño real.</p>
      <AlCurso />

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {PUERTAS.map(([href, titulo, texto]) => (
          <Link key={href} href={href} className="block bg-rojo p-6 text-black transition-colors hover:bg-[#ff3a42]">
            <h2 className="gotica text-4xl">{titulo}</h2>
            <p className="mt-3 text-[15px] font-medium leading-snug">{texto}</p>
          </Link>
        ))}
      </div>

      {(doc.disenos.length > 0 || doc.dibujos.length > 0) && (
        <section className="mt-14">
          <h2 className="text-2xl font-semibold">Lo que has guardado</h2>
          <ul className="mt-4 grid gap-x-10 md:grid-cols-2">
            {doc.dibujos.map((d) => (
              <li key={`d${d.id}`} className="flex flex-wrap items-center justify-between gap-x-6 border-t border-tiza/20 py-3">
                <div><p className="font-semibold">{d.nombre}</p><p className="text-[14px] text-humo">Dibujo, {fecha(d.fecha)}</p></div>
                <div className="flex gap-6 text-[15px] font-medium">
                  <Link className="enlace inline-flex min-h-11 items-center" href={`/admin/taller/mesa?d=${d.id}`}>Abrir</Link>
                  <button type="button" className="enlace inline-flex min-h-11 cursor-pointer items-center" disabled={ocupado} onClick={() => borrarDibujo(d.id, d.nombre)}>Borrar</button>
                </div>
              </li>
            ))}
            {doc.disenos.map((g) => (
              <li key={`g${g.id}`} className="flex flex-wrap items-center justify-between gap-x-6 border-t border-tiza/20 py-3">
                <div><p className="font-semibold">{g.nombre}</p><p className="text-[14px] text-humo">{nombreDe(g.diseno)}, {fecha(g.fecha)}</p></div>
                <div className="flex gap-6 text-[15px] font-medium">
                  <Link className="enlace inline-flex min-h-11 items-center" href={`/admin/taller/molde/${g.diseno}?g=${g.id}`}>Abrir</Link>
                  <button type="button" className="enlace inline-flex min-h-11 cursor-pointer items-center" disabled={ocupado} onClick={() => guardar({ ...doc, disenos: doc.disenos.filter((x) => x.id !== g.id) }, `Borrado «${g.nombre}».`)}>Borrar</button>
                </div>
              </li>
            ))}
          </ul>
          <p role="status" className={`mt-3 min-h-6 text-[15px] ${aviso?.error ? "text-rojo" : "text-humo"}`}>{aviso?.texto}</p>
        </section>
      )}

      {GRUPOS.map((g) => (
        <section key={g} className="mt-14">
          <h2 className="text-2xl font-semibold">{g === "Bases" ? "Moldes base" : g}</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            {DISENOS.filter((d) => d.grupo === g).map((d) => (
              <Link key={d.id} href={`/admin/taller/molde/${d.id}`} className="group block border border-tiza/20 p-4 transition-colors hover:border-tiza">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/taller/${d.id}.svg`} alt="" className="aspect-[4/3] w-full object-contain opacity-80 group-hover:opacity-100" />
                <h3 className="mt-3 text-lg font-semibold leading-tight">{d.nombre}</h3>
                <p className="mt-1 text-[14px] leading-snug text-humo">{d.nota}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
      <p className="mt-14 text-[14px] text-humo">Los moldes base vienen de FreeSewing, un proyecto de código abierto con licencia MIT.</p>
    </main>
  );
}
