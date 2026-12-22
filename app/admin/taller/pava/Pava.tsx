"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState, useTransition } from "react";
import { BASE, construir, type P2, type Params, type Pava } from "@/lib/pava/motor";
import { LIMITES, medidasValidas, versionesValidas, type Version } from "@/lib/pava/medidas";
import { HOJA, acomodar, piezas, type Estilo, type Trazo } from "@/lib/pava/moldes";
import { useRouter } from "next/navigation";
import { comoSvg } from "@/lib/pava/moldes";
import { llevarALaMesa } from "@/lib/taller/trazar";
import { guardarMoldes } from "../acciones";
import { Vista3D } from "./Vista3D";

const GRUPOS: { titulo: string; campos: [keyof Params, string, string][] }[] = [
  { titulo: "Cabeza", campos: [["cabeza", "Contorno de cabeza", "cm"]] },
  { titulo: "Copa", campos: [["copaMin", "Alto del lado corto", "cm"], ["copaMax", "Alto del lado largo", "cm"], ["conicidad", "Cierre hacia arriba", "°"]] },
  { titulo: "Ala", campos: [["alaMin", "Ancho donde nace", "cm"], ["alaMax", "Ancho en el filo", "cm"], ["curva", "Qué tan tarde crece", ""], ["caida", "Caída", "°"]] },
  { titulo: "Corte", campos: [["corte", "Posición, del lado hacia el frente", "°"], ["traslape", "Ala montada sobre sí misma", "cm"], ["avance", "Avance de la punta", "cm"], ["sesgoCopa", "Diagonal en la copa", "cm"]] },
  { titulo: "Pespunte", campos: [["paso", "Separación entre líneas", "cm"]] },
];

const num = (x: number, d = 1) => x.toFixed(d).replace(".", ",");
const fecha = (iso: string) => (iso ? new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }) : "");
const LOCAL = "doble-eme:moldes";

const TRAZO: Record<Estilo, { stroke: string; w: number; dash?: string; fill?: string }> = {
  corte: { stroke: "#111", w: 0.07 },
  costura: { stroke: "#111", w: 0.03, dash: ".25 .15" },
  recorte: { stroke: "#c4161c", w: 0.05, dash: ".3 .15" },
  pespunte: { stroke: "#b4b4b8", w: 0.02 },
  doblez: { stroke: "#111", w: 0.04, dash: ".08 .14" },
  fina: { stroke: "#111", w: 0.03 },
  gruesa: { stroke: "#111", w: 0.06 },
  guia: { stroke: "#888", w: 0.02 },
  relleno: { stroke: "none", w: 0, fill: "#111" },
};

function Pliego({ pava, nombre }: { pava: Pava; nombre: string }) {
  const pl = useMemo(() => acomodar(piezas(pava, nombre)), [pava, nombre]);
  const [TW, TH] = HOJA.util, y = (p: P2) => `${p[0].toFixed(2)} ${(pl.alto - p[1]).toFixed(2)}`;
  const pinta = (t: Trazo, i: number) => {
    if (t.k === "linea") {
      const s = TRAZO[t.e];
      return <path key={i} d={`M${t.pts.map(y).join("L")}${t.cerrar ? "Z" : ""}`} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.w} strokeDasharray={s.dash} strokeLinejoin="round" />;
    }
    const x = t.p[0], yy = pl.alto - t.p[1];
    return (
      <text key={i} x={x} y={yy} transform={t.ang ? `rotate(${-t.ang} ${x} ${yy})` : undefined} textAnchor="middle" fontSize={t.tam * 0.0353} fontWeight={t.negrita ? 700 : 500} fill={t.color === "rojo" ? "#c4161c" : t.color === "gris" ? "#5f5f64" : "#111"} stroke={t.fondo ? "#fff" : undefined} strokeWidth={t.fondo ? 0.16 : undefined} paintOrder="stroke">
        {t.t}
      </text>
    );
  };
  return (
    <figure>
      <svg viewBox={`0 0 ${pl.ancho} ${pl.alto}`} className="block w-full bg-white font-texto" role="img" aria-label="Moldes acomodados en hojas carta">
        {pl.trazos.map(pinta)}
        {pl.hojas.map((h) => (
          <g key={h.n}>
            <rect x={h.col * TW} y={pl.alto - (h.fila + 1) * TH} width={TW} height={TH} fill="none" stroke="#ee1c25" strokeWidth={0.05} strokeOpacity={0.55} />
            <text x={h.col * TW + 0.4} y={pl.alto - (h.fila + 1) * TH + 1.5} fontSize={1.3} fontWeight={800} fill="#ee1c25" fillOpacity={0.75}>
              {h.n}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-3 text-[15px] text-humo">
        Sale en {pl.hojas.length} hojas carta, numeradas como se ven aquí. Línea continua: corte. Guiones: costura. Rojo: recorte del ala después de pespuntar.
      </figcaption>
    </figure>
  );
}

export function Pava({ guardadas, nube }: { guardadas: Version[]; nube: boolean }) {
  const [{ p, pava }, setDiseno] = useState(() => ({ p: BASE, pava: construir(BASE) }));
  const [versiones, setVersiones] = useState(guardadas);
  const [nombre, setNombre] = useState("Desfase");
  const [nota, setNota] = useState("");
  const [aviso, setAviso] = useState<{ error: boolean; texto: string } | null>(null);
  const [ocupado, iniciar] = useTransition();
  const [bajando, setBajando] = useState("");
  const lenta = useDeferredValue(pava);
  const ruta = useRouter();

  // Sin almacenamiento en Vercel, las versiones quedan en este navegador
  useEffect(() => {
    if (nube) return;
    try {
      const v = versionesValidas(JSON.parse(localStorage.getItem(LOCAL) ?? "[]"));
      if (v.length) setVersiones(v);
    } catch {}
  }, [nube]);

  const poner = (nuevas: Params) => {
    const limpias = medidasValidas(nuevas);
    try {
      setDiseno({ p: limpias, pava: construir(limpias) });
      setAviso(null);
    } catch {
      setAviso({ error: true, texto: "Esa combinación de medidas no arma. Prueba con un valor menos extremo." });
    }
  };
  const cambiar = (k: keyof Params, v: number) => {
    const n = { ...p, [k]: v };
    if (k === "copaMin") n.copaMax = Math.max(n.copaMax, v);
    if (k === "copaMax") n.copaMin = Math.min(n.copaMin, v);
    if (k === "alaMin") n.alaMax = Math.max(n.alaMax, v + 1);
    if (k === "alaMax") n.alaMin = Math.min(n.alaMin, v - 1);
    poner(n);
  };

  const persistir = (lista: Version[], hecho: string) =>
    iniciar(async () => {
      if (!nube) {
        try {
          localStorage.setItem(LOCAL, JSON.stringify(lista));
          setVersiones(lista);
          setAviso({ error: false, texto: `${hecho} Queda solo en este navegador.` });
        } catch {
          setAviso({ error: true, texto: "Este navegador no dejó guardar." });
        }
        return;
      }
      const r = await guardarMoldes(lista);
      if (r.ok) {
        setVersiones(lista);
        setAviso({ error: false, texto: hecho });
      } else setAviso({ error: true, texto: r.error ?? "No se pudo guardar. Intenta de nuevo." });
    });

  const guardar = () => {
    const limpio = nombre.trim().slice(0, 40);
    if (!limpio) return setAviso({ error: true, texto: "Ponle un nombre a la versión." });
    const nueva: Version = { id: String(Date.now()), nombre: limpio, nota: nota.trim().slice(0, 200), fecha: new Date().toISOString(), p };
    persistir([nueva, ...versiones].slice(0, 40), `Guardada «${limpio}».`);
    setNota("");
  };

  const bajar = async (formato: "carta" | "plotter") => {
    setBajando(formato);
    try {
      const { descargar } = await import("@/lib/pava/pdf");
      await descargar(pava, nombre.trim() || "Desfase", formato);
    } catch {
      setAviso({ error: true, texto: "No se pudo armar el PDF. Intenta de nuevo." });
    }
    setBajando("");
  };

  const m = pava.medidas;
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-10 md:pt-16">
      <Link href="/admin/taller" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">
        Volver al taller
      </Link>
      <h1 className="gotica mt-4 text-6xl md:text-7xl">Pava Desfase</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-tiza/85">
        Pava de ala en espiral. Mueve las medidas, mira cómo cambia y descarga el molde a tamaño real. Las costuras siempre casan.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
        <div className="contents lg:sticky lg:top-6 lg:order-2 lg:block lg:self-start">
          <div className="sticky top-0 z-10 order-1 -mx-5 lg:static lg:mx-0">
            <Vista3D pava={pava} />
          </div>
          <div className="order-3">
          <p className="mt-2 text-[15px] text-humo">Arrastra para girarla. El filo rojo es la lona de abajo.</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-tiza/20 py-5 sm:grid-cols-4">
            {[
              ["Costura ala y copa", `${num(m.contorno)} cm`],
              ["Ancho del ala", `${num(p.alaMin)} a ${num(p.alaMax)} cm`],
              ["Alto de copa", `${num(p.copaMin)} a ${num(p.copaMax)} cm`],
              ["Pespunte", `${num(m.pespunte / 100)} m`],
            ].map(([a, b]) => (
              <div key={a}>
                <dt className="text-[14px] text-humo">{a}</dt>
                <dd className="mt-1 text-xl font-semibold">{b}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="boton-claro cursor-pointer disabled:opacity-60" disabled={Boolean(bajando)} onClick={() => bajar("carta")}>
              {bajando === "carta" ? "Armando el PDF…" : "Descargar en hojas carta"}
            </button>
            <button type="button" className="inline-flex min-h-[3.25rem] cursor-pointer items-center border border-tiza/40 px-7 text-[15px] font-semibold hover:border-tiza disabled:opacity-60" disabled={Boolean(bajando)} onClick={() => bajar("plotter")}>
              {bajando === "plotter" ? "Armando el PDF…" : "Descargar para plotter"}
            </button>
            <button type="button" className="inline-flex min-h-[3.25rem] cursor-pointer items-center border border-tiza/40 px-7 text-[15px] font-semibold hover:border-tiza" onClick={() => { if (llevarALaMesa(comoSvg(pava, nombre.trim() || "Desfase"))) ruta.push("/admin/taller/mesa?base=1"); }}>
              Dibujar encima
            </button>
          </div>
          </div>
        </div>

        <div className="order-2 lg:order-1">
          {GRUPOS.map((g) => (
            <fieldset key={g.titulo} className="mb-8">
              <legend className="mb-3 text-xl font-semibold">{g.titulo}</legend>
              {g.campos.map(([k, rotulo, unidad]) => {
                const [min, max, paso] = LIMITES[k];
                return (
                  <label key={k} htmlFor={`m-${k}`} className="mb-4 block">
                    <span className="flex items-baseline justify-between gap-3 text-[15px]">
                      <span>{rotulo}</span>
                      <output className="font-semibold">
                        {num(p[k], paso < 1 ? (paso < 0.1 ? 2 : 1) : 0)}
                        {unidad && ` ${unidad}`}
                      </output>
                    </span>
                    <input id={`m-${k}`} type="range" min={min} max={max} step={paso} value={p[k]} onChange={(e) => cambiar(k, Number(e.target.value))} className="mt-1 h-11 w-full cursor-pointer accent-rojo" />
                  </label>
                );
              })}
            </fieldset>
          ))}
          <button type="button" className="enlace inline-flex min-h-11 cursor-pointer items-center text-[15px] font-medium" onClick={() => poner(BASE)}>
            Volver a la Desfase original
          </button>

          <section className="mt-10 border-t border-tiza/20 pt-8">
            <h2 className="text-xl font-semibold">Guardar esta versión</h2>
            <label htmlFor="v-nombre" className="mt-4 block text-[15px]">
              Nombre
              <input id="v-nombre" className="campo mt-1" value={nombre} maxLength={40} onChange={(e) => setNombre(e.target.value)} />
            </label>
            <label htmlFor="v-nota" className="mt-4 block text-[15px]">
              Nota
              <textarea id="v-nota" className="campo mt-1" rows={2} maxLength={200} value={nota} placeholder="Qué cambió y por qué" onChange={(e) => setNota(e.target.value)} />
            </label>
            <button type="button" className="boton-claro mt-4 w-full cursor-pointer disabled:opacity-60" disabled={ocupado} onClick={guardar}>
              {ocupado ? "Guardando…" : "Guardar versión"}
            </button>
            <p role="status" className={`mt-3 min-h-6 text-[15px] ${aviso?.error ? "text-rojo" : "text-humo"}`}>
              {aviso?.texto}
            </p>

            {versiones.length > 0 && (
              <ul className="mt-6">
                {versiones.map((v) => (
                  <li key={v.id} className="border-t border-tiza/20 py-4">
                    <p className="font-semibold">{v.nombre}</p>
                    <p className="text-[14px] text-humo">
                      Talla {num(v.p.cabeza, v.p.cabeza % 1 ? 1 : 0)}, {fecha(v.fecha)}
                    </p>
                    {v.nota && <p className="mt-1 text-[15px] text-tiza/85">{v.nota}</p>}
                    <div className="mt-1 flex gap-6 text-[15px] font-medium">
                      <button type="button" className="enlace inline-flex min-h-11 cursor-pointer items-center" onClick={() => { poner(v.p); setNombre(v.nombre); }}>
                        Abrir
                      </button>
                      <button type="button" className="enlace inline-flex min-h-11 cursor-pointer items-center" disabled={ocupado} onClick={() => persistir(versiones.filter((x) => x.id !== v.id), `Borrada «${v.nombre}».`)}>
                        Borrar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="mt-14 border-t border-tiza/20 pt-10">
        <h2 className="mb-5 text-xl font-semibold">El molde</h2>
        <Pliego pava={lenta} nombre={nombre.trim() || "Desfase"} />
      </section>
    </main>
  );
}
