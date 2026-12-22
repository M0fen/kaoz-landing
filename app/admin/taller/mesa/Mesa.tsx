"use client";

import Link from "next/link";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { dibujoValido, type Dibujo, type Doc, type Molde, type Trazo } from "@/lib/taller/datos";
import { camino, componer, distancia, largo, puntos, simplificar, type P } from "@/lib/taller/trazos";
import { guardarMesa } from "../acciones";
import { useDoc } from "../useDoc";

type Vista = { x: number; y: number; k: number };
type Herr = "lapiz" | "linea" | "curva" | "medir" | "nota" | "mover" | "borrar" | "mano";
const HERRAMIENTAS: [Herr, string, string][] = [
  ["lapiz", "Lápiz", "Trazo libre"], ["linea", "Línea", "Recta entre dos puntos"], ["curva", "Curva", "Recta que luego se curva desde el punto del medio"], ["medir", "Medir", "Mide sin dibujar"],
  ["nota", "Nota", "Escribe un texto"], ["mover", "Mover", "Mueve un trazo o sus puntos"], ["borrar", "Borrar", "Borra lo que toques"], ["mano", "Mano", "Mueve la mesa"],
];
const COLORES: [string, string][] = [["#111111", "Negro"], ["#c4161c", "Rojo"], ["#1456c4", "Azul"]];
const BOTON = "inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center px-4 text-[15px] font-semibold";
const cm = (mm: number) => `${(mm / 10).toFixed(1).replace(".", ",")} cm`;

const Capa = memo(function Capa({ els, sel }: { els: Trazo[]; sel: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {els.map((e) =>
        e.t === "nota" ? (
          <text key={e.id} x={e.p[0]} y={e.p[1]} fontSize={5} fill={e.c} stroke={e.id === sel ? "#ee1c25" : "none"} strokeWidth={0.15}>{e.s}</text>
        ) : (
          <path key={e.id} d={camino(e)} stroke={e.c} strokeWidth={e.id === sel ? 3 : 2} strokeDasharray={e.g ? "7 5" : undefined} vectorEffect="non-scaling-stroke" />
        ),
      )}
    </g>
  );
});

export function Mesa({ id: idInicial, inicial, traeBase, doc: docInicial, nube }: { id: string; inicial: Dibujo | null; traeBase: boolean; doc: Doc; nube: boolean }) {
  const { doc, guardar, aviso, setAviso, ocupado } = useDoc(docInicial, nube);
  const [id] = useState(() => idInicial || String(Date.now()));
  const [nombre, setNombre] = useState(inicial?.nombre ?? "Dibujo nuevo");
  const [els, setEls] = useState<Trazo[]>(inicial?.elementos ?? []);
  const [base, setBase] = useState<Molde | null>(inicial?.base ?? null);
  const [herr, setHerr] = useState<Herr>("lapiz");
  const [color, setColor] = useState(COLORES[0][0]);
  const [guion, setGuion] = useState(false);
  const [tenue, setTenue] = useState(false);
  const [vista, setVista] = useState<Vista>({ x: 24, y: 24, k: 1 });
  const [tam, setTam] = useState<P>([800, 600]);
  const [tmp, setTmp] = useState<Trazo | null>(null);
  const [sel, setSel] = useState("");
  const [bajando, setBajando] = useState("");
  const lienzo = useRef<SVGSVGElement>(null);
  const hist = useRef({ pila: [els], i: 0 });
  // Lo último de cada cosa, para los gestos (que no se vuelven a crear en cada pintada)
  const ahora = useRef({ els, vista, herr, color, guion, sel, tmp });
  useEffect(() => { ahora.current = { els, vista, herr, color, guion, sel, tmp }; });
  const gesto = useRef({ dedos: new Map<number, P>(), modo: "", ini: [0, 0] as P, vista0: vista, dist0: 1, lapizVisto: false, asa: -1, antes: null as Trazo | null, crudo: [] as P[] });

  const encajar = (m: { ancho: number; alto: number } | null, t = tam) => {
    const w = m?.ancho ?? 600, h = m?.alto ?? 400, k = Math.min(t[0] / w, t[1] / h) * 0.94;
    setVista({ k, x: (t[0] - w * k) / 2, y: (t[1] - h * k) / 2 });
  };

  useEffect(() => {
    const svg = lienzo.current!;
    const medir = () => setTam([svg.clientWidth, svg.clientHeight]);
    const ojo = new ResizeObserver(medir);
    ojo.observe(svg);
    medir();
    const t: P = [svg.clientWidth, svg.clientHeight];
    let b = inicial?.base ?? null;
    try {
      if (!inicial && traeBase) b = dibujoValido({ base: JSON.parse(sessionStorage.getItem("taller:base") ?? "null") }).base;
      if (!inicial && idInicial && !nube) {
        const local = localStorage.getItem(`doble-eme:mesa:${idInicial}`);
        if (local) { const d = dibujoValido(JSON.parse(local)); b = d.base; setEls(d.elementos); setNombre(d.nombre); hist.current = { pila: [d.elementos], i: 0 }; }
      }
    } catch {}
    if (b) { setBase(b); if (!inicial) setNombre((n) => (n === "Dibujo nuevo" ? b!.nombre : n)); }
    encajar(b, t);
    const rueda = (e: WheelEvent) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect(), f = Math.exp(-e.deltaY * 0.0015);
      setVista((v) => { const k = Math.min(12, Math.max(0.08, v.k * f)), px = e.clientX - r.left, py = e.clientY - r.top; return { k, x: px - ((px - v.x) / v.k) * k, y: py - ((py - v.y) / v.k) * k }; });
    };
    svg.addEventListener("wheel", rueda, { passive: false });
    return () => { ojo.disconnect(); svg.removeEventListener("wheel", rueda); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const url = useMemo(() => (base ? URL.createObjectURL(new Blob([base.svg], { type: "image/svg+xml" })) : ""), [base]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const fijar = (nuevos: Trazo[]) => {
    const h = hist.current;
    h.pila = [...h.pila.slice(Math.max(0, h.i - 60), h.i + 1), nuevos];
    h.i = h.pila.length - 1;
    setEls(nuevos);
  };
  const paso = (d: number) => { const h = hist.current, i = h.i + d; if (i < 0 || i >= h.pila.length) return; h.i = i; setEls(h.pila[i]); setSel(""); };

  const enMm = (e: { clientX: number; clientY: number }): P => {
    const r = lienzo.current!.getBoundingClientRect(), v = ahora.current.vista;
    return [(e.clientX - r.left - v.x) / v.k, (e.clientY - r.top - v.y) / v.k];
  };
  const cerca = (m: P, radioPx: number) => {
    const r = radioPx / ahora.current.vista.k;
    let mejor: Trazo | null = null, min = r;
    for (const e of ahora.current.els) { const d = distancia(e, m); if (d <= min) { min = d; mejor = e; } }
    return mejor;
  };

  const abajo = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesto.current, a = ahora.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    g.dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (e.pointerType === "pen") g.lapizVisto = true;
    if (g.dedos.size === 2) {
      const [p, q] = [...g.dedos.values()];
      Object.assign(g, { modo: "pinza", dist0: Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, ini: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], vista0: a.vista });
      setTmp(null);
      return;
    }
    if (g.dedos.size > 2) return;
    const m = enMm(e);
    g.ini = [e.clientX, e.clientY];
    g.vista0 = a.vista;
    // Con lápiz en la mano, el dedo solo mueve la mesa: así la palma no raya
    if (a.herr === "mano" || e.button === 1 || (e.pointerType === "touch" && g.lapizVisto)) { g.modo = "pan"; return; }
    const nuevo = (t: Trazo["t"], p: number[]): Trazo => ({ id: `${Date.now()}${Math.round(Math.random() * 999)}`, t, p, c: a.color, ...(a.guion ? { g: true } : {}) });
    if (a.herr === "lapiz") { g.modo = "dibujo"; g.crudo = [m]; setTmp(nuevo("trazo", [...m])); setSel(""); }
    else if (a.herr === "linea" || a.herr === "medir" || a.herr === "curva") {
      const elegido = a.els.find((x) => x.id === a.sel);
      if (a.herr === "curva" && elegido?.t === "curva" && Math.hypot(elegido.p[2] - m[0], elegido.p[3] - m[1]) < 22 / a.vista.k) { g.modo = "mover"; g.asa = 1; g.antes = elegido; g.crudo = [m]; return; }
      g.modo = "recta"; setTmp({ ...nuevo("linea", [...m, ...m]), ...(a.herr === "medir" ? { c: "#ee1c25", g: true } : {}) }); setSel("");
    } else if (a.herr === "nota") {
      const s = window.prompt("Texto de la nota")?.trim().slice(0, 120);
      if (s) fijar([...a.els, { ...nuevo("nota", m), s }]);
      g.modo = "";
    } else if (a.herr === "borrar") { g.modo = "borrar"; const x = cerca(m, 16); if (x) setEls(a.els.filter((y) => y.id !== x.id)); }
    else if (a.herr === "mover") {
      const elegido = a.els.find((x) => x.id === a.sel);
      let asa = -1;
      if (elegido && (elegido.t === "linea" || elegido.t === "curva")) for (let i = 0; i < elegido.p.length; i += 2) if (Math.hypot(elegido.p[i] - m[0], elegido.p[i + 1] - m[1]) < 22 / a.vista.k) asa = i / 2;
      const x = asa >= 0 ? elegido! : cerca(m, 18);
      setSel(x?.id ?? "");
      if (x) { g.modo = "mover"; g.asa = asa; g.antes = x; g.crudo = [m]; } else g.modo = "pan";
    }
  };

  const mueve = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesto.current, a = ahora.current;
    if (!g.dedos.has(e.pointerId)) return;
    g.dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (g.modo === "pinza" && g.dedos.size >= 2) {
      const [p, q] = [...g.dedos.values()], c: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r = lienzo.current!.getBoundingClientRect();
      const k = Math.min(12, Math.max(0.08, (g.vista0.k * Math.hypot(p[0] - q[0], p[1] - q[1])) / g.dist0)), ox = g.ini[0] - r.left, oy = g.ini[1] - r.top;
      setVista({ k, x: c[0] - r.left - ((ox - g.vista0.x) / g.vista0.k) * k, y: c[1] - r.top - ((oy - g.vista0.y) / g.vista0.k) * k });
      return;
    }
    const m = enMm(e);
    if (g.modo === "pan") setVista({ ...g.vista0, x: g.vista0.x + e.clientX - g.ini[0], y: g.vista0.y + e.clientY - g.ini[1] });
    else if (g.modo === "dibujo" && a.tmp) {
      const varios = e.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const ev of varios.length ? varios : [e.nativeEvent]) { const q = enMm(ev), u = g.crudo[g.crudo.length - 1]; if (Math.hypot(q[0] - u[0], q[1] - u[1]) > 1.5 / a.vista.k) g.crudo.push(q); }
      setTmp({ ...a.tmp, p: g.crudo.flat() });
    } else if (g.modo === "recta" && a.tmp) {
      const [x0, y0] = a.tmp.p;
      let [x, y] = m;
      // Se endereza sola cuando casi va a plomo o a nivel
      if (Math.abs(x - x0) < Math.abs(y - y0) * 0.035) x = x0;
      if (Math.abs(y - y0) < Math.abs(x - x0) * 0.035) y = y0;
      setTmp({ ...a.tmp, p: [x0, y0, x, y] });
    } else if (g.modo === "borrar") { const x = cerca(m, 16); if (x) setEls(a.els.filter((y) => y.id !== x.id)); }
    else if (g.modo === "mover" && g.antes) {
      const dx = m[0] - g.crudo[0][0], dy = m[1] - g.crudo[0][1], o = g.antes;
      const p = g.asa >= 0 ? o.p.map((n, i) => (Math.floor(i / 2) === g.asa ? (i % 2 ? m[1] : m[0]) : n)) : o.p.map((n, i) => n + (i % 2 ? dy : dx));
      setEls(a.els.map((x) => (x.id === o.id ? { ...o, p } : x)));
    }
  };

  const arriba = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesto.current, a = ahora.current;
    g.dedos.delete(e.pointerId);
    const modo = g.modo;
    if (modo === "pinza") { if (g.dedos.size < 2) g.modo = ""; return; }
    g.modo = "";
    if (modo === "dibujo" && a.tmp) {
      const q = simplificar(g.crudo, 0.35);
      if (q.length > 1 && largo({ ...a.tmp, p: q.flat() }) > 1) fijar([...a.els, { ...a.tmp, p: q.flat().map((n) => Math.round(n * 10) / 10) }]);
      setTmp(null);
    } else if (modo === "recta" && a.tmp) {
      const [x0, y0, x1, y1] = a.tmp.p, l = Math.hypot(x1 - x0, y1 - y0);
      if (a.herr === "medir") return; // la medida queda a la vista hasta el siguiente gesto
      if (l > 1.5) {
        const n: Trazo = a.herr === "curva" ? { ...a.tmp, t: "curva", p: [x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1] } : a.tmp;
        fijar([...a.els, n]);
        setSel(n.id);
      }
      setTmp(null);
    } else if ((modo === "mover" || modo === "borrar") && a.els !== hist.current.pila[hist.current.i]) fijar(a.els);
  };

  const guardarDibujo = () => {
    const limpio = nombre.trim().slice(0, 40) || "Dibujo", dibujo: Dibujo = { nombre: limpio, elementos: els, base };
    const nuevo = { ...doc, dibujos: [{ id, nombre: limpio, fecha: new Date().toISOString() }, ...doc.dibujos.filter((x) => x.id !== id)] };
    if (!nube) try { localStorage.setItem(`doble-eme:mesa:${id}`, JSON.stringify(dibujo)); } catch { return setAviso({ error: true, texto: "Este navegador no dejó guardar el dibujo." }); }
    guardar(nuevo, `Guardado «${limpio}».`, (d) => guardarMesa(id, dibujo, d));
  };
  const bajar = async (formato: "carta" | "plotter") => {
    const m = componer(nombre.trim() || "Dibujo", base, els);
    if (!m) return setAviso({ error: true, texto: "Todavía no hay nada dibujado." });
    setBajando(formato);
    try {
      const { descargarMolde } = await import("@/lib/taller/pdf");
      await descargarMolde(m, formato);
    } catch {
      setAviso({ error: true, texto: "No se pudo armar el PDF. Intenta de nuevo." });
    }
    setBajando("");
  };

  const elegido = els.find((x) => x.id === sel), medido = tmp ?? (elegido && elegido.t !== "nota" ? elegido : null);
  const paso10 = vista.k > 0.5, r = 9 / vista.k;
  const estado = aviso?.texto || (medido ? `Largo: ${cm(largo(medido))}` : HERRAMIENTAS.find((h) => h[0] === herr)![2]);
  return (
    <main className="flex h-[100dvh] flex-col bg-noche text-tiza">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-tiza/20 px-3 py-2">
        <Link href="/admin/taller" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">Taller</Link>
        <label htmlFor="d-nombre" className="sr-only">Nombre del dibujo</label>
        <input id="d-nombre" className="campo min-w-0 flex-1 basis-40" value={nombre} maxLength={40} onChange={(e) => setNombre(e.target.value)} />
        <button type="button" className={`${BOTON} bg-tiza text-black disabled:opacity-60`} disabled={ocupado} onClick={guardarDibujo}>{ocupado ? "Guardando…" : "Guardar"}</button>
        <button type="button" className={`${BOTON} border border-tiza/40 disabled:opacity-60`} disabled={Boolean(bajando)} onClick={() => bajar("carta")}>{bajando === "carta" ? "Armando…" : "PDF carta"}</button>
        <button type="button" className={`${BOTON} border border-tiza/40 disabled:opacity-60`} disabled={Boolean(bajando)} onClick={() => bajar("plotter")}>{bajando === "plotter" ? "Armando…" : "PDF plotter"}</button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div role="toolbar" aria-label="Herramientas" className="flex shrink-0 gap-1 overflow-x-auto border-b border-tiza/20 p-2 lg:w-36 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r">
          {HERRAMIENTAS.map(([k, t]) => (
            <button key={k} type="button" aria-pressed={herr === k} className={`${BOTON} lg:justify-start ${herr === k ? "bg-rojo text-black" : "hover:bg-tiza/10"}`} onClick={() => { setHerr(k); setTmp(null); setAviso(null); }}>{t}</button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-tiza/20 lg:mx-0 lg:my-1 lg:h-px lg:w-full" />
          {COLORES.map(([c, t]) => (
            <button key={c} type="button" aria-pressed={color === c} aria-label={`Color ${t}`} className={`${BOTON} gap-2 lg:justify-start ${color === c ? "outline outline-2 -outline-offset-2 outline-tiza" : ""}`} onClick={() => setColor(c)}>
              <span className="h-5 w-5 rounded-full border border-tiza/60" style={{ background: c }} /><span className="hidden lg:inline">{t}</span>
            </button>
          ))}
          <button type="button" aria-pressed={guion} className={`${BOTON} lg:justify-start ${guion ? "bg-tiza/20" : "hover:bg-tiza/10"}`} onClick={() => setGuion(!guion)}>Guiones</button>
          <span className="mx-1 w-px shrink-0 bg-tiza/20 lg:mx-0 lg:my-1 lg:h-px lg:w-full" />
          <button type="button" className={`${BOTON} hover:bg-tiza/10 lg:justify-start`} onClick={() => paso(-1)}>Deshacer</button>
          <button type="button" className={`${BOTON} hover:bg-tiza/10 lg:justify-start`} onClick={() => paso(1)}>Rehacer</button>
          <button type="button" className={`${BOTON} hover:bg-tiza/10 lg:justify-start`} onClick={() => encajar(base ?? componer("", null, els))}>Ver todo</button>
          {base && <button type="button" aria-pressed={tenue} className={`${BOTON} lg:justify-start ${tenue ? "bg-tiza/20" : "hover:bg-tiza/10"}`} onClick={() => setTenue(!tenue)}>Molde tenue</button>}
          {sel && <button type="button" className={`${BOTON} text-rojo hover:bg-tiza/10 lg:justify-start`} onClick={() => { fijar(els.filter((x) => x.id !== sel)); setSel(""); }}>Quitar trazo</button>}
        </div>

        <svg ref={lienzo} className="min-h-0 w-full flex-1 touch-none select-none bg-white" style={{ cursor: herr === "mano" ? "grab" : "crosshair" }} onPointerDown={abajo} onPointerMove={mueve} onPointerUp={arriba} onPointerCancel={arriba} role="img" aria-label="Mesa de dibujo a tamaño real">
          <defs>
            <pattern id="cuadro" width={10} height={10} patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#e4e4e8" strokeWidth={1} vectorEffect="non-scaling-stroke" /></pattern>
            <pattern id="cuadro5" width={50} height={50} patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#c4c4cc" strokeWidth={1} vectorEffect="non-scaling-stroke" /></pattern>
          </defs>
          <g transform={`translate(${vista.x} ${vista.y}) scale(${vista.k})`}>
            {paso10 && <rect x={-vista.x / vista.k} y={-vista.y / vista.k} width={tam[0] / vista.k} height={tam[1] / vista.k} fill="url(#cuadro)" />}
            <rect x={-vista.x / vista.k} y={-vista.y / vista.k} width={tam[0] / vista.k} height={tam[1] / vista.k} fill="url(#cuadro5)" />
            {base && url && <image href={url} width={base.ancho} height={base.alto} opacity={tenue ? 0.3 : 1} style={{ pointerEvents: "none" }} />}
            <Capa els={els} sel={sel} />
            {tmp && <path d={camino(tmp)} fill="none" stroke={tmp.c} strokeWidth={2} strokeDasharray={tmp.g ? "7 5" : undefined} strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
            {elegido && (elegido.t === "linea" || elegido.t === "curva") && (herr === "mover" || herr === "curva") &&
              puntos({ ...elegido, t: "linea" }).map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={r} fill="#fff" stroke="#ee1c25" strokeWidth={2} vectorEffect="non-scaling-stroke" />)}
          </g>
        </svg>
      </div>
      <p role="status" className={`border-t border-tiza/20 px-4 py-2 text-[15px] ${aviso?.error ? "text-rojo" : ""}`}>
        {estado} <span className="text-humo">· Cuadrícula de {paso10 ? "1 cm y 5 cm" : "5 cm"}. Dos dedos para acercar y mover.</span>
      </p>
    </main>
  );
}
