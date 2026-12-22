"use client";

import Link from "next/link";
import { useState } from "react";
import { MEDIDAS, TALLAS, talla, type Doc, type Perfil } from "@/lib/taller/datos";
import { useDoc } from "../useDoc";

const GRUPOS: [string, string[]][] = [
  ["Contornos", ["chest", "highBust", "underbust", "waist", "hips", "seat", "neck", "biceps", "wrist", "knee", "heel", "head"]],
  ["Largos del torso y la manga", ["hpsToWaistBack", "hpsToWaistFront", "hpsToBust", "waistToArmpit", "shoulderToShoulder", "shoulderToWrist", "bustSpan", "bustFront", "highBustFront", "waistBack", "seatBack"]],
  ["Largos de la cintura hacia abajo", ["waistToHips", "waistToSeat", "waistToUpperLeg", "waistToKnee", "waistToFloor", "inseam", "crotchDepth", "crossSeam", "crossSeamFront"]],
  ["Postura", ["shoulderSlope"]],
];
const GRADOS = new Set(["shoulderSlope"]);
const ver = (k: string, mm: number) => (GRADOS.has(k) ? mm : mm / 10).toFixed(1).replace(/\.0$/, "").replace(".", ",");

export function Medidas({ doc: inicial, nube }: { doc: Doc; nube: boolean }) {
  const { doc, guardar, aviso, ocupado } = useDoc(inicial, nube);
  const [abierto, setAbierto] = useState<Perfil | null>(null);
  const [texto, setTexto] = useState<Record<string, string>>({});
  const [nuevo, setNuevo] = useState({ nombre: "", base: "f36" });

  const abrir = (p: Perfil) => { setAbierto(p); setTexto(Object.fromEntries(Object.entries(p.m).map(([k, v]) => [k, ver(k, v)]))); };
  const crear = () => {
    const nombre = nuevo.nombre.trim().slice(0, 40);
    if (!nombre) return;
    abrir({ id: String(Date.now()), nombre, base: nuevo.base, m: {} });
    setNuevo({ nombre: "", base: "f36" });
  };
  const guardarPerfil = () => {
    if (!abierto) return;
    const m: Record<string, number> = {};
    for (const [k, t] of Object.entries(texto)) {
      const n = Number(t.replace(",", "."));
      if (t.trim() && Number.isFinite(n) && n > 0) m[k] = GRADOS.has(k) ? n : Math.round(n * 10);
    }
    const p = { ...abierto, nombre: abierto.nombre.trim() || "Sin nombre", m };
    guardar({ ...doc, perfiles: [p, ...doc.perfiles.filter((x) => x.id !== p.id)] }, `Guardadas las medidas de ${p.nombre}.`);
    setAbierto(p);
  };
  const base = abierto ? talla(abierto.base).m : {};

  return (
    <main className="mx-auto max-w-3xl px-5 pb-40 pt-10 md:pt-16">
      <Link href="/admin/taller" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">Volver al taller</Link>
      <h1 className="gotica mt-4 text-6xl md:text-7xl">Medidas</h1>
      <p className="mt-4 text-lg leading-relaxed text-tiza/85">Cada persona parte de una talla estándar. Escribe solo lo que mediste: lo que dejes en blanco usa la medida de esa talla.</p>

      {!abierto && (
        <>
          <section className="mt-10 border-t border-tiza/20 pt-8">
            <h2 className="text-xl font-semibold">Nueva persona</h2>
            <label htmlFor="n-nombre" className="mt-4 block text-[15px]">Nombre<input id="n-nombre" className="campo mt-1" value={nuevo.nombre} maxLength={40} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} /></label>
            <label htmlFor="n-base" className="mt-4 block text-[15px]">Talla de la que parte
              <select id="n-base" className="campo mt-1" value={nuevo.base} onChange={(e) => setNuevo({ ...nuevo, base: e.target.value })}>{TALLAS.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select>
            </label>
            <button type="button" className="boton-claro mt-4 w-full cursor-pointer disabled:opacity-60" disabled={!nuevo.nombre.trim()} onClick={crear}>Tomar medidas</button>
          </section>
          {doc.perfiles.length > 0 && (
            <ul className="mt-10">
              {doc.perfiles.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-6 border-t border-tiza/20 py-3">
                  <div><p className="font-semibold">{p.nombre}</p><p className="text-[14px] text-humo">{talla(p.base).nombre.split(",")[0]}, {Object.keys(p.m).length} medidas propias</p></div>
                  <div className="flex gap-6 text-[15px] font-medium">
                    <button type="button" className="enlace inline-flex min-h-11 cursor-pointer items-center" onClick={() => abrir(p)}>Abrir</button>
                    <button type="button" className="enlace inline-flex min-h-11 cursor-pointer items-center" disabled={ocupado} onClick={() => guardar({ ...doc, perfiles: doc.perfiles.filter((x) => x.id !== p.id) }, `Borradas las medidas de ${p.nombre}.`)}>Borrar</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p role="status" className={`mt-4 min-h-6 text-[15px] ${aviso?.error ? "text-rojo" : "text-humo"}`}>{aviso?.texto}</p>
        </>
      )}

      {abierto && (
        <section className="mt-10 border-t border-tiza/20 pt-8">
          <button type="button" className="enlace inline-flex min-h-11 cursor-pointer items-center text-[15px] font-medium" onClick={() => setAbierto(null)}>Ver todas las personas</button>
          <label htmlFor="p-nombre" className="mt-4 block text-[15px]">Nombre<input id="p-nombre" className="campo mt-1" value={abierto.nombre} maxLength={40} onChange={(e) => setAbierto({ ...abierto, nombre: e.target.value })} /></label>
          <label htmlFor="p-base" className="mt-4 block text-[15px]">Talla de la que parte
            <select id="p-base" className="campo mt-1" value={abierto.base} onChange={(e) => setAbierto({ ...abierto, base: e.target.value })}>{TALLAS.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select>
          </label>
          {GRUPOS.map(([titulo, claves]) => (
            <fieldset key={titulo} className="mt-8">
              <legend className="mb-2 text-xl font-semibold">{titulo}</legend>
              <div className="grid gap-x-6 sm:grid-cols-2">
                {claves.map((k) => (
                  <label key={k} htmlFor={`m-${k}`} className="flex items-end justify-between gap-3 border-b border-tiza/15 py-2 text-[15px]">
                    <span className="pb-2">{MEDIDAS[k]}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <input id={`m-${k}`} inputMode="decimal" className="campo w-24 text-right" placeholder={base[k] ? ver(k, base[k]) : ""} value={texto[k] ?? ""} onChange={(e) => setTexto({ ...texto, [k]: e.target.value.replace(/[^\d.,]/g, "").slice(0, 6) })} />
                      <span className="w-6 text-humo">{GRADOS.has(k) ? "°" : "cm"}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-tiza/20 bg-noche/95 px-5 py-3">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-4">
              <button type="button" className="boton-claro cursor-pointer disabled:opacity-60" disabled={ocupado} onClick={guardarPerfil}>{ocupado ? "Guardando…" : "Guardar medidas"}</button>
              <p role="status" className={`text-[15px] ${aviso?.error ? "text-rojo" : "text-humo"}`}>{aviso?.texto}</p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
