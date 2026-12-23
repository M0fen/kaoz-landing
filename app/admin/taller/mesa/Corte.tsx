"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { mira } from "@/lib/taller/guia/mira";
import { acomodar, choques, detectar, enTela, marcador, pintar, type Fuente, type Giro, type Opciones, type PiezaCorte, type Plan, type Puesto } from "@/lib/taller/corte";

const BOTON = "inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center px-4 text-[15px] font-semibold disabled:opacity-50";
const CHICO = `${BOTON} border border-tiza/30 hover:bg-tiza/10`;
const m2 = (mm: number) => (mm / 1000).toFixed(2).replace(".", ",");
const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;
const GUARDA = "doble-eme:corte";

export type MemoriaCorte = { n: number; cant: Record<number, number>; doblez: Record<number, boolean>; acostada: Record<number, boolean> };

export default function Corte({ fuentes, nombre, cerrar, practica = false, memoria, recordar }: { fuentes: Fuente[]; nombre: string; cerrar: () => void; practica?: boolean; memoria: MemoriaCorte | null; recordar: (m: MemoriaCorte) => void }) {
  const [piezas, setPiezas] = useState<PiezaCorte[] | null>(null);
  const [error, setError] = useState("");
  const [cant, setCant] = useState<Record<number, number>>({});
  const [doblez, setDoblez] = useState<Record<number, boolean>>({});
  const [acostada, setAcostada] = useState<Record<number, boolean>>({});
  const [o, setO] = useState<Opciones>({ ancho: 1500, doblada: false, sep: 10, direccion: false, girar: false });
  const [anchoTxt, setAnchoTxt] = useState("150");
  const [precio, setPrecio] = useState("");
  const [bajando, setBajando] = useState("");
  const [vista, setVista] = useState([900, 500]);
  // Lo que ella movió a mano; se borra cuando cambia algo que obliga a acomodar otra vez
  const [mano, setMano] = useState<Puesto[] | null>(null);
  const [sel, setSel] = useState(-1);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const arrastre = useRef<{ i: number; u: number; v: number; du: number; dv: number; x: number; y: number; sx: number; sy: number } | null>(null);

  useEffect(() => {
    let vivo = true;
    try {
      const g = practica ? null : JSON.parse(localStorage.getItem(GUARDA) ?? "null");
      // Lo que ella usó la última vez
      if (g?.o?.ancho > 0) { setO((x) => ({ ...x, ...g.o, doblada: false })); setAnchoTxt(String(g.o.ancho / 10)); setPrecio(String(g.precio ?? "")); }
    } catch {}
    detectar(fuentes).then((p) => { if (!vivo) return;
      setPiezas(p);
      // Si son las mismas piezas de la vez pasada, vuelven sus cantidades y marcas
      if (memoria && memoria.n === p.length) { setCant(memoria.cant); setDoblez(memoria.doblez); setAcostada(memoria.acostada); if (Object.values(memoria.doblez).some(Boolean)) setO((x) => ({ ...x, doblada: true })); }
      else setCant(Object.fromEntries(p.map((x) => [x.id, 1])));
    }).catch(() => vivo && setError("No se pudieron leer las piezas del molde."));
    const ojo = new ResizeObserver(() => caja.current && setVista([caja.current.clientWidth, caja.current.clientHeight]));
    if (caja.current) ojo.observe(caja.current);
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    window.addEventListener("keydown", tecla);
    return () => { vivo = false; ojo.disconnect(); window.removeEventListener("keydown", tecla); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const auto = useMemo(() => (piezas ? acomodar(piezas.map((p) => ({ p, n: cant[p.id] ?? 0, doblez: Boolean(doblez[p.id]), acostada: Boolean(acostada[p.id]) })), o) : null), [piezas, cant, doblez, acostada, o]);
  const plan: Plan | null = useMemo(() => (auto && mano ? { ...auto, puestos: mano, largo: Math.max(0, ...mano.map((p) => p.v + p.h)) } : auto), [auto, mano]);
  const malos = useMemo(() => (plan && piezas && mano ? choques(plan.puestos, piezas, plan.util) : new Set<number>()), [plan, piezas, mano]);
  // El ancho de la tela llena el alto de la vista; si el largo no cabe, se recorre hacia la derecha
  const k = plan ? Math.min(2, Math.max((vista[1] - 64) / plan.util, 0.2)) : 1;
  useEffect(() => { if (lienzo.current && piezas && plan) pintar(lienzo.current, piezas, plan, o, k, sel, malos); }, [piezas, plan, o, k, sel, malos]);
  useEffect(() => {
    if (piezas) recordar({ n: piezas.length, cant, doblez, acostada });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [piezas, cant, doblez, acostada]);
  useEffect(() => { if (!practica) try { localStorage.setItem(GUARDA, JSON.stringify({ o, precio })); } catch {} }, [o, precio, practica]);

  const cambia = (f: () => void) => { f(); setMano(null); setSel(-1); };
  const total = piezas?.reduce((s, p) => s + (cant[p.id] ?? 0), 0) ?? 0;
  // Se compra un 5 % de más, redondeado hacia arriba a 10 cm
  const compra = plan && plan.largo > 0 ? Math.ceil((plan.largo * 1.05) / 100) * 100 : 0;
  const usado = plan && plan.largo > 0 ? Math.min(100, Math.round((plan.area / (plan.largo * plan.util)) * 100)) : 0;
  const valor = Number(precio.replace(/[^\d]/g, "")) || 0;
  // Para la guía: qué tela, qué piezas y dónde queda en pantalla la última pieza del plano
  const ultimo = useMemo((): [number, number] | null => { const q = plan?.puestos.at(-1); return plan && q ? [1 + (q.v + q.h / 2) * k, 1 + (plan.util - q.u - q.w / 2) * k] : null; }, [plan, k]);
  useEffect(() => {
    if (!piezas || !plan) return mira.poner({ corte: { ancho: 0, precio: 0, compra: 0, largo: 0, n: 0, cant: [], mano: false, agarre: null } });
    mira.poner({ corte: { ancho: o.ancho, precio: valor, compra, largo: plan.largo, n: piezas.length, cant: piezas.map((p) => cant[p.id] ?? 0), mano: Boolean(mano), agarre: ultimo } });
  }, [piezas, plan, o.ancho, valor, compra, cant, mano, ultimo]);
  useEffect(() => () => mira.poner({ corte: null }), []);
  const ponAncho = (t: string) => { setAnchoTxt(t); const v = Number(t.replace(",", ".")) * 10; if (v >= 300 && v <= 3200) cambia(() => setO((x) => ({ ...x, ancho: v }))); };
  const alDoblez = (id: number, si: boolean) => cambia(() => { setDoblez({ ...doblez, [id]: si }); if (si && !o.doblada) setO({ ...o, doblada: true }); });

  const punto = (e: React.PointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(); return enTela(plan!, k, e.clientX - r.left, e.clientY - r.top); };
  const abajo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!plan) return;
    const t = punto(e);
    setSel(t.cual);
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = plan.puestos[t.cual];
    arrastre.current = { i: t.cual, u: t.u, v: t.v, du: p?.u ?? 0, dv: p?.v ?? 0, x: e.clientX, y: e.clientY, sx: caja.current?.scrollLeft ?? 0, sy: caja.current?.scrollTop ?? 0 };
  };
  const mueve = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const a = arrastre.current;
    if (!a || !plan) return;
    // Sobre la tela vacía, el dedo recorre el plano
    if (a.i < 0) { if (caja.current) { caja.current.scrollLeft = a.sx - (e.clientX - a.x); caja.current.scrollTop = a.sy - (e.clientY - a.y); } return; }
    const t = punto(e), p = plan.puestos[a.i];
    // Se mueve de a medio centímetro y sin salirse de la tela
    const u = Math.min(plan.util - p.w, Math.max(0, Math.round((a.du + t.u - a.u) / 5) * 5)), v = Math.max(0, Math.round((a.dv + t.v - a.v) / 5) * 5);
    if (u !== p.u || v !== p.v) setMano(plan.puestos.map((q, i) => (i === a.i ? { ...q, u, v } : q)));
  };
  const girar = (espejo: boolean) => {
    if (!plan || sel < 0) return;
    setMano(plan.puestos.map((q, i) => {
      if (i !== sel) return q;
      if (espejo) return { ...q, espejo: !q.espejo };
      const cu = q.u + q.w / 2, cv = q.v + q.h / 2;
      return { ...q, giro: ((q.giro + 90) % 360) as Giro, w: q.h, h: q.w, u: Math.min(Math.max(0, plan.util - q.h), Math.max(0, Math.round((cu - q.h / 2) / 5) * 5)), v: Math.max(0, Math.round((cv - q.w / 2) / 5) * 5) };
    }));
  };

  const pdf = async () => {
    if (!piezas || !plan) return;
    setBajando("pdf");
    try {
      const { jsPDF } = await import("jspdf"), doc = new jsPDF({ unit: "mm", format: "letter", orientation: "landscape" }), c = document.createElement("canvas");
      pintar(c, piezas, plan, o, Math.min(2600 / Math.max(plan.largo, 200), 1300 / plan.util));
      doc.setFont("helvetica", "bold").setFontSize(18).text(`Plano de corte · ${nombre}`, 12, 16);
      doc.setFont("helvetica", "normal").setFontSize(11).text(`Doble Eme · ${new Date().toLocaleDateString("es-CO", { dateStyle: "long", timeZone: "America/Bogota" })}`, 12, 23);
      doc.setFontSize(12).text([
        `Tela de ${o.ancho / 10} cm de ancho${o.doblada ? ", doblada a la mitad" : ", abierta"}. Separación entre piezas: ${o.sep / 10} cm.`,
        `Largo que ocupan las piezas: ${m2(plan.largo)} m. Para comprar, con 5 % de más: ${m2(compra)} m.${valor ? ` Costo de la tela: ${pesos((compra / 1000) * valor)} COP.` : ""}`,
      ], 12, 31);
      const w = 255, h = Math.min(120, (c.height / c.width) * w), w2 = (c.width / c.height) * h;
      doc.addImage(c.toDataURL("image/jpeg", 0.92), "JPEG", 12, 44, Math.min(w, w2), h);
      doc.setFontSize(10).text(piezas.filter((p) => cant[p.id]).map((p) => `${p.id}: ${Math.round(p.ancho / 10)} × ${Math.round(p.alto / 10)} cm, ${cant[p.id]}${doblez[p.id] && o.doblada ? " al doblez" : ""}`).join("   ·   "), 12, 44 + h + 8, { maxWidth: 255 });
      doc.setFontSize(9).setTextColor(110).text(`El largo de la tela corre de izquierda a derecha${o.doblada ? "; la línea roja de arriba es el doblez" : ""}. El hilo de cada pieza corre a lo largo de la tela.`, 12, 205);
      doc.save(`Plano de corte ${nombre}.pdf`.replace(/[^\p{L}\p{N} ._,-]/gu, ""));
    } catch {
      setError("No se pudo armar el PDF.");
    }
    setBajando("");
  };
  const real = async () => {
    if (!piezas || !plan) return;
    setBajando("real"); setError("");
    try { await marcador(piezas, plan, o, nombre); } catch { setError("No se pudo armar el plano a tamaño real."); }
    setBajando("");
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Plano de corte" className="fixed inset-x-0 bottom-0 top-[var(--guia,0px)] z-40 flex flex-col bg-noche text-tiza">
      <header className="flex flex-wrap items-center gap-2 border-b border-tiza/20 px-4 py-2">
        <h2 className="gotica mr-auto text-4xl">Plano de corte</h2>
        <button type="button" className={`${BOTON} bg-rojo text-black`} disabled={Boolean(bajando) || !compra} onClick={pdf}>{bajando === "pdf" ? "Armando…" : "PDF del plano"}</button>
        <button type="button" className={CHICO} disabled={Boolean(bajando) || !compra} onClick={real}>{bajando === "real" ? "Armando…" : "Tamaño real (plotter)"}</button>
        <button type="button" data-guia="c-cerrar" className={CHICO} onClick={cerrar}>Volver a la mesa</button>
      </header>
      <div className="corre-y flex min-h-0 flex-1 flex-col max-lg:overflow-y-auto lg:flex-row">
        <div className="corre-y shrink-0 space-y-4 border-b border-tiza/20 p-4 lg:w-80 lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div>
            <label htmlFor="c-ancho" className="block text-[15px] font-semibold">Ancho de la tela (cm)</label>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <input id="c-ancho" data-guia="c-ancho" className="campo w-24" inputMode="decimal" value={anchoTxt} onChange={(e) => ponAncho(e.target.value)} />
              {[90, 110, 140, 150, 160].map((v) => <button key={v} type="button" data-guia={`c-${v}`} aria-pressed={o.ancho === v * 10} className={`min-h-11 cursor-pointer px-2 text-[15px] font-semibold ${o.ancho === v * 10 ? "bg-tiza text-black" : "border border-tiza/30"}`} onClick={() => ponAncho(String(v))}>{v}</button>)}
            </div>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-rojo" checked={o.doblada} onChange={(e) => cambia(() => setO({ ...o, doblada: e.target.checked }))} />Tela doblada a la mitad: las piezas salen de a dos</label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-rojo" checked={o.direccion} onChange={(e) => cambia(() => setO({ ...o, direccion: e.target.checked }))} />La tela tiene dirección (pelo o estampado de un sentido)</label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-rojo" checked={o.girar} onChange={(e) => cambia(() => setO({ ...o, girar: e.target.checked }))} />Dejar acostar piezas (cambia el hilo)</label>
          <label className="flex items-center gap-3 text-[15px] font-semibold">Separación
            <select className="campo min-h-11 flex-1" value={o.sep} onChange={(e) => cambia(() => setO({ ...o, sep: Number(e.target.value) }))}><option value={0}>Sin separación</option><option value={10}>1 cm</option><option value={20}>2 cm</option></select>
          </label>
          <div>
            <label htmlFor="c-precio" className="block text-[15px] font-semibold">Precio del metro (COP)</label>
            <input id="c-precio" data-guia="c-precio" enterKeyHint="done" className="campo mt-1 w-40" inputMode="numeric" placeholder="Opcional" value={precio} onChange={(e) => setPrecio(e.target.value)} />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold">Piezas: cuántas necesitas de cada una</h3>
            {!piezas && !error && <p className="mt-2 text-[15px] text-humo">Leyendo el molde…</p>}
            {piezas?.length === 0 && <p className="mt-2 text-[15px] text-humo">No encontré piezas. Carga un molde base o dibuja los contornos en la mesa.</p>}
            <ul className="mt-2 space-y-3">
              {piezas?.map((p) => (
                <li key={p.id}>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rojo text-[14px] font-bold text-black">{p.id}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.mini} alt="" className="h-14 w-14 shrink-0 bg-white object-contain" />
                    <span className="min-w-0 flex-1 text-[14px] text-humo">{Math.round(p.ancho / 10)} × {Math.round(p.alto / 10)} cm</span>
                    <button type="button" data-guia={`c-menos-${p.id}`} aria-label={`Una menos de la pieza ${p.id}`} className="h-11 w-11 cursor-pointer border border-tiza/30 text-xl font-semibold" onClick={() => cambia(() => setCant({ ...cant, [p.id]: Math.max(0, (cant[p.id] ?? 0) - 1) }))}>−</button>
                    <span className="w-5 text-center text-[17px] font-semibold" aria-live="polite">{cant[p.id] ?? 0}</span>
                    <button type="button" data-guia={`c-mas-${p.id}`} aria-label={`Una más de la pieza ${p.id}`} className="h-11 w-11 cursor-pointer border border-tiza/30 text-xl font-semibold" onClick={() => cambia(() => setCant({ ...cant, [p.id]: Math.min(12, (cant[p.id] ?? 0) + 1) }))}>+</button>
                  </div>
                  <label className="ml-10 mt-1 flex min-h-9 cursor-pointer items-center gap-2 text-[14px] text-humo"><input type="checkbox" className="h-4 w-4 accent-rojo" checked={Boolean(doblez[p.id])} onChange={(e) => alDoblez(p.id, e.target.checked)} />Es media pieza: va al doblez</label>
                  <label className="ml-10 flex min-h-9 cursor-pointer items-center gap-2 text-[14px] text-humo"><input type="checkbox" className="h-4 w-4 accent-rojo" checked={Boolean(acostada[p.id])} onChange={(e) => cambia(() => setAcostada({ ...acostada, [p.id]: e.target.checked }))} />Su hilo va atravesado en el molde</label>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col lg:min-h-0">
          <div role="status" className="border-b border-tiza/20 px-4 py-3">
            {compra ? (
              <>
                <p data-guia="c-compra" className="w-fit text-3xl font-semibold">Compra {m2(compra)} m{valor ? <span className="text-humo"> · {pesos((compra / 1000) * valor)} COP</span> : null}</p>
                <p className="mt-1 text-[15px] text-humo">Las {total} piezas ocupan {m2(plan!.largo)} m de largo{o.doblada ? " de tela doblada" : ""}; la compra lleva 5 % de más. Aprovechas cerca del {usado} % de la tela.</p>
              </>
            ) : <p className="text-[15px] text-humo">{piezas ? "Pon al menos una pieza para ver el consumo." : "Leyendo el molde…"}</p>}
            {error && <p className="mt-1 text-[15px] text-rojo">{error}</p>}
            {malos.size > 0 && <p className="mt-1 text-[15px] text-rojo">Hay piezas encimadas o por fuera de la tela (en rojo): sepáralas antes de cortar.</p>}
            {plan && plan.fuera.length > 0 && <p className="mt-1 text-[15px] text-rojo">{plan.fuera.length === 1 ? `La pieza ${plan.fuera[0]} no cabe` : `Las piezas ${plan.fuera.join(", ")} no caben`} en ese ancho{o.girar ? "" : ": prueba dejando acostar piezas"}.</p>}
          </div>
          <div className="flex min-h-14 flex-wrap items-center gap-2 border-b border-tiza/20 px-4 py-1">
            {sel >= 0 && plan?.puestos[sel] ? (
              <>
                <span className="text-[15px] font-semibold">Pieza {plan.puestos[sel].pieza}</span>
                <button type="button" className={CHICO} onClick={() => girar(false)}>Girar</button>
                <button type="button" className={CHICO} onClick={() => girar(true)}>Voltear</button>
              </>
            ) : <span className="text-[15px] text-humo">Toca una pieza para moverla, girarla o voltearla a tu gusto.</span>}
            {mano && <button type="button" data-guia="c-auto" className={`${CHICO} ml-auto`} onClick={() => { setMano(null); setSel(-1); }}>Volver al acomodo automático</button>}
          </div>
          <div ref={caja} className="relative min-h-0 flex-1 overflow-auto overscroll-contain bg-white p-3 max-lg:min-h-[22rem] max-lg:basis-[22rem]">
            <canvas ref={lienzo} data-guia="c-plano" className="max-w-none touch-none" style={{ cursor: sel >= 0 ? "grab" : "pointer" }} onPointerDown={abajo} onPointerMove={mueve} onPointerUp={() => (arrastre.current = null)} onPointerCancel={() => (arrastre.current = null)} aria-label="Plano con las piezas acomodadas en la tela" />
            {/* Dónde está la pieza que la guía pide mover: así la puede traer a la vista */}
            {ultimo && <span aria-hidden data-guia="c-agarre" className="pointer-events-none absolute h-16 w-40" style={{ left: ultimo[0] - 24, top: ultimo[1] - 20 }} />}
          </div>
          <p className="border-t border-tiza/20 px-4 py-2 text-[14px] text-humo">La tela está acostada: el largo corre hacia la derecha{o.doblada ? " y la línea roja de arriba es el doblez" : ""}. El hilo de cada pieza corre a lo largo de la tela.</p>
        </div>
      </div>
    </div>
  );
}
