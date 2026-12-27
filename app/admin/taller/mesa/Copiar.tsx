"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Trazo } from "@/lib/taller/datos";
import { mira } from "@/lib/taller/guia/mira";
import { ejeDe, hacerBoceto, recuadro } from "@/lib/taller/prenda/boceto";
import { areaDe } from "@/lib/taller/prenda/borde";
import { aMilimetros, copiar, HOJAS, papelPorForma, paraElModelo, recortada, retocar, type Copia } from "@/lib/taller/prenda/copiar";
import { afinarHoja, aplicar, buscarHoja, cuadra, inversa, ordenar, por, type Img, type M3 } from "@/lib/taller/prenda/hoja";
import { pintar, type Vista } from "@/lib/taller/prenda/lienzo";
import { mirar, preparar } from "@/lib/taller/prenda/modelo";
import { dentro, type P } from "@/lib/taller/trazos";

const BASE = "inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center text-[15px] font-semibold disabled:cursor-default disabled:opacity-50";
const BOTON = `${BASE} px-4`, CHICO = `${BOTON} border border-tiza/30 hover:bg-tiza/10`;
const LIMPIEZA: [string, number, string][] = [["Fiel", 0.8, "Sigue cada curva de la foto."], ["Normal", 2, "Quita arrugas y deja lados limpios."], ["Muy limpio", 4, "Lados casi rectos, para empezar un molde."]];
const MAX = 2600, IDENTIDAD: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const NOMBRES: Record<string, string> = { carta: "una carta", a4: "una A4", oficio: "una oficio" };
const cm = (mm: number) => (mm / 10).toFixed(1).replace(".", ","), num = (t: string) => Number(t.trim().replace(",", ".")) * 10;
type Herr = "ver" | "quitar" | "agregar";
type Real = { ancho: number; alto: number };

const cargar = (src: string) => new Promise<HTMLImageElement>((bien, mal) => { const i = new Image(); i.onload = () => bien(i); i.onerror = mal; i.src = src; });
const respiro = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const lienzoDe = (im: Img) => { const c = document.createElement("canvas"); c.width = im.w; c.height = im.h; c.getContext("2d")!.putImageData(new ImageData(im.d as Uint8ClampedArray<ArrayBuffer>, im.w, im.h), 0, 0); return c; };

/** Una prenda extendida, fotografiada desde arriba, vuelta pieza a tamaño real: se le quita el fondo, se le sigue el borde y se mide con la hoja que sale al lado. */
export default function Copiar({ deLaMesa, practica = false, cerrar, poner }: { deLaMesa?: string; practica?: boolean; cerrar: () => void; poner: (els: Trazo[]) => void }) {
  const [foto, setFoto] = useState<HTMLCanvasElement | null>(null), [im, setIm] = useState<Img | null>(null);
  const [pasa, setPasa] = useState(""), [error, setError] = useState(""), [aviso, setAviso] = useState(""), [sinModelo, setSinModelo] = useState(false);
  const [hoja, setHoja] = useState<P[] | null>(null), [puesto, setPuesto] = useState("");
  const [pila, setPila] = useState<Copia[]>([]), copia = pila[pila.length - 1] ?? null;
  const [herr, setHerr] = useState<Herr>("ver"), [limpio, setLimpio] = useState(1), [parejo, setParejo] = useState(false), [mitad, setMitad] = useState(false), [conFoto, setConFoto] = useState(true);
  const [real, setReal] = useState<Real>({ ancho: 0, alto: 0 });
  const [vista, setVista] = useState<Vista>({ k: 1, x: 0, y: 0 }), [tam, setTam] = useState<P>([0, 0]), [encajada, setEncajada] = useState(""), [esquina, setEsquina] = useState(-1), [corre, setCorre] = useState<P[] | null>(null), [faltan, setFaltan] = useState<number[]>([]), [raya, setRaya] = useState<P[] | null>(null);
  const marco = useRef<HTMLDivElement>(null), lienzo = useRef<HTMLCanvasElement>(null), entra = useRef<HTMLInputElement>(null);
  const gesto = useRef({ dedos: new Map<number, P>(), modo: "", ini: [0, 0] as P, vista0: vista, dist: 1, raya: [] as P[], lapiz: false }), vuelta = useRef(0);

  useEffect(() => {
    preparar();
    const ojo = new ResizeObserver(() => marco.current && setTam([marco.current.clientWidth, marco.current.clientHeight]));
    if (marco.current) ojo.observe(marco.current);
    const v = vuelta;
    return () => { ojo.disconnect(); v.current++; };
  }, []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") salir(); else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); deshacer(); } };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  // Al llegar otra foto o cambiar el tamaño de la pantalla (girar la tablet), la foto vuelve a caber completa
  const cabe = foto && tam[0] && tam[1] ? `${foto.width}x${foto.height} ${tam}` : "";
  if (foto && cabe && cabe !== encajada) { setEncajada(cabe); setVista(encajar(foto.width, foto.height, tam)); }
  function encajar(w: number, h: number, t: P): Vista { const k = Math.min(t[0] / w, t[1] / h) * 0.94; return { k, x: (t[0] - w * k) / 2, y: (t[1] - h * k) / 2 }; }
  /** Todo el camino: buscar la hoja, quitar el fondo y seguir el borde. */
  const analizar = async (c: HTMLCanvasElement) => {
    const mio = ++vuelta.current, sigo = () => vuelta.current === mio, d = c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height), n: Img = { w: c.width, h: c.height, d: d.data };
    setFoto(c); setIm(n); setPila([]); setHoja(null); setFaltan([]); setPuesto(""); setReal({ ancho: 0, alto: 0 }); setHerr("ver"); setError(""); setSinModelo(false); setParejo(false); setMitad(false);
    setEncajada("");
    setPasa("Buscando la hoja…"); await respiro();
    const q = buscarHoja(n);
    if (!sigo()) return;
    setHoja(q); setPasa("Quitando el fondo…"); await respiro();
    let visto = null;
    try { visto = await mirar(paraElModelo(n, q)); } catch { if (sigo()) setSinModelo(true); }
    if (!sigo()) return;
    setPasa("Siguiendo el borde de la tela…"); await respiro();
    let r = copiar(n, visto, q);
    // La hoja va al lado. Si cayó dentro de la prenda, era un cuadro del estampado o un parche, y daría medidas de mentira
    if (q && dentro(r.borde, [q.reduce((s, p) => s + p[0], 0) / 4, q.reduce((s, p) => s + p[1], 0) / 4])) { setHoja(null); r = copiar(n, visto, null); }
    if (!sigo()) return;
    setPila([r]); setPasa("");
  };
  const abrir = async (src: string) => {
    setError(""); setPasa("Abriendo la foto…");
    try {
      const i = await cargar(src), k = Math.min(1, MAX / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
      const x = c.getContext("2d", { willReadFrequently: true })!; x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      await analizar(c);
    } catch { setPasa(""); setError("No se pudo abrir esa foto. Prueba con una JPG o PNG."); }
  };
  const deArchivo = async (f?: File) => { if (!f) return; const url = URL.createObjectURL(f); try { await abrir(url); } finally { URL.revokeObjectURL(url); } };
  const girar = () => { if (!foto) return; const c = document.createElement("canvas"); c.width = foto.height; c.height = foto.width; const x = c.getContext("2d", { willReadFrequently: true })!; x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(foto, 0, 0); analizar(c); };

  // De píxeles a milímetros, y qué tan pareja es la prenda. Mientras corre una esquina sigue valiendo la última hoja buena
  const buena = useMemo(() => Boolean(copia && hoja && !faltan.length && cuadra(hoja, copia.borde)), [copia, hoja, faltan]);
  // El papel se reconoce por su forma; lo que ella escoja manda
  const forma = useMemo(() => (buena && hoja && im ? papelPorForma(hoja, im) : null), [buena, hoja, im]), papel = puesto || (forma && forma.fuera < 0.04 ? forma.cual : "carta"), otroPapel = Boolean(forma && forma.fuera < 0.025 && forma.cual !== papel);
  const medida = useMemo(() => {
    if (!copia) return null;
    const M = aMilimetros(buena ? hoja : null, HOJAS[papel], copia.borde), mm = copia.borde.map((p) => aplicar(M, p)), eje = ejeDe(mm), [x0, y0, x1, y1] = recuadro(mm);
    const tope = Math.sqrt((x1 - x0) * (y1 - y0)) * 0.024, pareja = eje.dif < tope;
    return { M, mm, eje, pareja, acostada: !pareja && ejeDe(mm.map(([x, y]): P => [-y, x])).dif < tope };
  }, [copia, hoja, buena, papel]);
  const boceto = useMemo(() => {
    if (!medida) return null;
    const eje = medida.pareja ? medida.eje : null, o = { tol: LIMPIEZA[limpio][1], parejo: parejo && Boolean(eje), mitad: false }, entera = hacerBoceto(medida.mm, eje, o), c = recuadro(entera), w = c[2] - c[0], h = c[3] - c[1];
    // Con una sola medida crece parejo; con las dos, cada una manda en lo suyo
    const fx = real.ancho ? real.ancho / w : real.alto ? real.alto / h : 1, fy = real.alto ? real.alto / h : fx, pieza = mitad && eje ? hacerBoceto(medida.mm, eje, { ...o, mitad: true }) : entera;
    const g = eje ? Math.PI / 2 - eje.ang : 0, cos = Math.cos(g), sen = Math.sin(g), [ox, oy] = eje?.p ?? [0, 0], aPieza = por([fx, 0, 0, 0, fy, 0, 0, 0, 1], por([cos, -sen, 0, sen, cos, 0, 0, 0, 1], por([1, 0, -ox, 0, 1, -oy, 0, 0, 1], medida.M))), a = (q: P[]) => q.map(([x, y]): P => [x * fx, y * fy]);
    return { pieza: a(pieza), caja: [c[0] * fx, c[1] * fy, c[2] * fx, c[3] * fy] as [number, number, number, number], w: w * fx, h: h * fy, w0: w, h0: h, aFoto: inversa(aPieza), aPieza };
  }, [medida, limpio, parejo, mitad, real]);
  const conEscala = Boolean(buena || real.ancho || real.alto), simetrica = Boolean(medida?.pareja);

  useEffect(() => {
    const c = lienzo.current, x = c?.getContext("2d");
    if (!c || !x || !foto || !tam[0]) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(tam[0] * dpr) || c.height !== Math.round(tam[1] * dpr)) { c.width = Math.round(tam[0] * dpr); c.height = Math.round(tam[1] * dpr); }
    pintar(x, { foto, vista, dpr, ancho: tam[0], alto: tam[1], borde: copia?.borde ?? null, hoja: corre ?? hoja, pieza: boceto?.pieza ?? null, recuadro: boceto?.caja ?? null, aFoto: boceto?.aFoto ?? null, eje: (parejo || mitad) && simetrica, medidas: boceto && conEscala ? [`${cm(boceto.w)} cm`, `${cm(boceto.h)} cm`] : null, raya: raya ? { p: raya, r: 15 / vista.k, clase: herr === "agregar" ? 1 : 2 } : null, esquina, faltan, lupa: esquina >= 0 && corre ? corre[esquina] : null });
  }, [foto, vista, tam, copia, hoja, corre, faltan, boceto, parejo, mitad, simetrica, conEscala, raya, herr, esquina]);
  useEffect(() => {
    // La rueda acerca donde está el cursor
    const c = lienzo.current;
    if (!c) return;
    const rueda = (e: WheelEvent) => { e.preventDefault(); const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; setVista((v) => { const k = Math.min(12, Math.max(0.05, v.k * Math.exp(-e.deltaY * 0.0015))); return { k, x: px - ((px - v.x) / v.k) * k, y: py - ((py - v.y) / v.k) * k }; }); };
    c.addEventListener("wheel", rueda, { passive: false });
    return () => c.removeEventListener("wheel", rueda);
  }, [foto]);
  const area = useMemo(() => (copia ? Math.abs(areaDe(copia.borde)) / (copia.im.w * copia.im.h) : 0), [copia]);
  useEffect(() => { mira.poner({ copia: { foto: Boolean(foto), lista: Boolean(copia) && !pasa, hoja: buena, herr, retoques: Math.max(0, pila.length - 1), parejo: parejo && simetrica, mitad: mitad && simetrica, ancho: boceto?.w ?? 0, alto: boceto?.h ?? 0, area, vista, tam } }); }, [foto, copia, pasa, buena, herr, pila.length, parejo, mitad, simetrica, boceto, area, vista, tam]);
  useEffect(() => () => mira.poner({ copia: null, quieto: true }), []);

  const deshacer = () => setPila((v) => (v.length > 1 ? v.slice(0, -1) : v));
  const salir = () => { if (pila.length < 3 || practica || window.confirm("¿Salir sin poner la prenda en la mesa?")) cerrar(); };
  const enFoto = (e: { clientX: number; clientY: number }): P => { const r = lienzo.current!.getBoundingClientRect(); return [(e.clientX - r.left - vista.x) / vista.k, (e.clientY - r.top - vista.y) / vista.k]; };

  const abajo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gesto.current;
    if (!foto || pasa) return;
    mira.poner({ quieto: false }); setAviso("");
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.isPrimary) g.dedos.clear();
    if (e.pointerType === "pen") g.lapiz = true;
    g.dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (g.dedos.size === 2) {
      const [p, q] = [...g.dedos.values()];
      setRaya(null); setEsquina(-1); setCorre(null);
      Object.assign(g, { modo: "pinza", dist: Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, ini: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], vista0: vista });
      return;
    }
    if (g.dedos.size > 2) return;
    const p = enFoto(e);
    g.ini = [e.clientX, e.clientY]; g.vista0 = vista;
    const cual = hoja ? hoja.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) * vista.k < (herr === "ver" ? 26 : 15)) : -1;
    if (cual >= 0) { g.modo = "esquina"; setEsquina(cual); setCorre(hoja); return; }
    // Con lápiz en la mano, el dedo solo mueve la foto
    if (herr === "ver" || !copia || e.button === 1 || (e.pointerType === "touch" && g.lapiz)) { g.modo = "pan"; return; }
    g.modo = "raya"; g.raya = [p]; setRaya([p]);
  };
  const mueve = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gesto.current;
    if (!g.dedos.has(e.pointerId)) return;
    g.dedos.set(e.pointerId, [e.clientX, e.clientY]);
    const r = e.currentTarget.getBoundingClientRect();
    if (g.modo === "pinza" && g.dedos.size >= 2) {
      const [p, q] = [...g.dedos.values()], c: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = Math.min(12, Math.max(0.05, (g.vista0.k * Math.hypot(p[0] - q[0], p[1] - q[1])) / g.dist)), ox = g.ini[0] - r.left, oy = g.ini[1] - r.top;
      setVista({ k, x: c[0] - r.left - ((ox - g.vista0.x) / g.vista0.k) * k, y: c[1] - r.top - ((oy - g.vista0.y) / g.vista0.k) * k });
    } else if (g.modo === "pan") setVista({ ...g.vista0, x: g.vista0.x + e.clientX - g.ini[0], y: g.vista0.y + e.clientY - g.ini[1] });
    else if (g.modo === "esquina" && im) { const [x, y] = enFoto(e), p: P = [Math.min(im.w, Math.max(0, x)), Math.min(im.h, Math.max(0, y))]; setCorre((v) => v && v.map((q, i) => (i === esquina ? p : q))); }
    else if (g.modo === "raya") { const p = enFoto(e), u = g.raya[g.raya.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) * vista.k > 3) { g.raya = [...g.raya, p]; setRaya(g.raya); } }
  };
  const arriba = async (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gesto.current, modo = g.modo;
    g.dedos.delete(e.pointerId);
    if (!g.dedos.size) mira.poner({ quieto: true });
    if (modo === "pinza") { if (!g.dedos.size) g.modo = ""; return; }
    g.modo = "";
    if (modo === "esquina" && corre && im) {
      // Marcándola a mano no vale como medida hasta que haya llevado las cuatro. Al soltar, se pegan solas al borde del papel si están cerca de él
      const n = faltan.filter((k) => k !== esquina), q = n.length ? corre : afinarHoja(im, corre), cerca = q.every((p, i) => Math.hypot(p[0] - corre[i][0], p[1] - corre[i][1]) * vista.k < 16);
      setFaltan(n); setHoja(n.length ? corre : ordenar(cerca ? q : corre)); setEsquina(-1); setCorre(null);
    } else if (modo === "raya" && copia) {
      const r = g.raya, clase = herr === "agregar" ? 1 : 2;
      setPasa("Siguiendo el borde…"); await respiro();
      const n = retocar(copia, r, 15 / vista.k, clase), antes = Math.abs(areaDe(copia.borde)), cambio = Math.abs(Math.abs(areaDe(n.borde)) - antes) / antes;
      setRaya(null); setPasa("");
      // Un trazo que no cambia nada se explica: si no, parece que la herramienta no sirve
      if (cambio < 0.0006) setAviso(clase === 1 ? "Eso ya era parte de la prenda." : "Quedó por dentro. Para quitar un pedazo, raya hasta pasar el borde."); else setPila((v) => [...v.slice(-24), n]);
    }
  };

  const marcarHoja = () => {
    if (!im) return;
    // Una hoja de mentira cerca del borde derecho, para que ella le lleve las esquinas a la suya
    const w = Math.min(im.w, im.h) * 0.24, h = w * 1.294, x = im.w * 0.94 - w, y = im.h / 2 - h / 2;
    setHoja([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); setFaltan([0, 1, 2, 3]); setHerr("ver");
  };
  const aMesa = async () => {
    if (!copia || !boceto || !conEscala) return;
    setPasa("Poniéndola en la mesa…"); await respiro();
    const sello = `f${Date.now().toString(36)}`, r1 = (n: number) => Math.round(n * 10) / 10, els: Trazo[] = [{ id: `${Date.now()}p`, t: "pieza", c: "#111111", k: sello, p: boceto.pieza.flat().map(r1) }];
    if (conFoto) {
      const b = recuadro(copia.borde.map((p) => aplicar(boceto.aPieza, p))), caja: [number, number, number, number] = [b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2], c = lienzoDe(recortada(copia, boceto.aFoto, caja, Math.min(2, 1500 / Math.max(caja[2] - caja[0], caja[3] - caja[1])), [255, 255, 255, 255]));
      let s = ""; for (const q of [0.84, 0.72, 0.58, 0.45]) { s = c.toDataURL("image/jpeg", q); if (s.length < 700_000) break; }
      els.unshift({ id: `${Date.now()}f`, t: "foto", c: "#111111", k: sello, s, o: 0.6, fijo: true, p: [caja[0], caja[1], caja[2] - caja[0], caja[3] - caja[1]].map(r1) });
    }
    poner(els);
  };
  const bajarSola = async () => {
    if (!copia) return;
    setPasa("Recortando la foto…"); await respiro();
    try {
      const b = recuadro(copia.borde), c = lienzoDe(recortada(copia, IDENTIDAD, [Math.max(0, Math.floor(b[0]) - 2), Math.max(0, Math.floor(b[1]) - 2), Math.ceil(b[2]) + 2, Math.ceil(b[3]) + 2], 1, [0, 0, 0, 0])), { bajar } = await import("@/lib/taller/fotos");
      bajar(await new Promise<Blob>((bien, mal) => c.toBlob((x) => (x ? bien(x) : mal(new Error("sin imagen"))), "image/png")), "Prenda sin fondo.png");
    } catch { setError("No se pudo guardar la foto sin fondo."); }
    setPasa("");
  };

  const listo = Boolean(copia) && !pasa;
  return (
    <div role="dialog" aria-modal="true" aria-label="Copiar una prenda" className="fixed inset-x-0 bottom-0 top-[var(--guia,0px)] z-40 flex flex-col bg-noche text-tiza">
      <header className="flex flex-wrap items-center gap-2 border-b border-tiza/20 px-4 py-2">
        <h2 className="gotica mr-auto text-4xl">Copiar una prenda</h2>
        {foto && <button type="button" data-guia="p-poner" className={`${BOTON} bg-rojo text-black`} disabled={!listo || !conEscala} onClick={aMesa}>Poner en la mesa</button>}
        <button type="button" data-guia="p-cerrar" className={CHICO} onClick={salir}>Volver a la mesa</button>
      </header>
      <input ref={entra} type="file" accept="image/*" className="hidden" aria-label="Foto de la prenda" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; deArchivo(f); }} />
      {!foto && (
        <div className="corre-y min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto grid max-w-5xl items-center gap-8 p-5 lg:grid-cols-2 lg:p-10">
            <ComoTomarla />
            <div>
              <p className="text-2xl font-semibold leading-snug">Toma una foto de la prenda y sale como pieza, a tamaño real.</p>
              <ol className="mt-5 space-y-3 text-[16px] text-tiza/85">
                {["Extiéndela sin arrugas en el piso o la mesa, sobre un color distinto al suyo.", "Ponle al lado una hoja carta blanca, sin que se toquen. Con ella se sabe cuánto mide todo.", "Párate encima y toma la foto derecha, desde arriba, con la prenda y la hoja completas."].map((t, i) => <li key={t} className="flex gap-3"><span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rojo text-[15px] font-bold text-black">{i + 1}</span>{t}</li>)}
              </ol>
              <div className="mt-6 flex flex-wrap gap-3">
                {practica ? <button type="button" data-guia="p-practica" className={`${BOTON} bg-rojo text-black`} disabled={Boolean(pasa)} onClick={() => abrir("/taller/tutorial/falda-foto.jpg")}>{pasa || "Usar la foto de práctica"}</button>
                  : <button type="button" data-guia="p-foto" className={`${BOTON} bg-rojo text-black`} disabled={Boolean(pasa)} onClick={() => entra.current?.click()}>{pasa || "Tomar o elegir la foto"}</button>}
                {deLaMesa && !practica && <button type="button" className={CHICO} disabled={Boolean(pasa)} onClick={() => abrir(deLaMesa)}>Usar la foto que está en la mesa</button>}
              </div>
              {error && <p role="alert" className="mt-3 text-[15px] text-rojo">{error}</p>}
              <p className="mt-5 text-[15px] text-humo">La foto no sale de este aparato. La primera vez baja el quitafondos, unos 6 MB.</p>
            </div>
          </div>
        </div>
      )}
      <div className={`corre-y min-h-0 flex-1 flex-col max-lg:overflow-y-auto lg:flex-row ${foto ? "flex" : "hidden"}`}>
        <div className="flex min-w-0 flex-1 flex-col lg:order-2 lg:min-h-0">
          <div ref={marco} className="relative min-h-0 flex-1 overflow-hidden bg-[#161616] max-lg:h-[52svh] max-lg:flex-none">
            <canvas ref={lienzo} data-guia="p-lienzo" className="absolute inset-0 h-full w-full touch-none" style={{ cursor: herr === "ver" ? "grab" : "crosshair" }} onPointerDown={abajo} onPointerMove={mueve} onPointerUp={arriba} onPointerCancel={arriba} aria-label="La foto con el contorno encontrado" />
            {(pasa || aviso) && <p role="status" className="pointer-events-none absolute left-1/2 top-4 w-max max-w-[92%] -translate-x-1/2 bg-tiza px-4 py-2 text-center text-[15px] font-semibold text-black">{pasa || aviso}</p>}
          </div>
          <div className="corre-x flex shrink-0 items-center gap-2 overflow-x-auto border-t border-tiza/20 p-2">
            {([["ver", "Mover la foto"], ["quitar", "Quitar"], ["agregar", "Agregar"]] as const).map(([k, t]) => <button key={k} type="button" data-guia={`p-${k}`} aria-pressed={herr === k} disabled={!listo} className={`${BOTON} ${herr === k ? "bg-rojo text-black" : "border border-tiza/30 hover:bg-tiza/10"}`} onClick={() => { setHerr(k); setAviso(""); }}>{t}</button>)}
            <button type="button" data-guia="p-deshacer" className={CHICO} disabled={!listo || pila.length < 2} onClick={deshacer}>Deshacer</button>
            <button type="button" data-guia="p-todo" className={CHICO} disabled={!listo} onClick={() => im && setVista(encajar(im.w, im.h, tam))}>Ver todo</button>
            <button type="button" className={CHICO} disabled={!listo} onClick={girar}>Girar la foto</button>
          </div>
        </div>

        <div className="corre-y shrink-0 divide-y divide-tiza/20 border-tiza/20 max-lg:border-t lg:order-1 lg:w-[27rem] lg:overflow-y-auto lg:border-r">
          <Paso n={1} t="El borde">
            <p className="text-[15px] text-tiza/85">{!copia ? "Un momento…" : herr === "quitar" ? "Raya encima de lo que sobra. No hace falta ser exacta: se va hasta el borde." : herr === "agregar" ? "Raya encima de lo que le falta a la prenda. Se extiende hasta el borde." : "Lo oscuro es lo que se quitó. Si se comió un pedazo o quedó algo de más, corrígelo con Agregar o Quitar."}</p>
            {copia && copia.nitido < 0.8 && <p className="mt-2 text-[15px] text-rojo">En algunas partes la prenda se confunde con el piso. Acércate y revísalas.</p>}
            {sinModelo && <p className="mt-2 text-[15px] text-rojo">No se pudo abrir el quitafondos en este aparato: el borde salió solo por colores. Corrígelo con Agregar y Quitar, o intenta con internet.</p>}
          </Paso>
          <Paso n={2} t="Cuánto mide">
            {hoja && !buena && listo ? <p className="text-[15px] text-tiza/85">{faltan.length ? `Lleva cada punto rojo a una esquina de tu hoja. ${faltan.length === 1 ? "Falta uno." : `Faltan ${faltan.length}.`}` : "Esas cuatro esquinas no forman una hoja: revisa que cada punto esté en la suya."}</p> : hoja ? <p className="text-[15px] text-tiza/85" data-guia="p-hoja">Encontré la hoja: las medidas salen de ahí. Sus esquinas van en azul; si alguna quedó corrida, arrástrala.</p> : listo && <p className="text-[15px] text-tiza/85">No vi una hoja blanca. Si está en la foto, márcala. Si no, mide la prenda con la cinta y escribe aquí el ancho o el alto.</p>}
            {listo && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {hoja ? (
                  <>
                    <label className="flex items-center gap-2 text-[15px] font-semibold">Es<select data-guia="p-papel" className="campo min-h-11 w-28" value={papel} onChange={(e) => setPuesto(e.target.value)}><option value="carta">Carta</option><option value="a4">A4</option><option value="oficio">Oficio</option></select></label>
                    <button type="button" className={CHICO} onClick={() => { setHoja(null); setFaltan([]); }}>No es una hoja</button>
                  </>
                ) : <button type="button" className={CHICO} onClick={marcarHoja}>Marcar la hoja</button>}
              </div>
            )}
            {forma && otroPapel && <p className="mt-2 text-[15px] text-rojo">Por la forma es {NOMBRES[forma.cual]}. Si lo es, cámbiala: las medidas dependen de eso.</p>}
            {forma && forma.fuera >= 0.04 && <p className="mt-2 text-[15px] text-rojo">Esa hoja no tiene la forma de una carta, una A4 ni una oficio: puede estar doblada o tapada. Comprueba con la cinta.</p>}
            {listo && boceto && (
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <Cinta clave="p-ancho" nombre="Ancho" mm={conEscala ? boceto.w : 0} puesto={real.ancho} poner={(v) => setReal({ ...real, ancho: v })} />
                <Cinta clave="p-alto" nombre="Alto" mm={conEscala ? boceto.h : 0} puesto={real.alto} poner={(v) => setReal({ ...real, alto: v })} />
                {(real.ancho > 0 || real.alto > 0) && buena && <button type="button" className={CHICO} onClick={() => setReal({ ancho: 0, alto: 0 })}>Volver a la hoja</button>}
              </div>
            )}
            {listo && <p className="mt-2 text-[15px] text-humo">{conEscala ? "De punta a punta, como en las flechas. Compruébalo con la cinta: si no te da igual, escribe lo que mide." : "Falta una medida para dejarla a tamaño real."}</p>}
          </Paso>
          <Paso n={3} t="El boceto">
            <div className="flex flex-wrap gap-2">{LIMPIEZA.map(([t], i) => <button key={t} type="button" data-guia={`p-limpio-${i}`} aria-pressed={limpio === i} className={`${BASE} px-3 ${limpio === i ? "bg-tiza text-black" : "border border-tiza/30 hover:bg-tiza/10"}`} onClick={() => setLimpio(i)}>{t}</button>)}</div>
            <p className="mt-2 text-[15px] text-humo">{LIMPIEZA[limpio][2]}</p>
            <label className={`mt-2 flex min-h-11 items-center gap-3 text-[15px] ${simetrica ? "cursor-pointer" : "opacity-50"}`}><input type="checkbox" data-guia="p-parejo" className="h-5 w-5 accent-rojo" disabled={!simetrica || mitad} checked={(parejo || mitad) && simetrica} onChange={(e) => setParejo(e.target.checked)} />Emparejar los dos lados</label>
            <label className={`flex min-h-11 items-center gap-3 text-[15px] ${simetrica ? "cursor-pointer" : "opacity-50"}`}><input type="checkbox" data-guia="p-mitad" className="h-5 w-5 accent-rojo" disabled={!simetrica} checked={mitad && simetrica} onChange={(e) => setMitad(e.target.checked)} />Solo la mitad, para cortar al doblez</label>
            {copia && !simetrica && <p className="text-[15px] text-humo">{medida?.acostada ? "Está acostada. Dale a Girar la foto para poder emparejarla." : "Sus dos lados son distintos: no se pueden emparejar."}</p>}
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-rojo" checked={conFoto} onChange={(e) => setConFoto(e.target.checked)} />Dejar la foto debajo, para calcar costuras y bolsillos</label>
          </Paso>
          <Paso n={4} t="A la mesa">
            <button type="button" className={`${BOTON} w-full bg-rojo text-black`} disabled={!listo || !conEscala} onClick={aMesa}>Poner en la mesa</button>
            <p className="mt-2 text-[15px] text-humo">Queda como una pieza más: la mueves, la curvas y le pones margen. Es el contorno de la prenda ya cosida.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={CHICO} disabled={!listo} onClick={bajarSola}>Bajar la foto sin fondo</button>
              {!practica && <button type="button" className={CHICO} disabled={Boolean(pasa)} onClick={() => entra.current?.click()}>Otra foto</button>}
            </div>
            {error && <p role="alert" className="mt-2 text-[15px] text-rojo">{error}</p>}
          </Paso>
        </div>
      </div>
    </div>
  );
}

const Paso = ({ n, t, children }: { n: number; t: string; children: React.ReactNode }) => (
  <section className="p-4">
    <h3 className="mb-3 flex items-center gap-3 text-xl font-semibold"><span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rojo text-[15px] font-bold text-black">{n}</span>{t}</h3>
    {children}
  </section>
);

/** Una medida de la prenda: muestra la que salió de la foto y acepta la de la cinta. */
function Cinta({ clave, nombre, mm, puesto, poner }: { clave: string; nombre: string; mm: number; puesto: number; poner: (mm: number) => void }) {
  const texto = mm ? cm(mm) : "", [t, setT] = useState(texto), [visto, setVisto] = useState(texto);
  if (visto !== texto) { setVisto(texto); setT(texto); }
  const aplicar = () => { const v = num(t); if (!t.trim()) poner(0); else if (v >= 20 && v <= 4000) { if (Math.abs(v - mm) > 0.4) poner(v); else setT(texto); } else setT(texto); };
  return (
    <label className="text-[15px] font-semibold">{nombre}{puesto > 0 && <span className="font-normal text-humo"> de tu cinta</span>}
      <span className="mt-1 flex items-center gap-2"><input data-guia={clave} className="campo w-28" inputMode="decimal" enterKeyHint="done" value={t} onFocus={(e) => e.target.select()} onChange={(e) => setT(e.target.value)} onBlur={aplicar} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} /><span className="font-normal text-humo">cm</span></span>
    </label>
  );
}

/** Cómo se toma la foto: la prenda extendida, la hoja al lado y la cámara encima. */
function ComoTomarla() {
  return (
    <svg viewBox="0 0 460 330" className="block w-full" role="img" aria-label="Una falda extendida en el piso con una hoja carta al lado, vista desde arriba dentro del recuadro de la cámara">
      <rect width={460} height={330} fill="#3a2a22" />
      <g stroke="#4b382e" strokeWidth={2}><path d="M0 66H460M0 132H460M0 198H460M0 264H460M90 0V66M280 0V66M180 66V132M390 66V132M60 132V198M260 132V198M150 198V264M360 198V264M80 264V330M300 264V330" /></g>
      <path d="M122 62Q172 76 222 62L282 262Q172 290 62 262Z" fill="#1c1c1c" opacity={0.4} transform="translate(5 6)" />
      <path d="M122 62Q172 76 222 62L282 262Q172 290 62 262Z" fill="#ecebe8" />
      <path d="M122 62Q172 76 222 62L282 262Q172 290 62 262Z" fill="none" stroke="#ee1c25" strokeWidth={4} strokeDasharray="11 7" />
      <path d="M120 74Q172 88 224 74" fill="none" stroke="#b9b7b1" strokeWidth={2} />
      <g transform="rotate(5 356 176)"><rect x={318} y={127} width={76} height={98} fill="#fff" /><text x={356} y={172} textAnchor="middle" fontSize={15} fontWeight={700} fill="#1456c4">Hoja</text><text x={356} y={190} textAnchor="middle" fontSize={15} fontWeight={700} fill="#1456c4">carta</text><rect x={318} y={127} width={76} height={98} fill="none" stroke="#1456c4" strokeWidth={3} /></g>
      <g fill="none" stroke="#fff" strokeWidth={5}><path d="M20 56V20H56M404 20H440V56M440 274V310H404M56 310H20V274" /></g>
      <circle cx={230} cy={160} r={9} fill="none" stroke="#fff" strokeWidth={2.5} opacity={0.8} /><path d="M230 144V176M214 160H246" stroke="#fff" strokeWidth={2.5} opacity={0.8} />
    </svg>
  );
}
