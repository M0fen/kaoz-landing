"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TALLAS, medidasDe, type Diseno, type Doc, type Guardado, type Molde, type Opcion } from "@/lib/taller/datos";
import { hojasDe } from "@/lib/taller/pdf";
import { llevarALaMesa, opcionesBase, trazar } from "@/lib/taller/trazar";
import { useDoc } from "../../useDoc";

const SEGUNDO = "inline-flex min-h-[3.25rem] cursor-pointer items-center justify-center border border-tiza/40 px-6 text-[15px] font-semibold hover:border-tiza disabled:opacity-60";
const num = (x: number, d = 0) => x.toFixed(d).replace(".", ",");

function Control({ o, valor, cambiar }: { o: Opcion; valor: number | boolean | string; cambiar: (v: number | boolean | string) => void }) {
  const id = `o-${o.k}`;
  if (o.t === "si")
    return (
      <label htmlFor={id} className="mb-2 flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
        <input id={id} type="checkbox" className="h-5 w-5 accent-rojo" checked={valor === true} onChange={(e) => cambiar(e.target.checked)} />
        {o.es}
      </label>
    );
  if (o.t === "lista")
    return (
      <label htmlFor={id} className="mb-4 block text-[15px]">
        {o.es}
        <select id={id} className="campo mt-1" value={String(valor)} onChange={(e) => cambiar(e.target.value)}>
          {o.v?.map(([v, es]) => <option key={v} value={v}>{es}</option>)}
        </select>
      </label>
    );
  const min = o.min ?? 0, max = o.max ?? 100, paso = o.t === "pct" && max - min <= 20 ? 0.5 : 1;
  return (
    <label htmlFor={id} className="mb-4 block">
      <span className="flex items-baseline justify-between gap-3 text-[15px]">
        <span>{o.es}</span>
        <output className="font-semibold">{num(Number(valor), paso < 1 ? 1 : 0)}{o.t === "pct" ? " %" : o.t === "deg" ? "°" : ""}</output>
      </span>
      <input id={id} type="range" min={min} max={max} step={paso} value={Number(valor)} onChange={(e) => cambiar(Number(e.target.value))} className="mt-1 h-11 w-full cursor-pointer accent-rojo" />
    </label>
  );
}

export function MoldeBase({ diseno: d, doc: docInicial, nube, abrir }: { diseno: Diseno; doc: Doc; nube: boolean; abrir: string }) {
  const { doc, guardar, aviso, setAviso, ocupado } = useDoc(docInicial, nube);
  const ruta = useRouter();
  const previo = docInicial.disenos.find((g) => g.id === abrir && g.diseno === d.id);
  const [quien, setQuien] = useState(previo?.perfil || docInicial.perfiles[0]?.id || "f36");
  const [opciones, setOpciones] = useState<Guardado["o"]>({ ...opcionesBase(d), ...previo?.o });
  const [sa, setSa] = useState(previo?.sa ?? 1);
  const [cotas, setCotas] = useState(false);
  const [nombre, setNombre] = useState(previo?.nombre ?? d.nombre);
  const [molde, setMolde] = useState<Molde | null>(null);
  const [falla, setFalla] = useState("");
  const [bajando, setBajando] = useState("");
  const persona = useMemo(() => medidasDe(doc, quien), [doc, quien]);

  useEffect(() => {
    let vivo = true;
    const espera = setTimeout(() => {
      trazar(d, { medidas: persona.m, opciones, sa, cotas, para: persona.nombre })
        .then((m) => { if (vivo) { setMolde(m); setFalla(""); } })
        .catch(() => vivo && setFalla("Con esas medidas y opciones el molde no arma. Devuelve el último cambio o revisa las medidas."));
    }, 180);
    return () => { vivo = false; clearTimeout(espera); };
  }, [d, persona, opciones, sa, cotas]);

  const url = useMemo(() => (molde ? URL.createObjectURL(new Blob([molde.svg], { type: "image/svg+xml" })) : ""), [molde]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const bajar = async (formato: "carta" | "plotter") => {
    if (!molde) return;
    setBajando(formato);
    try {
      const { descargarMolde } = await import("@/lib/taller/pdf");
      await descargarMolde({ ...molde, nombre: `${nombre.trim() || d.nombre}, ${persona.nombre}` }, formato);
    } catch {
      setAviso({ error: true, texto: "No se pudo armar el PDF. Intenta de nuevo." });
    }
    setBajando("");
  };
  const guardarDiseno = () => {
    const limpio = nombre.trim().slice(0, 40) || d.nombre;
    const g: Guardado = { id: previo?.id ?? String(Date.now()), nombre: limpio, diseno: d.id, perfil: quien, o: opciones, sa, fecha: new Date().toISOString() };
    guardar({ ...doc, disenos: [g, ...doc.disenos.filter((x) => x.id !== g.id)] }, `Guardado «${limpio}».`);
  };

  const grupos = [...new Set(d.opciones.map((o) => o.g))], hojas = molde ? hojasDe(molde) : [0, 0];
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-10 md:pt-16">
      <Link href="/admin/taller" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">Volver al taller</Link>
      <h1 className="gotica mt-4 text-6xl md:text-7xl">{d.nombre}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-tiza/85">{d.nota}</p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
        <div className="contents lg:sticky lg:top-6 lg:order-2 lg:block lg:self-start">
          <div className="sticky top-0 z-10 order-1 -mx-5 bg-white lg:static lg:mx-0">
            {url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={`Molde de ${d.nombre} para ${persona.nombre}`} className="mx-auto block max-h-[42svh] w-full object-contain lg:max-h-[62svh]" />
            ) : (
              <p className="flex aspect-[16/10] items-center justify-center text-[15px] text-black/60">Trazando el molde…</p>
            )}
          </div>
          <div className="order-3">
            <p role="status" className={`mt-3 min-h-6 text-[15px] ${falla ? "text-rojo" : "text-humo"}`}>
              {falla || (molde ? `A tamaño real mide ${num(molde.ancho / 10)} × ${num(molde.alto / 10)} cm y cabe en ${hojas[0] * hojas[1]} hojas carta o menos.` : "")}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className="boton-claro cursor-pointer disabled:opacity-60" disabled={!molde || Boolean(bajando)} onClick={() => bajar("carta")}>{bajando === "carta" ? "Armando el PDF…" : "Descargar en hojas carta"}</button>
              <button type="button" className={SEGUNDO} disabled={!molde || Boolean(bajando)} onClick={() => bajar("plotter")}>{bajando === "plotter" ? "Armando el PDF…" : "Para plotter"}</button>
              <button type="button" className={SEGUNDO} disabled={!molde} onClick={() => { if (molde && llevarALaMesa(molde)) ruta.push("/admin/taller/mesa?base=1"); }}>Dibujar encima</button>
            </div>
            <div className="mt-8 flex flex-wrap items-end gap-3 border-t border-tiza/20 pt-6">
              <label htmlFor="g-nombre" className="block min-w-0 flex-1 basis-56 text-[15px]">
                Nombre para guardarlo
                <input id="g-nombre" className="campo mt-1" value={nombre} maxLength={40} onChange={(e) => setNombre(e.target.value)} />
              </label>
              <button type="button" className={SEGUNDO} disabled={ocupado} onClick={guardarDiseno}>{ocupado ? "Guardando…" : "Guardar"}</button>
            </div>
            <p role="status" className={`mt-3 min-h-6 text-[15px] ${aviso?.error ? "text-rojo" : "text-humo"}`}>{aviso?.texto}</p>
          </div>
        </div>

        <div className="order-2 lg:order-1">
          <label htmlFor="quien" className="block text-[15px]">
            Para quién
            <select id="quien" className="campo mt-1" value={quien} onChange={(e) => setQuien(e.target.value)}>
              {doc.perfiles.length > 0 && <optgroup label="Mis medidas guardadas">{doc.perfiles.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</optgroup>}
              <optgroup label="Tallas estándar">{TALLAS.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</optgroup>
            </select>
          </label>
          <Link href="/admin/taller/medidas" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">Tomar o corregir medidas</Link>

          <label htmlFor="sa" className="mt-5 block">
            <span className="flex items-baseline justify-between gap-3 text-[15px]"><span>Margen de costura</span><output className="font-semibold">{sa ? `${num(sa, 1)} cm` : "Sin margen"}</output></span>
            <input id="sa" type="range" min={0} max={2.5} step={0.5} value={sa} onChange={(e) => setSa(Number(e.target.value))} className="mt-1 h-11 w-full cursor-pointer accent-rojo" />
          </label>
          <label htmlFor="cotas" className="mb-6 flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <input id="cotas" type="checkbox" className="h-5 w-5 accent-rojo" checked={cotas} onChange={(e) => setCotas(e.target.checked)} />
            Mostrar las medidas sobre el molde
          </label>

          {grupos.map((g, i) => (
            <details key={g} open={i === 0} className="border-t border-tiza/20 py-2">
              <summary className="flex min-h-12 cursor-pointer items-center text-xl font-semibold">{g}</summary>
              <div className="pb-3 pt-2">
                {d.opciones.filter((o) => o.g === g).map((o) => <Control key={o.k} o={o} valor={opciones[o.k] ?? o.d} cambiar={(v) => setOpciones((x) => ({ ...x, [o.k]: v }))} />)}
              </div>
            </details>
          ))}
          <button type="button" className="enlace mt-4 inline-flex min-h-11 cursor-pointer items-center text-[15px] font-medium" onClick={() => setOpciones(opcionesBase(d))}>Volver a las opciones de base</button>
        </div>
      </div>
    </main>
  );
}
