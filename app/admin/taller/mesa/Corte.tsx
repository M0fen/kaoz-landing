"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Molde } from "@/lib/taller/datos";
import { acomodar, detectar, pintar, type Opciones, type PiezaCorte } from "@/lib/taller/corte";

const BOTON = "inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center px-4 text-[15px] font-semibold disabled:opacity-50";
const m2 = (mm: number) => (mm / 1000).toFixed(2).replace(".", ",");
const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;
const GUARDA = "doble-eme:corte";

export default function Corte({ molde, nombre, cerrar }: { molde: Molde; nombre: string; cerrar: () => void }) {
  const [piezas, setPiezas] = useState<PiezaCorte[] | null>(null);
  const [error, setError] = useState("");
  const [cant, setCant] = useState<Record<number, number>>({});
  const [o, setO] = useState<Opciones>({ ancho: 1500, doblada: false, sep: 10, direccion: false, girar: false });
  const [anchoTxt, setAnchoTxt] = useState("150");
  const [precio, setPrecio] = useState("");
  const [bajando, setBajando] = useState(false);
  const [vista, setVista] = useState([900, 500]);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let vivo = true;
    try {
      const g = JSON.parse(localStorage.getItem(GUARDA) ?? "null");
      // Lo que ella usó la última vez
      if (g?.o?.ancho > 0) { setO((x) => ({ ...x, ...g.o })); setAnchoTxt(String(g.o.ancho / 10)); setPrecio(String(g.precio ?? "")); }
    } catch {}
    detectar(molde).then((p) => { if (vivo) { setPiezas(p); setCant(Object.fromEntries(p.map((x) => [x.id, 1]))); } }).catch(() => vivo && setError("No se pudieron leer las piezas del molde."));
    const ojo = new ResizeObserver(() => caja.current && setVista([caja.current.clientWidth, caja.current.clientHeight]));
    if (caja.current) ojo.observe(caja.current);
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    window.addEventListener("keydown", tecla);
    return () => { vivo = false; ojo.disconnect(); window.removeEventListener("keydown", tecla); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plan = useMemo(() => (piezas ? acomodar(piezas.map((p) => ({ p, n: cant[p.id] ?? 0 })), o) : null), [piezas, cant, o]);
  // El ancho de la tela llena el alto de la vista; si el largo no cabe, se recorre hacia la derecha
  useEffect(() => { if (lienzo.current && piezas && plan) pintar(lienzo.current, piezas, plan, o, Math.min(2, Math.max((vista[1] - 64) / plan.util, 0.2))); }, [piezas, plan, o, vista]);
  useEffect(() => { try { localStorage.setItem(GUARDA, JSON.stringify({ o, precio })); } catch {} }, [o, precio]);

  const total = piezas?.reduce((s, p) => s + (cant[p.id] ?? 0), 0) ?? 0;
  // Se compra un 5 % de más, redondeado hacia arriba a 10 cm
  const compra = plan && plan.largo > 0 ? Math.ceil((plan.largo * 1.05) / 100) * 100 : 0;
  const usado = plan && plan.largo > 0 ? Math.min(100, Math.round((plan.area / (plan.largo * plan.util)) * 100)) : 0;
  const valor = Number(precio.replace(/[^\d]/g, "")) || 0;
  const ponAncho = (t: string) => { setAnchoTxt(t); const v = Number(t.replace(",", ".")) * 10; if (v >= 300 && v <= 3200) setO((x) => ({ ...x, ancho: v })); };

  const pdf = async () => {
    if (!piezas || !plan) return;
    setBajando(true);
    try {
      const { jsPDF } = await import("jspdf"), doc = new jsPDF({ unit: "mm", format: "letter", orientation: "landscape" }), c = document.createElement("canvas");
      pintar(c, piezas, plan, o, Math.min(2600 / Math.max(plan.largo, 200), 1300 / plan.util));
      doc.setFont("helvetica", "bold").setFontSize(18).text(`Plano de corte · ${nombre}`, 12, 16);
      doc.setFont("helvetica", "normal").setFontSize(11).text(`Doble Eme · ${new Date().toLocaleDateString("es-CO", { dateStyle: "long", timeZone: "America/Bogota" })}`, 12, 23);
      doc.setFontSize(12).text([
        `Tela de ${o.ancho / 10} cm de ancho${o.doblada ? ", doblada a la mitad (cada pieza sale de a dos)" : ", abierta"}. Separación entre piezas: ${o.sep / 10} cm.`,
        `Largo que ocupan las piezas: ${m2(plan.largo)} m. Para comprar, con 5 % de más: ${m2(compra)} m.${valor ? ` Costo de la tela: ${pesos((compra / 1000) * valor)} COP.` : ""}`,
      ], 12, 31);
      const w = 255, h = Math.min(120, (c.height / c.width) * w), w2 = (c.width / c.height) * h;
      doc.addImage(c.toDataURL("image/jpeg", 0.92), "JPEG", 12, 44, Math.min(w, w2), h);
      doc.setFontSize(10).text(piezas.filter((p) => cant[p.id]).map((p) => `${p.id}: ${Math.round(p.ancho / 10)} × ${Math.round(p.alto / 10)} cm, cortar ${cant[p.id]}`).join("   ·   "), 12, 44 + h + 8, { maxWidth: 255 });
      doc.setFontSize(9).setTextColor(110).text("El largo de la tela corre de izquierda a derecha. El hilo de cada pieza es el vertical del molde.", 12, 205);
      doc.save(`Plano de corte ${nombre}.pdf`.replace(/[^\p{L}\p{N} ._,-]/gu, ""));
    } catch {
      setError("No se pudo armar el PDF.");
    }
    setBajando(false);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Plano de corte" className="fixed inset-0 z-40 flex flex-col bg-noche text-tiza">
      <header className="flex flex-wrap items-center gap-3 border-b border-tiza/20 px-4 py-2">
        <h2 className="gotica mr-auto text-4xl">Plano de corte</h2>
        <button type="button" className={`${BOTON} bg-rojo text-black`} disabled={bajando || !compra} onClick={pdf}>{bajando ? "Armando…" : "Descargar PDF"}</button>
        <button type="button" className={`${BOTON} border border-tiza/40`} onClick={cerrar}>Volver a la mesa</button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="shrink-0 space-y-4 overflow-y-auto border-b border-tiza/20 p-4 lg:w-80 lg:border-b-0 lg:border-r max-lg:max-h-[42vh]">
          <div>
            <label htmlFor="c-ancho" className="block text-[15px] font-semibold">Ancho de la tela (cm)</label>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <input id="c-ancho" className="campo w-24" inputMode="decimal" value={anchoTxt} onChange={(e) => ponAncho(e.target.value)} />
              {[90, 110, 140, 150, 160].map((v) => <button key={v} type="button" aria-pressed={o.ancho === v * 10} className={`min-h-11 cursor-pointer px-2 text-[15px] font-semibold ${o.ancho === v * 10 ? "bg-tiza text-black" : "border border-tiza/30"}`} onClick={() => ponAncho(String(v))}>{v}</button>)}
            </div>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-rojo" checked={o.doblada} onChange={(e) => setO({ ...o, doblada: e.target.checked })} />Tela doblada a la mitad: cada pieza sale de a dos</label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-rojo" checked={o.direccion} onChange={(e) => setO({ ...o, direccion: e.target.checked })} />La tela tiene dirección (pelo o estampado de un sentido)</label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-rojo" checked={o.girar} onChange={(e) => setO({ ...o, girar: e.target.checked })} />Dejar acostar piezas (cambia el hilo)</label>
          <label className="flex items-center gap-3 text-[15px] font-semibold">Separación
            <select className="campo min-h-11 flex-1" value={o.sep} onChange={(e) => setO({ ...o, sep: Number(e.target.value) })}><option value={0}>Sin separación</option><option value={10}>1 cm</option><option value={20}>2 cm</option></select>
          </label>
          <div>
            <label htmlFor="c-precio" className="block text-[15px] font-semibold">Precio del metro (COP)</label>
            <input id="c-precio" className="campo mt-1 w-40" inputMode="numeric" placeholder="Opcional" value={precio} onChange={(e) => setPrecio(e.target.value)} />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold">Piezas: cuántas cortar de cada una</h3>
            {!piezas && !error && <p className="mt-2 text-[15px] text-humo">Leyendo el molde…</p>}
            {piezas?.length === 0 && <p className="mt-2 text-[15px] text-humo">No encontré piezas. Carga un molde base o dibuja los contornos en la mesa.</p>}
            <ul className="mt-2 space-y-2">
              {piezas?.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rojo text-[14px] font-bold text-black">{p.id}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.mini} alt="" className="h-14 w-14 shrink-0 bg-white object-contain" />
                  <span className="min-w-0 flex-1 text-[14px] text-humo">{Math.round(p.ancho / 10)} × {Math.round(p.alto / 10)} cm</span>
                  <button type="button" aria-label={`Una menos de la pieza ${p.id}`} className="h-11 w-11 cursor-pointer border border-tiza/30 text-xl font-semibold" onClick={() => setCant({ ...cant, [p.id]: Math.max(0, (cant[p.id] ?? 0) - 1) })}>−</button>
                  <span className="w-5 text-center text-[17px] font-semibold" aria-live="polite">{cant[p.id] ?? 0}</span>
                  <button type="button" aria-label={`Una más de la pieza ${p.id}`} className="h-11 w-11 cursor-pointer border border-tiza/30 text-xl font-semibold" onClick={() => setCant({ ...cant, [p.id]: Math.min(12, (cant[p.id] ?? 0) + 1) })}>+</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div role="status" className="border-b border-tiza/20 px-4 py-3">
            {error ? <p className="text-rojo">{error}</p> : compra ? (
              <>
                <p className="text-3xl font-semibold">Compra {m2(compra)} m{valor ? <span className="text-humo"> · {pesos((compra / 1000) * valor)} COP</span> : null}</p>
                <p className="mt-1 text-[15px] text-humo">Las {total} piezas ocupan {m2(plan!.largo)} m de largo{o.doblada ? " de tela doblada" : ""}; la compra lleva 5 % de más. Aprovechas cerca del {usado} % de la tela.</p>
              </>
            ) : <p className="text-[15px] text-humo">{piezas ? "Pon al menos una pieza para ver el consumo." : "Leyendo el molde…"}</p>}
            {plan && plan.fuera.length > 0 && <p className="mt-1 text-[15px] text-rojo">{plan.fuera.length === 1 ? `La pieza ${plan.fuera[0]} no cabe` : `Las piezas ${plan.fuera.join(", ")} no caben`} en ese ancho{o.girar ? "" : ": prueba dejando acostar piezas"}.</p>}
          </div>
          <div ref={caja} className="min-h-0 flex-1 overflow-auto bg-white p-3">
            <canvas ref={lienzo} className="max-w-none" aria-label="Plano con las piezas acomodadas en la tela" />
          </div>
          <p className="border-t border-tiza/20 px-4 py-2 text-[14px] text-humo">La tela está acostada: el largo corre hacia la derecha{o.doblada ? " y la línea roja es el doblez" : ""}. El hilo de cada pieza es el vertical del molde.</p>
        </div>
      </div>
    </div>
  );
}
