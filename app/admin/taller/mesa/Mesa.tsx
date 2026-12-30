"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EN_PANTALLA, enCm, creceDe, ladoAMedida, ladosDe, medidaBajo, medirPiezas, tramosDe, type Crece } from "@/lib/taller/cotas";
import { dibujoValido, type Dibujo, type Doc, type FichaDatos, type Molde, type Trazo } from "@/lib/taller/datos";
import { guiado, MEDIDAS_BASE, mira, type Escena } from "@/lib/taller/guia/mira";
import type { MemoriaCorte } from "./Corte";
import { anguloDe, asasDeMarca, bordeCerca, conTamano, deslizar, esMarca, girarA, giroHacia, medioDe, tamanoDe, tamanoHacia } from "@/lib/taller/marcas";
import { esMedida, ladoEn, pegarA, puestaBajo, puestasDe, puestasSvg, ROJO_MEDIDA, seguir, yaSeLee } from "@/lib/taller/medir";
import { agarrar, agregar, combada, crecePara, editable, enderezar, enLinea, escribir, leer, medidaDeTramo, mover, nodoBajo, quitar as quitarNodo, sePuedeQuitar, sePuedeUnir, sobre, tramoCurvo, tramos, unir, volver, type Hebra } from "@/lib/taller/puntos";
import { aMedida, aPieza, alTrazo, areaDe, asasDe, curvarLado, bordeEn, caja, darVuelo, dentro, desdoblar, escalar, grupoAMedida, pinza, camino, centroDe, cerrado, componer, copiaEn, distancia, esCaja, flechas, gruposDe, largo, letra, ponerEn, porPiezas, puntos, simplificar, transformar, type P } from "@/lib/taller/trazos";
import { CAJA_SELLO } from "@/lib/taller/sello";
import { guardarMesa } from "../acciones";
import { Asas, Nodos } from "../Asas";
import { Cotas, Puestas } from "../Cotas";
import { ANCHOS, Capa } from "../guia/Capa";
import { Oferta } from "../guia/Oferta";
import { useDoc } from "../useDoc";

const Corte = dynamic(() => import("./Corte"), { ssr: false });
const Ficha = dynamic(() => import("./Ficha"), { ssr: false });
const Imprimir = dynamic(() => import("../Imprimir"), { ssr: false });
const Copiar = dynamic(() => import("./Copiar"), { ssr: false });
const Guia = dynamic(() => import("../guia/Guia"), { ssr: false, loading: () => <div className="guia-tira" /> });
const Consulta = dynamic(() => import("../guia/Consulta"), { ssr: false });
/** Punto que no se mueve al sacar tallas: dónde está, de 0 a 1, a lo ancho y a lo alto de la pieza. */
const ANCLAS: Record<string, [string, [number, number]]> = { c: ["Centro", [0.5, 0.5]], n: ["Arriba, al centro", [0.5, 0]], s: ["Abajo, al centro", [0.5, 1]], o: ["Lado izquierdo", [0, 0.5]], e: ["Lado derecho", [1, 0.5]], no: ["Esquina de arriba izquierda", [0, 0]], ne: ["Esquina de arriba derecha", [1, 0]], so: ["Esquina de abajo izquierda", [0, 1]], se: ["Esquina de abajo derecha", [1, 1]] };

/** Una medida que se escribe en centímetros y se aplica al salir del campo o con Enter. */
function Medida({ clave, nombre, mm, poner }: { clave: string; nombre: string; mm: number; poner: (mm: number) => void }) {
  const texto = enCm(mm), [t, setT] = useState(texto), [visto, setVisto] = useState(texto);
  if (visto !== texto) { setVisto(texto); setT(texto); }
  const aplicar = () => { const v = Number(t.replace(",", ".")) * 10; if (v >= 1 && v <= 5000 && Math.abs(v - mm) > 0.04) poner(v); else setT(texto); };
  return <label className="flex shrink-0 items-center gap-1 text-[15px] font-semibold">{nombre}<input data-guia={clave} className="campo w-20" inputMode="decimal" enterKeyHint="done" value={t} onFocus={(e) => e.target.select()} onChange={(e) => setT(e.target.value)} onBlur={aplicar} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} /><span className="font-normal text-humo">cm</span></label>;
}

/** Un ángulo en grados, de 0 a 359, que se aplica al salir del campo o con Enter. */
function Angulo({ a, poner }: { a: number; poner: (a: number) => void }) {
  const texto = String(Math.round(((a % 360) + 360) % 360)), [t, setT] = useState(texto), [visto, setVisto] = useState(texto);
  if (visto !== texto) { setVisto(texto); setT(texto); }
  const aplicar = () => { const v = Number(t.replace(",", ".")); if (t.trim() && Number.isFinite(v) && Math.abs(v) <= 3600 && t !== texto) poner(v); else setT(texto); };
  return <label className="flex shrink-0 items-center gap-1 text-[15px] font-semibold">Ángulo<input data-guia="angulo" className="campo w-16" inputMode="numeric" enterKeyHint="done" value={t} onFocus={(e) => e.target.select()} onChange={(e) => setT(e.target.value)} onBlur={aplicar} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} /><span className="font-normal text-humo">°</span></label>;
}

const FICHA_VACIA: FichaDatos = { ref: "", talla: "", descripcion: "", pasos: "", foto: "", filas: [{ que: "Tela principal", cuanto: "", unidad: "m", precio: "" }, { que: "Hilo", cuanto: "1", unidad: "und", precio: "" }], mano: "", otros: "", margen: "100" };

type Vista = { x: number; y: number; k: number };
type Herr = "casar" | "mover" | "lapiz" | "linea" | "curva" | "pieza" | "rect" | "elipse" | "hilo" | "piquete" | "medir" | "nota" | "borrar" | "mano" | "calibrar" | "recortar" | "desdoblar" | "pinza" | "vuelo" | "curvar" | "puntos";
/** Lo que se hace sobre algo ya elegido, desde su barra: al terminar se vuelve a Mover. */
const MODOS: Herr[] = ["calibrar", "recortar", "desdoblar", "pinza", "vuelo", "curvar", "puntos"];
const HERRAMIENTAS: [Herr, string, string][] = [
  ["mover", "Mover", "Toca algo para elegirlo. Arrástralo para moverlo, o arrastra sus puntos."],
  ["lapiz", "Lápiz", "Trazo libre."],
  ["linea", "Línea", "Recta entre dos puntos."],
  ["curva", "Curva", "Recta que luego se curva desde el punto del medio."],
  ["pieza", "Pieza", "Toca punto por punto y cierra tocando el primero. Luego ponle margen de costura."],
  ["rect", "Rectángulo", "Arrastra para trazar un rectángulo."],
  ["elipse", "Círculo", "Arrastra para trazar un círculo o un óvalo."],
  ["hilo", "Hilo", "Flecha del hilo de la tela."],
  ["piquete", "Piquete", "Toca un borde para marcarle un piquete. Arrastra uno que ya esté para correrlo."],
  ["medir", "Medir", "Arrastra de un punto a otro, o toca un lado. La medida queda puesta."],
  ["casar", "Casar", "Toca dos bordes que se van a coser juntos para comparar sus largos."],
  ["nota", "Nota", "Toca donde va el texto."],
  ["borrar", "Borrar", "Borra lo que toques."],
  ["mano", "Mano", "Mueve la mesa."],
];
const AYUDA: Partial<Record<Herr, string>> = { puntos: "Toca la línea para agregar un punto, o arrástrala para curvarla. Los puntos se arrastran; una medida se toca para escribir la exacta.", desdoblar: "Toca el lado de la pieza que va al doblez: se refleja y queda entera.", curvar: "Arrastra un lado de la pieza hasta donde debe pasar la curva.", pinza: "Toca el borde donde va la pinza.", vuelo: "Toca el ruedo, el borde que debe crecer. El borde de enfrente queda igual.", calibrar: "Traza una línea sobre algo de la foto que sepas cuánto mide.", recortar: "Arrastra un recuadro sobre la parte de la foto que quieres dejar." };
const COLORES: [string, string][] = [["#111111", "Negro"], ["#ee1c25", "Rojo"], ["#1456c4", "Azul"], ["#0d8a4f", "Verde"]];
const BOTON = "inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center px-3 text-[15px] font-semibold disabled:opacity-50";
const CHICO = `${BOTON} border border-tiza/30 hover:bg-tiza/10`;
const cm = (mm: number) => `${enCm(mm)} cm`;
const nuevoId = () => `${Date.now()}${Math.round(Math.random() * 999)}`;
const r1 = (n: number) => Math.round(n * 10) / 10;
/** Lo que queda al borrar algo. La foto de una prenda copiada se va con su pieza: está fija y sola no serviría. */
const sin = (els: Trazo[], x: Trazo) => els.filter((y) => y.id !== x.id && !(x.t === "pieza" && x.k && y.t === "foto" && y.k === x.k));
/** Los renglones de una etiqueta de pieza, para llenarlos sin tocar el resto del texto. */
const RENGLONES = ["Pieza", "Talla", "Cortar"];
const renglon = (s: string, k: string) => s.match(new RegExp(`^${k}: ?(.*)$`, "m"))?.[1] ?? "";
const conRenglon = (s: string, k: string, v: string) => s.replace(new RegExp(`^${k}:.*$`, "m"), () => `${k}: ${v}`);
const escrito = (t: EventTarget | null) => t instanceof HTMLElement && (t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable || (t instanceof HTMLInputElement && !["range", "color", "checkbox", "file"].includes(t.type)));

/** Con leccion, la mesa es de práctica: la guía la acompaña, no guarda borradores ni pregunta al salir. */
export function Mesa({ id: idInicial, inicial, traeBase, doc: docInicial, nube, leccion = "", copiar = false }: { id: string; inicial: Dibujo | null; traeBase: boolean; doc: Doc; nube: boolean; leccion?: string; copiar?: boolean }) {
  const practica = Boolean(leccion);
  const { doc, guardar, aviso, setAviso, ocupado } = useDoc(docInicial, nube);
  const [id] = useState(() => idInicial || String(Date.now()));
  const [nombre, setNombre] = useState(inicial?.nombre ?? (practica ? "Práctica" : "Dibujo nuevo"));
  const [els, setEls] = useState<Trazo[]>(inicial?.elementos ?? []);
  const [base, setBase] = useState<Molde | null>(inicial?.base ?? null);
  const [herr, setHerr] = useState<Herr>("lapiz");
  const [color, setColor] = useState(COLORES[0][0]);
  const [guion, setGuion] = useState(false);
  const [grosor, setGrosor] = useState(2);
  const [iman, setIman] = useState(false);
  const [tenue, setTenue] = useState(false);
  const [vista, setVista] = useState<Vista>({ x: 24, y: 24, k: 1 });
  const [tam, setTam] = useState<P>([800, 600]);
  const [tmp, setTmp] = useState<Trazo | null>(null);
  const [sel, setSel] = useState("");
  const [trabajo, setTrabajo] = useState("");
  const [menu, setMenu] = useState(false);
  const [ficha, setFicha] = useState(false);
  const [papel, setPapel] = useState(false);
  const [copiando, setCopiando] = useState(copiar);
  // Llegó por «Copiar una prenda»: al recargar no tiene por qué volver a abrirse sola
  useEffect(() => { if (copiar) window.history.replaceState(null, "", "/admin/taller/mesa"); }, [copiar]);
  const [cotas, setCotas] = useState(false);
  // El lado de la pieza elegida al que se le está dando la medida exacta
  const [ladoDe, setLadoDe] = useState<{ id: string; i: number; crece: Crece; aparte: boolean } | null>(null);
  // En «Editar puntos», el punto elegido; y al girar una marca, si el asa le sale por debajo
  const [punto, setPunto] = useState(-1);
  const [girando, setGirando] = useState<{ alReves: boolean } | null>(null);
  const [fichaD, setFichaD] = useState<FichaDatos | null>(inicial?.ficha ?? null);
  const [ayuda, setAyuda] = useState(false);
  // Cambios sin guardar: cada cambio suma uno; al guardar se anota hasta dónde iba
  const [cambios, setCambios] = useState(0);
  const [guardadoEn, setGuardadoEn] = useState(0);
  const [borrador, setBorrador] = useState<{ t: number; dibujo: Dibujo } | null>(null);
  const corteMem = useRef<MemoriaCorte | null>(null);
  const llaveBorrador = `doble-eme:borrador:${idInicial || "nuevo"}`;
  const [medidas, setMedidas] = useState(MEDIDAS_BASE);
  const [tallas, setTallas] = useState(false);
  const [corte, setCorte] = useState<{ molde: Molde; sola: boolean }[] | null>(null);
  const [bordes, setBordes] = useState<{ p: P[]; l: number }[]>([]);
  const [estante, setEstante] = useState(false);
  const [calib, setCalib] = useState<number | null>(null);
  const [real, setReal] = useState("");
  const [, pintar] = useState(0);
  const lienzo = useRef<SVGSVGElement>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const hist = useRef({ pila: [els], bases: [inicial?.base ?? null] as (Molde | null)[], i: 0 });
  // Lo último de cada cosa, para los gestos y el teclado (que se conectan una sola vez)
  const ahora = useRef({ els, vista, herr, color, guion, grosor, iman, sel, tmp, tam });
  const teclas = useRef<(e: KeyboardEvent) => void>(() => {});
  const medidasRef = useRef(medidas);
  const sucioRef = useRef(false);
  const lado = useRef({ ini: 0, fin: 0 });
  const pegar = useRef<(f: File) => void>(() => {});
  const gesto = useRef({ dedos: new Map<number, P>(), modo: "", ini: [0, 0] as P, vista0: vista, dist0: 1, lapizVisto: false, asa: -1, antes: null as Trazo | null, junto: [] as Trazo[], lazo: undefined as string | undefined, crudo: [] as P[], toque: { n: 0, t: 0, quieto: true }, medida: -1, hebra: null as Hebra | null, nodo: -1, alReves: false });

  const viaje = useRef(0);
  const encuadre = useRef<{ c: [number, number, number, number]; v: Vista | null } | null>(null);
  const encajar = (m: { ancho: number; alto: number; x?: number; y?: number } | null, t = tam, suave = false) => {
    const w = m?.ancho ?? 600, h = m?.alto ?? 400, k = Math.min(t[0] / w, t[1] / h) * 0.94;
    const va: Vista = { k, x: (t[0] - w * k) / 2 - (m?.x ?? 0) * k, y: (t[1] - h * k) / 2 - (m?.y ?? 0) * k }, de = ahora.current.vista;
    cancelAnimationFrame(viaje.current);
    if (encuadre.current && !encuadre.current.v) encuadre.current.v = va; else encuadre.current = null;
    if (!suave || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setVista(va);
    // El punto del centro viaja en línea recta y el acercamiento cambia parejo: así no se pierde de vista lo que mira
    const t0 = performance.now(), c = (v: Vista): P => [(t[0] / 2 - v.x) / v.k, (t[1] / 2 - v.y) / v.k], c0 = c(de), c1 = c(va);
    const cuadro = (ahoraMismo: number) => {
      const u = Math.min(1, (ahoraMismo - t0) / 420), s = 1 - (1 - u) ** 3, kk = de.k * (va.k / de.k) ** s, cx = c0[0] + (c1[0] - c0[0]) * s, cy = c0[1] + (c1[1] - c0[1]) * s;
      setVista(u < 1 ? { k: kk, x: t[0] / 2 - cx * kk, y: t[1] / 2 - cy * kk } : va);
      if (u < 1) viaje.current = requestAnimationFrame(cuadro);
    };
    viaje.current = requestAnimationFrame(cuadro);
  };
  const verTodo = () => {
    // En una lección, también entra lo que la guía necesita a la vista
    const m = mira.ver().marco, c = [...els.map(caja), ...(practica && m ? [[m[0], m[1], m[0] + m[2], m[1] + m[3]]] : [])], x0 = Math.min(base ? 0 : Infinity, ...c.map((q) => q[0])), y0 = Math.min(base ? 0 : Infinity, ...c.map((q) => q[1]));
    const x1 = Math.max(base?.ancho ?? -Infinity, ...c.map((q) => q[2])), y1 = Math.max(base?.alto ?? -Infinity, ...c.map((q) => q[3]));
    encajar(Number.isFinite(x0) ? { x: x0, y: y0, ancho: Math.max(50, x1 - x0), alto: Math.max(50, y1 - y0) } : null, tam, true);
    mira.hito("vertodo");
  };

  useEffect(() => {
    const svg = lienzo.current!;
    const medir = () => {
      const t: P = [svg.clientWidth, svg.clientHeight], q = encuadre.current;
      setTam(t);
      if (q && q.v === ahora.current.vista && (t[0] !== ahora.current.tam[0] || t[1] !== ahora.current.tam[1])) { encuadre.current = { c: q.c, v: null }; encajar({ x: q.c[0], y: q.c[1], ancho: q.c[2], alto: q.c[3] }, t); }
    };
    const ojo = new ResizeObserver(medir);
    ojo.observe(svg);
    medir();
    const t: P = [svg.clientWidth, svg.clientHeight];
    let b = inicial?.base ?? null;
    try {
      if (!inicial && traeBase) b = dibujoValido({ base: JSON.parse(sessionStorage.getItem("taller:base") ?? "null") }).base;
      if (!inicial && idInicial && !nube) {
        const local = localStorage.getItem(`doble-eme:mesa:${idInicial}`);
        if (local) { const d = dibujoValido(JSON.parse(local)); b = d.base; setEls(d.elementos); setNombre(d.nombre); setFichaD(d.ficha ?? null); hist.current = { pila: [d.elementos], bases: [b], i: 0 }; }
      }
    } catch {}
    if (b) { setBase(b); hist.current.bases = [b]; if (!inicial) setNombre((n) => (n === "Dibujo nuevo" ? b!.nombre : n)); }
    // Un dibujo guardado sin molde abre mostrando todo lo dibujado, no una esquina vacía
    const suyos = inicial?.elementos ?? hist.current.pila[0] ?? [];
    if (!b && suyos.length) { const c = suyos.map(caja), x0 = Math.min(...c.map((q) => q[0])), y0 = Math.min(...c.map((q) => q[1])), w = Math.max(...c.map((q) => q[2])) - x0, h = Math.max(...c.map((q) => q[3])) - y0, an = Math.max(w, 250), al = Math.max(h, 180); encajar({ x: x0 - (an - w) / 2, y: y0 - (al - h) / 2, ancho: an, alto: al }, t); }
    else encajar(b, t);
    const rueda = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimationFrame(viaje.current);
      const r = svg.getBoundingClientRect(), f = Math.exp(-e.deltaY * 0.0015);
      setVista((v) => { const k = Math.min(12, Math.max(0.08, v.k * f)), px = e.clientX - r.left, py = e.clientY - r.top; return { k, x: px - ((px - v.x) / v.k) * k, y: py - ((py - v.y) / v.k) * k }; });
    };
    const tecla = (e: KeyboardEvent) => teclas.current(e);
    const pega = (e: ClipboardEvent) => { const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/")); if (f && !escrito(e.target)) { e.preventDefault(); pegar.current(f); } };
    svg.addEventListener("wheel", rueda, { passive: false });
    window.addEventListener("keydown", tecla);
    window.addEventListener("paste", pega);
    return () => { ojo.disconnect(); svg.removeEventListener("wheel", rueda); window.removeEventListener("keydown", tecla); window.removeEventListener("paste", pega); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Una barra que ya no corre más hacia ese lado le pasa el gesto al navegador, que lo toma por «página anterior»: ahí se corta
    let de: P | null = null, corta = false;
    const toca = (e: TouchEvent) => { corta = false; de = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; };
    const corre = (e: TouchEvent) => {
      if (de) {
        const dx = e.touches[0].clientX - de[0], dy = e.touches[0].clientY - de[1], barra = (e.target as Element | null)?.closest?.(".corre-x");
        corta = Boolean(barra) && Math.abs(dx) > Math.abs(dy) && !(dx > 0 ? barra!.scrollLeft > 0 : barra!.scrollLeft < barra!.scrollWidth - barra!.clientWidth - 1);
        de = null;
      }
      if (corta && e.cancelable) e.preventDefault();
    };
    document.addEventListener("touchstart", toca, { passive: true });
    document.addEventListener("touchmove", corre, { passive: false });
    return () => { document.removeEventListener("touchstart", toca); document.removeEventListener("touchmove", corre); };
  }, []);
  useEffect(() => {
    // Lo que quedó sin guardar la última vez en este dispositivo
    if (practica) return;
    try {
      const b = JSON.parse(localStorage.getItem(llaveBorrador) ?? "null");
      if (b?.t && b.dibujo) { const d = dibujoValido(b.dibujo); if (d.elementos.length || d.base) setBorrador({ t: Number(b.t), dibujo: d }); }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!sucioRef.current) return;
    const t = setTimeout(() => {
      const dibujo: Dibujo = { nombre, elementos: els, base, ...(fichaD ? { ficha: fichaD } : {}) };
      // Si no cabe con fotos, el borrador las deja por fuera: lo dibujado es lo que no se puede perder
      try { localStorage.setItem(llaveBorrador, JSON.stringify({ t: Date.now(), dibujo })); }
      catch { try { localStorage.setItem(llaveBorrador, JSON.stringify({ t: Date.now(), dibujo: { ...dibujo, elementos: els.filter((e) => e.t !== "foto") } })); } catch {} }
    }, 1500);
    return () => clearTimeout(t);
  }, [els, base, nombre, fichaD, cambios, llaveBorrador]);
  useEffect(() => {
    const salir = (e: BeforeUnloadEvent) => { if (sucioRef.current) e.preventDefault(); };
    window.addEventListener("beforeunload", salir);
    return () => window.removeEventListener("beforeunload", salir);
  }, []);

  const url = useMemo(() => (base ? URL.createObjectURL(new Blob([base.svg], { type: "image/svg+xml" })) : ""), [base]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const encuadrar = (m: [number, number, number, number], suave = true) => { const c = lienzo.current, [x, y, ancho, alto] = m; encuadre.current = { c: m, v: null }; encajar({ x, y, ancho, alto }, c ? [c.clientWidth, c.clientHeight] : tam, suave); };
  /** La guía deja la mesa lista para un paso: lo dibujado, lo elegido, la herramienta y el encuadre. */
  const cargar = (n: Escena) => {
    const b = n.base ?? null, h = (n.herr ?? "mover") as Herr;
    hist.current = { pila: [n.els], bases: [b], i: 0 };
    elsYa(n.els); tmpYa(null); setBase(b); setSel(n.sel ?? ""); setHerr(h); setBordes([]); setCalib(null); setReal(""); setMenu(false); setTallas(false); setEstante(false); setCorte(null); setFicha(false); setPapel(false); setCopiando(false); setCotas(false); setAyuda(false); setAviso(null); setMedidas(MEDIDAS_BASE); setLadoDe(null); setPunto(-1); setGirando(null);
    setColor(COLORES[0][0]); setGrosor(2); setGuion(false); setTenue(false); setFichaD(n.ficha ?? null); corteMem.current = null;
    if (n.iman !== undefined) setIman(n.iman);
    if (n.nombre !== undefined) setNombre(n.nombre);
    setCambios(0); setGuardadoEn(0);
    if (n.encuadre) encuadrar(n.encuadre, false);
    pintar((v) => v + 1);
    mira.poner({ els: n.els, i: 0, pila: hist.current.pila, base: Boolean(b), sel: n.sel ?? "", herr: h, tmp: null, bordes: [], calib: null, menu: false, tallas: false, ayuda: false, punto: -1, lado: -1, corte: null, ficha: null, imprime: null, copia: null, medidas: MEDIDAS_BASE, quieto: true, ...(n.iman !== undefined ? { iman: n.iman } : {}), ...(n.nombre !== undefined ? { nombre: n.nombre } : {}) });
  };

  // Los gestos leen lo último sin esperar a que React pinte: el estado y su copia cambian juntos
  const tmpYa = (t: Trazo | null) => { ahora.current.tmp = t; setTmp(t); };
  // Las medidas puestas siguen a la pieza desde como estaba al empezar el gesto
  const elsYa = (nuevos: Trazo[]) => { const e = seguir(hist.current.pila[hist.current.i], nuevos); ahora.current.els = e; setEls(e); return e; };
  // El molde cargado viaja en el historial: quitarlo también se puede deshacer
  const fijar = (van: Trazo[], molde: Molde | null = hist.current.bases[hist.current.i]) => {
    const h = hist.current, desde = Math.max(0, h.i - 80), nuevos = elsYa(van);
    h.pila = [...h.pila.slice(desde, h.i + 1), nuevos];
    h.bases = [...h.bases.slice(desde, h.i + 1), molde];
    h.i = h.pila.length - 1;
    setBase(molde);
    setCambios((n) => n + 1);
    pintar((n) => n + 1);
  };
  const armando = herr === "pieza" && tmp?.t === "pieza";
  const paso = (d: number) => {
    const h = hist.current, a = ahora.current;
    // A media pieza, deshacer quita el último punto
    if (d < 0 && a.herr === "pieza" && a.tmp?.t === "pieza") return tmpYa(a.tmp.p.length > 2 ? { ...a.tmp, p: a.tmp.p.slice(0, -2) } : null);
    const i = h.i + d;
    if (i < 0 || i >= h.pila.length) return;
    mira.hito(d < 0 ? "deshacer" : "rehacer");
    // Editando puntos se sigue sobre la misma línea, si todavía existe
    const sigue = a.herr === "puntos" && h.pila[i].some((e) => e.id === a.sel && editable(e));
    h.i = i; elsYa(h.pila[i]); setBase(h.bases[i]); setAviso(null); if (!sigue) { setSel(""); if (a.herr === "puntos") setHerr("mover"); } tmpYa(null); setCalib(null); setPunto(-1); setLadoDe(null); pintar((n) => n + 1);
  };
  const elegir = (h: Herr) => { setBordes([]); setEstante(false); setHerr(h); tmpYa(null); setCalib(null); setAviso(null); setMenu(false); setPunto(-1); setLadoDe(null); };
  const cambiar = (parche: Partial<Trazo>, firme = true) => {
    const a = ahora.current, nuevos = a.els.map((x) => (x.id === a.sel ? { ...x, ...parche } : x));
    if (firme) fijar(nuevos); else elsYa(nuevos);
  };
  /** Cambia lo elegido por otra versión entera: lo que esa versión ya no trae (un ángulo, sus puntos), se va. */
  const cambiarPor = (n: Trazo) => fijar(ahora.current.els.map((x) => (x.id === n.id ? n : x)));
  const asentar = () => { if (ahora.current.els !== hist.current.pila[hist.current.i]) fijar(ahora.current.els); };
  /** La pieza elegida con sus marcas (pinzas, hilo, notas, margen que vino del molde), si lo elegido es una pieza; si no, solo lo elegido. */
  const suGrupo = (x: Trazo): Trazo[] => {
    if (!cerrado(x)) return [x];
    const g = gruposDe(ahora.current.els).grupos.find((q) => q[0].id === x.id || (x.k && q.some((e) => e.id === x.id)));
    // Un bolsillo o un ojal dibujado adentro es un detalle: se mueve y se quita solo, aunque ya esté atado a su pieza
    if (g && g[0].id !== x.id && areaDe(x) < areaDe(g[0]) * 0.5) return [x];
    // Un molde base trae varios contornos por pieza (costura y corte): por cualquiera se agarra la pieza entera. La foto de una prenda copiada va con su pieza
    const foto = x.k ? ahora.current.els.filter((e) => e.t === "foto" && e.k === x.k) : [];
    return [x, ...(g ? g.filter((e) => e.id !== x.id) : []), ...foto];
  };
  const quitar = () => { const a = ahora.current, x = a.els.find((y) => y.id === a.sel); if (x) { const fuera = new Set(suGrupo(x).map((q) => q.id)); fijar(a.els.filter((y) => !fuera.has(y.id))); setSel(""); } };
  const ponerMedida = (ancho: number | null, alto: number | null) => {
    const a = ahora.current, x = a.els.find((y) => y.id === a.sel);
    if (!x) return;
    const n = new Map(grupoAMedida(suGrupo(x), ancho, alto).map((q) => [q.id, q]));
    fijar(a.els.map((y) => n.get(y.id) ?? y));
  };
  const girarEspejo = async (como: "espejo" | "girar") => {
    const a = ahora.current, x = a.els.find((y) => y.id === a.sel);
    if (!x) return;
    const g = suGrupo(x), c = caja({ ...x, m: 0 }), eje: P = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2], n = new Map(g.map((q) => [q.id, { ...transformar(q, como, g.length > 1 ? eje : undefined), p: transformar(q, como, g.length > 1 ? eje : undefined).p.map(r1) }]));
    const fotos = g.filter((q) => q.t === "foto" && q.s);
    if (fotos.length && x.t !== "foto") {
      setTrabajo("ajuste");
      try { const { ajustar } = await import("@/lib/taller/fotos"); for (const q of fotos) n.set(q.id, { ...n.get(q.id)!, s: (await ajustar(q.s!, como === "espejo" ? "voltear" : "girar")).src }); } catch {}
      setTrabajo("");
    }
    fijar(ahora.current.els.map((y) => n.get(y.id) ?? y));
  };
  const hacerEditable = async () => {
    if (!base) return;
    setTrabajo("vector");
    try {
      const { vectorizar } = await import("@/lib/taller/vector"), nuevos = vectorizar(base);
      if (!nuevos.length) setAviso({ error: true, texto: "No pude leer las líneas de ese molde." });
      else { fijar([...ahora.current.els, ...nuevos], null); setHerr("mover"); setAviso({ error: false, texto: `El molde ya es editable: ${gruposDe(nuevos).grupos.length} piezas con sus marcas. Arrastra una pieza y todo lo suyo va con ella. Con Deshacer vuelve a ser imagen.` }); }
    } catch { setAviso({ error: true, texto: "No pude volver editable ese molde." }); }
    setTrabajo("");
  };
  const quitarMolde = () => { fijar(ahora.current.els, null); setAviso({ error: false, texto: "Molde quitado. Con Deshacer vuelve." }); };
  const limpiar = () => { fijar([], null); setSel(""); tmpYa(null); setCalib(null); setAviso({ error: false, texto: "Mesa limpia. Con Deshacer vuelve todo." }); };
  /** Una pieza queda atada a sus marcas: aunque pase por encima de otra, ni las pierde ni se lleva las ajenas. */
  const lazoDe = (g: Trazo[]) => (g.length > 1 ? g[0].k ?? `p${Date.now().toString(36)}${Math.round(Math.random() * 999)}` : undefined);
  const duplicar = () => {
    const a = ahora.current, x = a.els.find((y) => y.id === a.sel);
    if (!x) return;
    const g = suGrupo(x).filter((q) => q.t !== "foto" || q.id === x.id), k = lazoDe(g), suyos = new Set(g.map((q) => q.id)), c = caja({ ...x, m: 0 }), n = g.length > 1 ? copiaEn(g, [(c[0] + c[2]) / 2 + 15, (c[1] + c[3]) / 2 + 15]) : [transformar(x, "copiar")];
    fijar([...(k ? a.els.map((q) => (suyos.has(q.id) ? { ...q, k } : q)) : a.els), ...n]); setSel(n[0].id);
  };
  const cerrarPieza = () => {
    const t = ahora.current.tmp;
    if (!t || t.p.length < 6) return setAviso({ error: true, texto: "Una pieza necesita al menos tres puntos." });
    fijar([...ahora.current.els, t]); tmpYa(null); setSel(t.id); setHerr("mover");
  };

  const enMm = (e: { clientX: number; clientY: number }): P => {
    const r = lienzo.current!.getBoundingClientRect(), v = ahora.current.vista;
    return [(e.clientX - r.left - v.x) / v.k, (e.clientY - r.top - v.y) / v.k];
  };
  const cerca = (m: P, radioPx: number, solo?: (e: Trazo) => boolean): Trazo | null => {
    const a = ahora.current, k = a.vista.k, van = a.els.filter((e) => !solo || solo(e));
    // Un piquete es más chico que el dedo y va montado en un borde: si el toque cae en él, es él y no el borde
    const chicos = van.filter((e) => e.f === "piquete").map((e) => ({ e, d: Math.hypot(medioDe(e)[0] - m[0], medioDe(e)[1] - m[1]) * k })).sort((x, y) => x.d - y.d);
    if (chicos.length && chicos[0].d < Math.min(radioPx, 14)) return chicos[0].e;
    const puesta = puestaBajo(puestasDe(a.els), m, k), suya = van.find((e) => e.id === puesta);
    if (suya) return suya;
    let mejor: Trazo | null = null, min = radioPx / k;
    for (const e of van) { if (e.t === "foto" || esMedida(e)) continue; const d = distancia(e, m); if (d <= min) { min = d; mejor = e; } }
    // Las fotos van al fondo, aunque hayan llegado después: solo se agarran si no hay un trazo encima
    return mejor ?? van.filter((e) => e.t === "foto" && !distancia(e, m)).at(-1) ?? null;
  };
  /** Con el imán, el punto se pega a los extremos de lo dibujado, a un borde o a la cuadrícula de medio centímetro. */
  const pegado = (m: P, menos = ""): P => {
    const a = ahora.current, g = guiado(m, 30);
    if (g !== m) return g;
    if (!a.iman) return m;
    const van = a.els.filter((e) => e.id !== menos && e.t !== "foto" && e.t !== "nota" && e.t !== "sello" && e.t !== "elipse" && !esMedida(e));
    let mejor: P | null = null, min = 14 / a.vista.k;
    for (const e of van) {
      const q = e.t === "trazo" ? [puntos(e)[0], puntos(e).at(-1)!] : e.n ? asasDe(e, 0).map((x) => x.p) : puntos({ ...e, t: "linea" });
      for (const p of e.t === "curva" ? [q[0], q[2]] : q) { const d = Math.hypot(p[0] - m[0], p[1] - m[1]); if (d < min) { min = d; mejor = p; } }
    }
    if (mejor) return mejor;
    min = 10 / a.vista.k;
    for (const e of van) if (!e.f) { const q = puntos(e), x = enLinea(cerrado(e) ? [...q, q[0]] : q, m); if (x.d < min) { min = x.d; mejor = x.p; } }
    const paso = a.vista.k * 5 >= 9 ? 5 : 10;
    return mejor ?? [Math.round(m[0] / paso) * paso, Math.round(m[1] / paso) * paso];
  };
  /** La punta de una medida se pega sola a esquinas, piquetes y bordes: así mide la pieza y no el pulso. */
  const firme = (m: P, a?: P): P => { const g = guiado(m, 30); return g !== m ? g : pegarA(ahora.current.els, m, ahora.current.vista.k, a) ?? pegado(m); };
  const asas = (e: Trazo) => asasDe(e, 30 / vista.k);
  /** Los lados que se pueden medir y corregir ahora: los de una pieza, de esquina a esquina; los de una línea, o los de la pieza que se edita por puntos, tramo a tramo. */
  const ladosVivos = (e: Trazo) => (e.t === "pieza" && ahora.current.herr !== "puntos" ? ladosDe(e) : editable(e) ? tramosDe(e) : []);
  /** El asa de girar sale por arriba; si ahí se sale de la vista y por debajo no, por debajo. */
  const asaAlReves = (e: Trazo, v = ahora.current.vista, t = ahora.current.tam) => { const y = (alReves: boolean) => { const g = asasDeMarca(e, v.k, alReves).giro, X = v.x + g[0] * v.k, Y = v.y + g[1] * v.k; return X > 12 && Y > 12 && X < t[0] - 12 && Y < t[1] - 12; }; return !y(false) && y(true); };
  /** La pieza que tiene el punto adentro (la más pequeña, si hay una sobre otra). */
  const piezaBajo = (m: P): Trazo | undefined => {
    const bajo = ahora.current.els.filter((e) => cerrado(e) && !e.fijo && dentro(puntos(e), m)).sort((a, b) => areaDe(a) - areaDe(b));
    // Un molde base trae costura y corte casi iguales: por dentro se elige la de afuera. Un detalle mucho más pequeño se elige él
    return bajo[0]?.k ? bajo.filter((e) => e.k === bajo[0].k && areaDe(bajo[0]) > areaDe(e) * 0.5).at(-1) : bajo[0];
  };

  const centroVista = (): P => { const a = ahora.current; return [(a.tam[0] / 2 - a.vista.x) / a.vista.k, (a.tam[1] / 2 - a.vista.y) / a.vista.k]; };
  const ponerFoto = async (f: File) => {
    setTrabajo("foto");
    try {
      const { traerFoto } = await import("@/lib/taller/fotos");
      const { src, ancho, alto } = await traerFoto(f), a = ahora.current;
      const w = Math.min((a.tam[0] * 0.7) / a.vista.k, ((a.tam[1] * 0.7) / a.vista.k) * (ancho / alto)), h = (w * alto) / ancho;
      const n: Trazo = { id: nuevoId(), t: "foto", c: "#111111", s: src, p: [(a.tam[0] / 2 - a.vista.x) / a.vista.k - w / 2, (a.tam[1] / 2 - a.vista.y) / a.vista.k - h / 2, w, h].map(r1) };
      fijar([...a.els, n]); setSel(n.id); setHerr("mover"); tmpYa(null);
      setAviso({ error: false, texto: "Foto puesta. Usa «Poner a escala» para que quede a tamaño real." });
    } catch {
      setAviso({ error: true, texto: "No se pudo abrir esa foto. Prueba con una JPG o PNG." });
    }
    setTrabajo("");
  };
  /** La prenda copiada entra a la derecha de lo que ya hay, para no caerle encima, y la mesa se acomoda a ella. */
  const ponerPrenda = (n: Trazo[]) => {
    const a = ahora.current, pieza = n.find((e) => e.t === "pieza")!, c = caja(pieza), otros = [...a.els.map(caja), ...(base ? [[0, 0, base.ancho, base.alto]] : [])], x0 = otros.length ? Math.max(...otros.map((q) => q[2])) + 60 : 0, y0 = otros.length ? Math.min(...otros.map((q) => q[1])) : 0, dx = Math.round(x0 - c[0]), dy = Math.round(y0 - c[1]);
    fijar([...a.els, ...n.map((e) => ({ ...e, p: esCaja(e) ? [e.p[0] + dx, e.p[1] + dy, e.p[2], e.p[3]] : e.p.map((v, i) => r1(v + (i % 2 ? dy : dx))) }))]);
    setSel(pieza.id); setHerr("mover"); tmpYa(null); setCopiando(false);
    const w = c[2] - c[0], h = c[3] - c[1], m = Math.max(w, h) * 0.08;
    // Sin animación: al elegirse sale la barra de la pieza, y el encuadre tiene que volver a calcularse con ella puesta
    encuadrar([x0 - m, y0 - m, w + 2 * m, h + 2 * m], false);
    setAviso({ error: false, texto: `Quedó a tamaño real: ${cm(w)} × ${cm(h)}. Es el contorno ya cosido: ponle margen antes de cortar.` });
    mira.hito("copiar");
  };
  const ponerSello = () => {
    const a = ahora.current, w = 60, h = (w * CAJA_SELLO[3]) / CAJA_SELLO[2], [x, y] = centroVista();
    const n: Trazo = { id: nuevoId(), t: "sello", c: a.color, p: [x - w / 2, y - h / 2, w, h].map(r1) };
    fijar([...a.els, n]); setSel(n.id); setHerr("mover");
  };
  const ponerEtiqueta = () => {
    // La letra sale de 1 cm si se está viendo una pieza grande, para que se lea en la mesa y en el papel
    const a = ahora.current, n: Trazo = { id: nuevoId(), t: "nota", c: a.color, z: a.vista.k < 1.1 ? 10 : 5, s: `DOBLE EME\n${nombre.trim() || "Molde"}\nPieza: \nTalla: \nCortar: 2 en tela`, p: [(a.tam[0] / 2 - a.vista.x) / a.vista.k - 20, (a.tam[1] / 2 - a.vista.y) / a.vista.k].map(r1) };
    fijar([...a.els, n]); setSel(n.id); setHerr("mover");
  };
  const ajusteFoto = async (como: "bn" | "contraste" | "aclarar" | "girar" | "izq" | "der" | "voltear") => {
    const a = ahora.current, e = a.els.find((x) => x.id === a.sel);
    if (!e?.s || e.t !== "foto") return;
    setTrabajo("ajuste");
    try {
      const { ajustar } = await import("@/lib/taller/fotos");
      const { src } = await ajustar(e.s, como), [x, y, w, h] = e.p, cx = x + w / 2, cy = y + h / 2, g = Math.PI / 180;
      const [nw, nh] = como === "girar" ? [h, w] : como === "izq" || como === "der" ? [w * Math.cos(g) + h * Math.sin(g), w * Math.sin(g) + h * Math.cos(g)] : [w, h];
      fijar(ahora.current.els.map((q) => (q.id === e.id ? { ...e, s: src, p: [cx - nw / 2, cy - nh / 2, nw, nh].map(r1) } : q)));
    } catch {
      setAviso({ error: true, texto: "No se pudo ajustar la foto." });
    }
    setTrabajo("");
  };
  const aplicarEscala = () => {
    const a = ahora.current, e = a.els.find((x) => x.id === a.sel), v = Number(real.replace(",", ".")) * 10;
    if (!e || !a.tmp || !calib || !(v > 0)) return setAviso({ error: true, texto: "Escribe cuántos centímetros mide esa línea en la realidad." });
    const f = v / calib, [ox, oy] = a.tmp.p, [x, y, w, h] = e.p;
    fijar(a.els.map((q) => (q.id === e.id ? { ...e, p: [ox + (x - ox) * f, oy + (y - oy) * f, w * f, h * f].map(r1) } : q)));
    tmpYa(null); setCalib(null); setReal(""); setHerr("mover");
    setAviso({ error: false, texto: "La foto quedó a tamaño real. Fíjala y calca encima." });
  };

  useLayoutEffect(() => {
    ahora.current = { els, vista, herr, color, guion, grosor, iman, sel, tmp, tam };
    pegar.current = ponerFoto;
    medidasRef.current = medidas;
    sucioRef.current = !practica && cambios !== guardadoEn;
    mira.poner({ els, i: hist.current.i, pila: hist.current.pila, sel, herr, tmp, iman, nombre, base: Boolean(base), vista, tam, bordes, calib, menu, tallas, medidas, ayuda, punto, lado: ladoDe && ladoDe.id === sel ? ladoDe.i : -1 });
    teclas.current = (e) => {
      if (escrito(e.target) || corte || ficha || papel || copiando) return;
      const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && k === "z") { e.preventDefault(); paso(e.shiftKey ? 1 : -1); }
      else if (ctrl && k === "y") { e.preventDefault(); paso(1); }
      else if (ctrl && k === "s") { e.preventDefault(); guardarDibujo(); }
      else if (ctrl && k === "d") { e.preventDefault(); duplicar(); }
      else if (k === "delete" || k === "backspace") { if (sel) { e.preventDefault(); if (herr === "puntos") quitarElPunto(); else quitar(); } }
      else if (k === "escape") { tmpYa(null); setCalib(null); setMenu(false); if (herr === "puntos") elegir("mover"); else setSel(""); }
      else if (k === "enter" && armando) cerrarPieza();
    };
  });

  /** Un piquete nuevo, a escuadra con el borde que quede cerca de m. */
  const piqueteEn = (m: P): Trazo | null => {
    const a = ahora.current, x = a.els.filter((q) => q.t !== "foto" && q.t !== "nota" && q.t !== "sello" && !q.f).map((q) => ({ q, d: distancia({ ...q, m: 0 }, m) })).sort((u, v) => u.d - v.d)[0];
    if (!x || x.d > 44 / a.vista.k) return null;
    const { p, n } = alTrazo(x.q, m);
    return { id: a.tmp?.id ?? nuevoId(), t: "linea", f: "piquete", c: a.color, ...(a.grosor !== 2 ? { w: a.grosor } : {}), p: [p[0] - n[0] * 3, p[1] - n[1] * 3, p[0] + n[0] * 3, p[1] + n[1] * 3].map(r1) };
  };

  const abajo = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesto.current, a = ahora.current;
    cancelAnimationFrame(viaje.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    // El primer dedo de un gesto siempre empieza de cero: si el sistema se tragó el final del anterior, no queda un dedo fantasma
    if (e.isPrimary) g.dedos.clear();
    g.dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (e.pointerType === "pen") g.lapizVisto = true;
    mira.poner({ quieto: false, tactil: e.pointerType !== "mouse" });
    if (g.dedos.size === 1) { g.toque = { n: 1, t: Date.now(), quieto: true }; g.ini = [e.clientX, e.clientY]; } else g.toque.n = Math.max(g.toque.n, g.dedos.size);
    setMenu(false);
    if (g.dedos.size === 2) {
      const [p, q] = [...g.dedos.values()];
      // Lo que el primer dedo alcanzó a rayar o mover no cuenta. Y si ya venía arrastrando, soltar rápido no es el toque de deshacer
      if (Math.hypot(p[0] - g.ini[0], p[1] - g.ini[1]) > 12) g.toque.quieto = false;
      if (["mover", "borrar", "curvar", "girar", "tamano", "nodo", "tramo"].includes(g.modo)) { elsYa(hist.current.pila[hist.current.i]); setGirando(null); }
      if (!(a.herr === "pieza" && a.tmp?.t === "pieza") && a.herr !== "calibrar") tmpYa(null);
      Object.assign(g, { modo: "pinza", dist0: Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, ini: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], vista0: a.vista });
      return;
    }
    if (g.dedos.size > 2) return;
    // Si estaba escribiendo una medida, tocar la mesa solo la aplica: ni dibuja ni suelta lo elegido
    if (escrito(document.activeElement)) { (document.activeElement as HTMLElement).blur(); g.modo = ""; return; }
    const libre = enMm(e), m = pegado(libre);
    g.vista0 = a.vista;
    // Con lápiz en la mano, el dedo solo mueve la mesa: así la palma no raya
    if (a.herr === "mano" || e.button === 1 || (e.pointerType === "touch" && g.lapizVisto)) { g.modo = "pan"; return; }
    const nuevo = (t: Trazo["t"], p: number[]): Trazo => ({ id: nuevoId(), t, p, c: a.color, ...(a.guion ? { g: true } : {}), ...(a.grosor !== 2 ? { w: a.grosor } : {}) });
    const elegido = a.els.find((x) => x.id === a.sel);
    setCalib(null);
    if (a.herr === "lapiz") { g.modo = "dibujo"; g.crudo = [libre]; tmpYa(nuevo("trazo", [...libre])); setSel(""); }
    else if (a.herr === "medir") { const p = firme(libre); g.modo = "medida"; g.crudo = [libre]; tmpYa({ id: nuevoId(), t: "linea", f: "medida", c: ROJO_MEDIDA, p: [...p, ...p] }); }
    else if (a.herr === "linea" || a.herr === "curva" || a.herr === "hilo" || a.herr === "calibrar") {
      if (a.herr === "curva" && elegido?.t === "curva" && Math.hypot(elegido.p[2] - libre[0], elegido.p[3] - libre[1]) < 22 / a.vista.k) { g.modo = "mover"; g.asa = 1; g.antes = elegido; g.crudo = [libre]; return; }
      const p = a.herr === "calibrar" ? guiado(libre, 22) : m;
      g.modo = "recta";
      tmpYa({ ...nuevo("linea", [...p, ...p]), ...(a.herr === "calibrar" ? { c: "#ee1c25", g: true, w: 2 } : {}), ...(a.herr === "hilo" ? { f: "hilo" as const, g: undefined } : {}) });
      if (a.herr !== "calibrar") setSel("");
    } else if (a.herr === "rect" || a.herr === "elipse" || a.herr === "recortar") {
      const p = a.herr === "recortar" ? libre : m;
      g.modo = "caja"; g.crudo = [p];
      tmpYa(a.herr === "elipse" ? nuevo("elipse", [...p, 0, 0]) : { ...nuevo("pieza", [...p, ...p, ...p, ...p]), ...(a.herr === "recortar" ? { c: "#ee1c25", g: true, w: 2 } : {}) });
      if (a.herr !== "recortar") setSel("");
    } else if (a.herr === "pieza") {
      g.modo = "";
      if (a.tmp?.t !== "pieza") { tmpYa(nuevo("pieza", [...m])); setSel(""); }
      else if (a.tmp.p.length >= 6 && Math.hypot(a.tmp.p[0] - libre[0], a.tmp.p[1] - libre[1]) < 20 / a.vista.k) cerrarPieza();
      else tmpYa({ ...a.tmp, p: [...a.tmp.p, ...m] });
    } else if (a.herr === "casar") {
      g.modo = "";
      const x = cerca(libre, 24, (q) => q.t !== "foto" && q.t !== "nota" && q.t !== "sello" && !q.f);
      if (!x) return setAviso({ error: true, texto: "Toca sobre un borde." });
      const b = bordeEn(x, libre);
      setAviso(null); setSel(""); setBordes((v) => (v.length >= 2 ? [b] : [...v, b]));
    } else if (a.herr === "piquete") {
      // Si toca uno que ya está, lo corre; si no, sale uno nuevo que se desliza por el borde hasta que levante el dedo
      const ya = cerca(libre, 14, (q) => q.f === "piquete");
      if (ya) { setSel(ya.id); g.modo = "mover"; g.asa = -1; g.medida = -1; g.antes = ya; g.crudo = [libre]; g.junto = []; g.lazo = undefined; return; }
      const b = bordeCerca(a.els, libre, 26 / a.vista.k);
      g.modo = "";
      if (!b) return setAviso({ error: true, texto: "Toca sobre un borde para marcar el piquete." });
      setAviso(null); setSel("");
      g.modo = "piquete"; tmpYa(piqueteEn(guiado(libre, 30))!);
    } else if (a.herr === "nota") {
      g.modo = "";
      const n = { ...nuevo("nota", libre.map(r1)), s: "Nota" };
      fijar([...a.els, n]); setSel(n.id); setHerr("mover");
      // El foco se pide al soltar: al tocar, el navegador todavía se lo lleva a la mesa
      window.addEventListener("pointerup", () => setTimeout(() => document.getElementById("d-nota")?.focus(), 30), { once: true });
    } else if (a.herr === "borrar") { g.modo = "borrar"; const x = cerca(libre, 16, (q) => !q.fijo); if (x) elsYa(sin(a.els, x)); }
    else if (a.herr === "curvar") {
      if (!elegido || elegido.t !== "pieza") return setHerr("mover");
      if (distancia(elegido, libre) > 30 / a.vista.k) { g.modo = ""; return setAviso({ error: true, texto: "Empieza a arrastrar sobre un lado de la pieza elegida." }); }
      const b = bordeEn(elegido, libre);
      g.modo = "curvar"; g.antes = elegido; lado.current = { ini: b.ini, fin: b.fin };
    }
    else if (a.herr === "puntos") {
      const h = elegido && leer(elegido);
      if (!h) return setHerr("mover");
      g.antes = elegido!; g.hebra = h; g.crudo = [libre]; setAviso(null);
      g.nodo = nodoBajo(h, libre, 22 / a.vista.k); g.medida = medidaBajo(tramosDe(elegido!), libre, a.vista.k);
      g.modo = g.nodo >= 0 ? "nodo" : sobre(h, libre).d < 24 / a.vista.k || g.medida >= 0 ? "tramo" : "pan";
    }
    else if (a.herr === "desdoblar" || a.herr === "pinza" || a.herr === "vuelo") {
      g.modo = "";
      if (!elegido || elegido.t !== "pieza") return setHerr("mover");
      if (distancia(elegido, libre) > 30 / a.vista.k) return setAviso({ error: true, texto: "Toca sobre un lado de la pieza elegida." });
      const md = medidasRef.current;
      if (a.herr === "pinza") fijar([...a.els, ...pinza(elegido, guiado(libre, 30), md.pa, md.pl)]);
      else {
        if (a.herr === "desdoblar") fijar(a.els.map((x) => (x.id === elegido.id ? desdoblar(elegido, libre) : x)));
        else {
          const v = darVuelo(elegido, libre, md.vuelo);
          if (!v) return setAviso({ error: true, texto: "Esa pieza es muy pequeña para abrirla." });
          // Lo que la pieza tiene adentro (pinzas, hilo, notas) se abre con ella
          const suyos = new Set(gruposDe(a.els).grupos.find((q) => q[0].id === elegido.id)?.map((q) => q.id));
          fijar(a.els.map((x) => (x.id === elegido.id ? v.pieza : suyos.has(x.id) && x.t === "sello" ? ponerEn(x, v.mapa(centroDe(x))) : suyos.has(x.id) && !esCaja(x) ? { ...x, p: puntos({ ...x, t: x.t === "nota" ? "linea" : x.t === "curva" ? "linea" : x.t }).flatMap((q) => v.mapa(q)).map(r1) } : x)));
        }
      }
      setHerr("mover"); setAviso(null);
    }
    else if (a.herr === "mover") {
      if (elegido && esMarca(elegido)) {
        const alReves = asaAlReves(elegido), q = asasDeMarca(elegido, a.vista.k, alReves), [u, v] = [q.giro, q.tam].map((p) => Math.hypot(p[0] - libre[0], p[1] - libre[1]) * a.vista.k);
        if (Math.min(u, v) < 22) { g.antes = elegido; g.crudo = [libre]; g.alReves = alReves; g.modo = u <= v ? "girar" : "tamano"; if (u <= v) setGirando({ alReves }); return; }
      }
      let asa = -1;
      if (elegido && !elegido.fijo) asas(elegido).forEach(({ i, p }) => { if (Math.hypot(p[0] - libre[0], p[1] - libre[1]) < 22 / a.vista.k) asa = i; });
      // Se agarra lo que esté bajo el dedo; dentro de la pieza ya elegida, también ella
      // Una medida puede quedar encima de un punto: si solo toca, es la medida; si arrastra, es el punto
      g.medida = elegido && !elegido.fijo ? medidaBajo(ladosVivos(elegido), libre, a.vista.k) : -1;
      let x = asa >= 0 || g.medida >= 0 ? elegido! : cerca(libre, 18);
      if ((!x || x.t === "foto") && elegido && piezaBajo(libre)?.id === elegido.id) x = elegido;
      if (x?.t === "foto" && piezaBajo(libre)) x = null;
      if (x) setSel(x.id);
      // La medida de un lado no se arrastra: vive en su lado
      if (x && esMedida(x) && x.p.length === 2) { g.modo = ""; return; }
      // Al arrastrar una pieza entera, sus marcas van con ella
      if (x && !x.fijo) { g.modo = "mover"; g.asa = asa; g.antes = x; g.hebra = x.n ? leer(x) : null; if (g.hebra && asa >= 0) g.asa = nodoBajo(g.hebra, [x.p[asa * 2], x.p[asa * 2 + 1]], 0.3); g.crudo = [libre]; const suyo = asa < 0 ? suGrupo(x) : [x]; g.junto = suyo.slice(1); g.lazo = lazoDe(suyo); } else g.modo = "pan";
    }
  };

  const mueve = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesto.current, a = ahora.current;
    if (!g.dedos.has(e.pointerId)) return;
    g.dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (g.modo === "pinza" && g.dedos.size >= 2) {
      const [p, q] = [...g.dedos.values()], c: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r = lienzo.current!.getBoundingClientRect();
      if (Math.hypot(c[0] - g.ini[0], c[1] - g.ini[1]) > 12 || Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - g.dist0) > 14) g.toque.quieto = false;
      if (g.toque.quieto) return;
      const k = Math.min(12, Math.max(0.08, (g.vista0.k * Math.hypot(p[0] - q[0], p[1] - q[1])) / g.dist0)), ox = g.ini[0] - r.left, oy = g.ini[1] - r.top;
      setVista({ k, x: c[0] - r.left - ((ox - g.vista0.x) / g.vista0.k) * k, y: c[1] - r.top - ((oy - g.vista0.y) / g.vista0.k) * k });
      return;
    }
    const libre = enMm(e);
    if (g.modo === "pan") setVista({ ...g.vista0, x: g.vista0.x + e.clientX - g.ini[0], y: g.vista0.y + e.clientY - g.ini[1] });
    else if (g.modo === "dibujo" && a.tmp) {
      const varios = e.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const ev of varios.length ? varios : [e.nativeEvent]) { const q = enMm(ev), u = g.crudo[g.crudo.length - 1]; if (Math.hypot(q[0] - u[0], q[1] - u[1]) > 1.5 / a.vista.k) g.crudo.push(q); }
      tmpYa({ ...a.tmp, p: g.crudo.flat() });
    } else if (g.modo === "recta" && a.tmp) {
      const [x0, y0] = a.tmp.p;
      let [x, y] = a.herr === "calibrar" ? guiado(libre, 22) : pegado(libre);
      // Se endereza sola cuando casi va a plomo o a nivel
      if (Math.abs(x - x0) < Math.abs(y - y0) * 0.035) x = x0;
      if (Math.abs(y - y0) < Math.abs(x - x0) * 0.035) y = y0;
      tmpYa({ ...a.tmp, p: [x0, y0, x, y] });
    } else if (g.modo === "medida" && a.tmp) {
      const [x0, y0] = a.tmp.p;
      tmpYa({ ...a.tmp, p: [x0, y0, ...firme(libre, [x0, y0])] });
    } else if (g.modo === "piquete" && a.tmp) { const n = piqueteEn(guiado(libre, 30)); if (n) tmpYa(n); }
    else if (g.modo === "caja" && a.tmp) {
      const [x0, y0] = g.crudo[0], [x, y] = a.herr === "recortar" ? libre : pegado(libre);
      tmpYa({ ...a.tmp, p: a.tmp.t === "elipse" ? [Math.min(x0, x), Math.min(y0, y), Math.abs(x - x0), Math.abs(y - y0)] : [x0, y0, x, y0, x, y, x0, y] });
    } else if (g.modo === "borrar") { const x = cerca(libre, 16, (q) => !q.fijo); if (x) elsYa(sin(a.els, x)); }
    else if (g.modo === "curvar" && g.antes) { const o = g.antes, n = curvarLado(o, lado.current, guiado(libre, 28)); elsYa(a.els.map((x) => (x.id === o.id ? n : x))); }
    else if ((g.modo === "girar" || g.modo === "tamano") && g.antes) {
      const o = g.antes, n = g.modo === "girar" ? girarA(o, giroHacia(o, libre, g.alReves, o.f === "piquete" ? bordeCerca(hist.current.pila[hist.current.i], medioDe(o), 2)?.a ?? null : null)) : conTamano(o, tamanoHacia(o, g.crudo[0], libre));
      elsYa(a.els.map((x) => (x.id === o.id ? n : x)));
    } else if ((g.modo === "nodo" || g.modo === "tramo") && g.antes && g.hebra) {
      // Un temblor no es un arrastre
      const o = g.antes, dx = libre[0] - g.crudo[0][0], dy = libre[1] - g.crudo[0][1];
      if (g.crudo.length < 2 && Math.hypot(dx, dy) * a.vista.k < 7) return;
      if (g.crudo.length < 2) {
        g.crudo.push(libre);
        // Arrastrar la línea la curva: el punto que se va con el dedo nace donde la agarró
        if (g.modo === "tramo") { const t = agarrar(g.hebra, g.crudo[0]); if (!t) { g.modo = "pan"; return; } g.hebra = t.h; g.nodo = t.j; }
        setPunto(g.nodo); setLadoDe(null);
      }
      const de = g.hebra.nodos[g.nodo].p, m = pegado([de[0] + dx, de[1] + dy], o.id), n = escribir(o, mover(g.hebra, g.nodo, m));
      elsYa(a.els.map((x) => (x.id === o.id ? n : x)));
    } else if (g.modo === "mover" && g.antes?.f === "piquete" && !g.junto.length) {
      const o = g.antes, c = medioDe(o), n = deslizar(o, guiado([c[0] + libre[0] - g.crudo[0][0], c[1] + libre[1] - g.crudo[0][1]], 26), a.els, a.vista.k);
      elsYa(a.els.map((x) => (x.id === o.id ? n : x)));
    } else if (g.modo === "mover" && g.antes && g.asa >= 0 && g.hebra) {
      const o = g.antes, n = escribir(o, mover(g.hebra, g.asa, pegado(libre, o.id)));
      elsYa(a.els.map((x) => (x.id === o.id ? n : x)));
    } else if (g.modo === "mover" && g.antes) {
      const o = g.antes, dx = libre[0] - g.crudo[0][0], dy = libre[1] - g.crudo[0][1];
      let p: number[];
      if (esCaja(o)) {
        if (g.asa < 0) p = [o.p[0] + dx, o.p[1] + dy, o.p[2], o.p[3]];
        else { const w = Math.max(4, libre[0] - o.p[0]); p = [o.p[0], o.p[1], w, o.t === "foto" ? (w * o.p[3]) / o.p[2] : Math.max(4, libre[1] - o.p[1])]; }
      } else if (g.asa >= 0) { const m = esMedida(o) ? firme(libre, g.asa ? [o.p[0], o.p[1]] : [o.p[2], o.p[3]]) : pegado(libre, o.id); p = o.p.map((n, i) => (Math.floor(i / 2) === g.asa ? m[i % 2] : n)); }
      else p = o.p.map((n, i) => n + (i % 2 ? dy : dx));
      const lazo = g.lazo ? { k: g.lazo } : {}, con = g.asa < 0 ? new Map(g.junto.map((q) => [q.id, { ...q, ...lazo, p: esCaja(q) ? [q.p[0] + dx, q.p[1] + dy, q.p[2], q.p[3]] : q.p.map((n, i) => n + (i % 2 ? dy : dx)) }])) : null;
      elsYa(a.els.map((x) => (x.id === o.id ? { ...o, ...lazo, p } : con?.get(x.id) ?? x)));
    }
  };

  /** Abre abajo la casilla para escribir la medida exacta de un lado o de un tramo. */
  const pedirMedida = (x: Trazo, i: number) => {
    setPunto(-1);
    setLadoDe({ id: x.id, i, crece: x.t === "pieza" && ahora.current.herr !== "puntos" ? creceDe(x, i) : crecePara(x, i, ahora.current.els), aparte: false });
    window.setTimeout(() => (document.querySelector('[data-guia="lado"]') as HTMLInputElement | null)?.focus(), 40);
  };
  /** Cambia los puntos de lo elegido, y queda para deshacer. */
  const conHebra = (f: (h: Hebra) => Hebra, queda = -1) => { const a = ahora.current, x = a.els.find((q) => q.id === a.sel), h = x && leer(x); if (x && h) { fijar(a.els.map((q) => (q.id === x.id ? escribir(x, f(h)) : q))); setPunto(queda); } };
  const quitarElPunto = () => {
    const a = ahora.current, x = a.els.find((q) => q.id === a.sel), h = x && leer(x);
    if (!h || punto < 0 || !h.nodos[punto]) return;
    if (!sePuedeQuitar(h)) return setAviso({ error: true, texto: h.cerrada ? "Una pieza necesita al menos tres puntos." : "Una línea necesita dos puntos. Para quitarla toda, toca Listo y luego Quitar." });
    conHebra((q) => quitarNodo(q, punto));
  };
  const unirLineas = () => {
    const a = ahora.current, x = a.els.find((q) => q.id === a.sel);
    if (!x) return;
    const { union, fuera } = unir(x, a.els), n = tramos(leer(union)!).length;
    fijar(a.els.flatMap((q) => (q.id === x.id ? [union] : fuera.has(q.id) ? [] : [q])));
    setAviso({ error: false, texto: union.t === "pieza" ? "Cerró: ya es una pieza. Puedes ponerle margen y mandarla al plano de corte." : `Quedó una sola línea de ${n} tramos.` });
  };

  const arriba = (e: React.PointerEvent<SVGSVGElement>) => {
    soltar(e);
    // La guía revisa cuando la mano ya se levantó y la mesa alcanzó a pintar
    setTimeout(() => { if (!gesto.current.dedos.size) mira.poner({ quieto: true }); }, 40);
  };
  const soltar = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesto.current, a = ahora.current;
    g.dedos.delete(e.pointerId);
    const modo = g.modo;
    if (g.toque.n >= 2) {
      // Tras una pinza, el dedo que queda no dibuja. Toque corto con dos dedos deshace; con tres, rehace
      g.modo = g.dedos.size ? "espera" : "";
      if (!g.dedos.size && g.toque.quieto && Date.now() - g.toque.t < 450) paso(g.toque.n === 2 ? -1 : 1);
      return;
    }
    g.modo = "";
    if (modo === "pan" && e.pointerType === "touch" && g.lapizVisto && a.herr !== "mover" && a.herr !== "mano" && Math.hypot(e.clientX - g.ini[0], e.clientY - g.ini[1]) < 8) return setAviso({ error: false, texto: "Mientras uses el lápiz, los dedos solo mueven la mesa. Tócalo con el lápiz." });
    if (modo === "pan" && a.herr === "puntos" && e.button !== 1 && Math.hypot(e.clientX - g.ini[0], e.clientY - g.ini[1]) < 8) {
      const x = cerca(enMm(e), 18, editable);
      setPunto(-1); setLadoDe(null);
      return void (x && setSel(x.id));
    }
    // Un toque corto con Mover: elige la pieza que tenga ese punto adentro, o suelta lo elegido. Arrastrar solo corre la mesa
    if (modo === "pan" && a.herr === "mover" && e.button !== 1 && Math.hypot(e.clientX - g.ini[0], e.clientY - g.ini[1]) < 8) {
      const libre = enMm(e), fija = cerca(libre, 18);
      return setSel(piezaBajo(libre)?.id ?? fija?.id ?? "");
    }
    if (modo === "dibujo" && a.tmp) {
      const q = simplificar(g.crudo, 0.35);
      if (q.length > 1 && largo({ ...a.tmp, p: q.flat() }) > 1) fijar([...a.els, { ...a.tmp, p: q.flat().map(r1) }]);
      tmpYa(null);
    } else if (modo === "recta" && a.tmp) {
      const [x0, y0, x1, y1] = a.tmp.p, l = Math.hypot(x1 - x0, y1 - y0);
      if (a.herr === "calibrar") { if (l > 3) setCalib(l); else tmpYa(null); return; }
      if (l > 1.5) {
        const n: Trazo = { ...a.tmp, p: (a.herr === "curva" ? [x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1] : a.tmp.p).map(r1), t: a.herr === "curva" ? "curva" : "linea" };
        fijar([...a.els, n]);
        setSel(n.id);
      }
      tmpYa(null);
    } else if (modo === "medida" && a.tmp) {
      const m = enMm(e), [x0, y0, x1, y1] = a.tmp.p;
      let n: Trazo = { ...a.tmp, p: a.tmp.p.map(r1) };
      tmpYa(null);
      if (Math.hypot(e.clientX - g.ini[0], e.clientY - g.ini[1]) < 8) {
        // Un toque: si cae en una medida, la elige; si cae en un lado, deja puesta la de ese lado, siguiendo su curva
        const van = puestasDe(a.els), ya = puestaBajo(van, m, a.vista.k), x = ladoEn(a.els, m, 22 / a.vista.k), misma = x && van.find((p) => p.de === x.e.id && Math.hypot(p.l.c[0] - x.l.c[0], p.l.c[1] - x.l.c[1]) < 1);
        if (ya || misma) return setSel(ya || misma!.id);
        if (!x) return setAviso({ error: true, texto: "Arrastra de un punto a otro, o toca un lado para dejar puesta su medida." });
        n = { ...n, p: x.l.c.map(r1) };
      } else if (Math.hypot(x1 - x0, y1 - y0) < 3) return;
      setAviso(null); fijar([...a.els, n]); setSel(n.id);
    } else if (modo === "piquete" && a.tmp) { const n = a.tmp; tmpYa(null); fijar([...a.els, n]); setSel(n.id); }
    else if (modo === "girar" || modo === "tamano") { setGirando(null); asentar(); }
    else if (modo === "nodo" || modo === "tramo") {
      if (g.crudo.length > 1) return asentar();
      const o = g.antes!, h = g.hebra!, m = enMm(e), enPunto = g.nodo >= 0 ? Math.hypot(h.nodos[g.nodo].p[0] - m[0], h.nodos[g.nodo].p[1] - m[1]) * a.vista.k : 99;
      // Sin arrastrar: sobre una medida, se escribe la exacta; sobre un punto, se elige; sobre la línea, nace uno nuevo
      // El número va pegado a su línea: si toca la línea misma, lo que quiere es un punto
      if (g.medida >= 0 && enPunto > 13 && sobre(h, m).d * a.vista.k > 5) return pedirMedida(o, g.medida);
      setLadoDe(null);
      if (g.nodo >= 0) return setPunto(g.nodo);
      const n = agregar(h, m);
      if (!n) return;
      fijar(a.els.map((x) => (x.id === o.id ? escribir(o, n.h) : x))); setPunto(n.j);
    } else if (modo === "caja" && a.tmp) {
      const t = a.tmp, c = caja(t), foto = a.els.find((x) => x.id === a.sel);
      tmpYa(null);
      if (c[2] - c[0] < 3 || c[3] - c[1] < 3) return;
      if (a.herr !== "recortar") { const n = { ...t, p: t.p.map(r1) }; fijar([...a.els, n]); setSel(n.id); return; }
      if (!foto?.s || foto.t !== "foto") return;
      const [x, y, w, h] = foto.p, x0 = Math.max(x, c[0]), y0 = Math.max(y, c[1]), x1 = Math.min(x + w, c[2]), y1 = Math.min(y + h, c[3]);
      setHerr("mover");
      if (x1 - x0 < 3 || y1 - y0 < 3) return setAviso({ error: true, texto: "El recuadro quedó por fuera de la foto." });
      setTrabajo("ajuste");
      import("@/lib/taller/fotos")
        .then(({ recortar }) => recortar(foto.s!, (x0 - x) / w, (y0 - y) / h, (x1 - x) / w, (y1 - y) / h))
        .then((s) => fijar(ahora.current.els.map((q) => (q.id === foto.id ? { ...foto, s, p: [x0, y0, x1 - x0, y1 - y0].map(r1) } : q))))
        .catch(() => setAviso({ error: true, texto: "No se pudo recortar la foto." }))
        .finally(() => setTrabajo(""));
    } else if (modo === "curvar") { asentar(); setHerr("mover"); setAviso(null); }
    else if (modo === "mover" || modo === "borrar") {
      // Una marca que ella saca de su pieza queda suelta; si cae en otra, desde ahí es de esa
      const x = modo === "mover" && g.antes ? a.els.find((q) => q.id === g.antes!.id) : undefined;
      // Un toque sobre una medida, sin arrastrar: se escribe la exacta abajo
      if (x && g.medida >= 0 && Math.hypot(e.clientX - g.ini[0], e.clientY - g.ini[1]) < 8) {
        elsYa(hist.current.pila[hist.current.i]);
        return pedirMedida(g.antes!, g.medida);
      }
      if (x && g.asa < 0 && Math.hypot(x.p[0] - g.antes!.p[0], x.p[1] - g.antes!.p[1]) * a.vista.k > 8) mira.hito("mover");
      if (x?.k && !cerrado(x) && !g.junto.length) {
        const pieza = gruposDe(a.els).grupos.find((q) => q[0].k === x.k)?.[0], c = caja({ ...x, m: 0 });
        const centro: P = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2];
        if (pieza && !dentro(puntos(pieza), centro) && !(x.f === "piquete" && distancia({ ...pieza, m: 0 }, centro) < 2)) elsYa(a.els.map((q) => { if (q.id !== x.id) return q; const { k: _k, ...libre } = q; void _k; return libre; }));
      }
      asentar();
    }
  };

  const guardarDibujo = async () => {
    const limpio = nombre.trim().slice(0, 40) || "Dibujo", hasta = cambios;
    let elementos = els;
    const armar = (): Dibujo => ({ nombre: limpio, elementos, base, ...(fichaD ? { ficha: fichaD } : {}) });
    // Si las fotos pesan demasiado, se aligeran solas hasta que quepa
    for (let i = 0; i < 5 && JSON.stringify(armar()).length > 3_600_000 && elementos.some((e) => e.t === "foto"); i++) {
      setTrabajo("ajuste"); setAviso({ error: false, texto: "Aligerando las fotos para poder guardar…" });
      try { const { aligerar } = await import("@/lib/taller/fotos"); elementos = await Promise.all(elementos.map(async (e) => (e.t === "foto" && e.s ? { ...e, s: await aligerar(e.s) } : e))); } catch { break; }
    }
    setTrabajo("");
    if (elementos !== els) fijar(elementos);
    const dibujo = armar();
    if (JSON.stringify(dibujo).length > 3_600_000) return setAviso({ error: true, texto: "El dibujo pesa demasiado para guardarlo, aun con las fotos aligeradas: quita una foto. Mientras tanto puedes exportarlo." });
    const nuevo = { ...doc, dibujos: [{ id, nombre: limpio, fecha: new Date().toISOString() }, ...doc.dibujos.filter((x) => x.id !== id)] };
    if (!nube) try { localStorage.setItem(`doble-eme:mesa:${id}`, JSON.stringify(dibujo)); } catch { return setAviso({ error: true, texto: "Este navegador no dejó guardar el dibujo." }); }
    guardar(nuevo, `Guardado «${limpio}».`, (d) => guardarMesa(id, dibujo, d), () => { mira.hito("guardar"); setGuardadoEn(hasta + (elementos !== els ? 1 : 0)); try { localStorage.removeItem(llaveBorrador); } catch {} });
  };
  const aBiblioteca = () => {
    const g = gruposDe(els).grupos.find((x) => x.some((e) => e.id === sel));
    if (!g) return setAviso({ error: true, texto: "Elige una pieza cerrada para guardarla." });
    const n = window.prompt("¿Cómo se llama esta pieza? (cuello, bolsillo, puño…)", "")?.trim().slice(0, 40);
    if (!n) return;
    guardar({ ...doc, biblioteca: [{ id: nuevoId(), nombre: n, els: g }, ...(doc.biblioteca ?? [])].slice(0, 60) }, `«${n}» quedó en tu biblioteca.`);
  };
  const deBiblioteca = (b: { els: Trazo[] }) => { setAviso(null); const c = copiaEn(b.els, centroVista()); fijar([...ahora.current.els, ...c]); setSel(c[0].id); setHerr("mover"); setEstante(false); };
  const abrirCorte = () => {
    // Cada pieza cerrada va aparte, con lo que tiene adentro; el molde cargado y los trazos sueltos se leen juntos. Las fotos de calco no son piezas
    const { piezas, sueltos } = porPiezas(els), resto = componer(nombre.trim() || "Dibujo", base, sueltos);
    const fuentes = [...(resto ? [{ molde: resto, sola: false }] : []), ...piezas.map((molde) => ({ molde, sola: true }))];
    if (!fuentes.length) return setAviso({ error: true, texto: "Para el plano de corte hace falta un molde cargado o piezas dibujadas." });
    setMenu(false); setAyuda(false); setCorte(fuentes);
  };
  /** Las medidas puestas sobre el dibujo entero, con la letra a una parte de su ancho: en una imagen se tienen que poder leer sin acercarse. */
  const conPuestas = (parte: number) => (ancho: number) => puestasSvg(puestasDe(els), Math.max(5, ancho / parte));
  const exportar = async (formato: "papel" | "png" | "svg") => {
    const titulo = nombre.trim() || "Dibujo", m = componer(titulo, base, els, `Doble Eme · ${titulo}`, conPuestas(formato === "svg" ? 200 : 60));
    setMenu(false);
    if (!m) return setAviso({ error: true, texto: "Todavía no hay nada dibujado." });
    if (formato === "papel") { setAyuda(false); return setPapel(true); }
    setTrabajo("exportar");
    try {
      const { bajar, bajarPng } = await import("@/lib/taller/fotos");
      if (formato === "png") await bajarPng(m.svg, m.ancho, m.alto, titulo);
      else bajar(new Blob([m.svg.replace(/<svg([^>]*?)\swidth="([\d.]+)"\sheight="([\d.]+)"/, '<svg$1 width="$2mm" height="$3mm"')], { type: "image/svg+xml" }), `${titulo}.svg`);
      setAviso({ error: false, texto: "Listo, revisa tus descargas." });
    } catch {
      setAviso({ error: true, texto: "No se pudo exportar. Intenta de nuevo." });
    }
    setTrabajo("");
  };

  const vacia = !base && els.length === 0 && !tmp;
  // Con «Medidas» se ven las de todas las piezas; si no, las de la que está elegida
  const quietos = useDeferredValue(els), medidasVista = useMemo(() => (cotas ? medirPiezas(quietos, false) : []), [cotas, quietos]);
  const enModo = MODOS.includes(herr);
  const sucio = cambios !== guardadoEn;
  const elegido = els.find((x) => x.id === sel), medido = tmp ?? (elegido && elegido.t !== "nota" && elegido.t !== "foto" && elegido.t !== "sello" && elegido.f !== "piquete" && !esMedida(elegido) ? elegido : null);
  const conLugar = elegido || armando || calib || enModo, paso10 = vista.k > 0.5, r = 9 / vista.k, h = hist.current, lineal = elegido && !esCaja(elegido) && elegido.t !== "nota" && !esMedida(elegido);
  // Editar puntos: lo que se ve y lo que está elegido. Por fuera de ahí, una línea también muestra lo que mide cada tramo
  const editando = herr === "puntos", hebra = elegido && (editando || elegido.t !== "pieza") ? leer(elegido) : null, elPunto = editando && hebra ? hebra.nodos[punto] ?? null : null, esPunta = Boolean(hebra) && !hebra!.cerrada && (punto === 0 || punto === hebra!.nodos.length - 1);
  const marca = elegido && herr === "mover" && esMarca(elegido) ? asasDeMarca(elegido, vista.k, girando?.alReves ?? asaAlReves(elegido, vista, tam)) : null;
  const puestas = useMemo(() => puestasDe(els), [els]), laPuesta = elegido && esMedida(elegido) ? puestas.find((p) => p.id === elegido.id) : undefined;
  const medida = medido && (cerrado(medido) && !armando ? `Contorno: ${cm(largo(medido))} · Área: ${(areaDe(medido) / 100).toFixed(0)} cm²${herr === "mover" && medido.t === "pieza" ? ". Toca una medida para escribir la exacta." : ""}` : `Largo: ${cm(largo(armando ? { ...medido, t: "linea" } : medido))}`);
  const casado = bordes.length === 2 ? (() => { const [a, b] = bordes, d = Math.abs(a.l - b.l), corto = Math.min(a.l, b.l) || 1; return `Rojo: ${cm(a.l)} · Azul: ${cm(b.l)} · ${d < 1 ? "Casan." : `El ${a.l > b.l ? "rojo" : "azul"} es ${cm(d)} más largo (${((d / corto) * 100).toFixed(1).replace(".", ",")} % para embeber o repartir).`}`; })() : bordes.length === 1 ? `Rojo: ${cm(bordes[0].l)}. Ahora toca el otro borde.` : "";
  const porTramos = Boolean(hebra), susLados = !elegido ? [] : porTramos ? tramosDe(elegido) : elegido.t === "pieza" ? ladosDe(elegido) : [], elLado = ladoDe && elegido && ladoDe.id === elegido.id && (herr === "mover" || editando) ? susLados[ladoDe.i] ?? null : null, suTramo = elLado && hebra ? tramos(hebra)[ladoDe!.i] : undefined;
  // Sobre la elegida, sus medidas van al día mientras la arrastra; las demás, cuando haya tiempo
  const suyas = susLados.length ? [...medidasVista.filter((p) => p.id !== elegido!.id), { n: 0, id: elegido!.id, nombre: "", ancho: 0, alto: 0, corte: null, lados: susLados, sitio: [0, 0] as P }] : medidasVista;
  // Las que ya se leen sobre lo elegido, o con «Medidas» encendido, no se escriben dos veces
  const aLaVista = tmp && esMedida(tmp) ? [...puestas, ...puestasDe([tmp])] : puestas.filter((p) => p.recta || p.id === sel || !yaSeLee(p, suyas, EN_PANTALLA / vista.k));
  const deMarca = girando && elegido ? `Ángulo: ${Math.round((anguloDe(elegido) + 360) % 360)}°` : elegido && esMarca(elegido) && herr === "mover" ? "Arrástrala para moverla. Con el asa redonda la giras; con la cuadrada le cambias el tamaño." : laPuesta ? `${laPuesta.recta ? "De punto a punto" : "Este lado mide"}: ${cm(laPuesta.l.l)}. Si la pieza cambia, la medida cambia con ella.` : "";
  const estado = aviso?.texto || casado || deMarca || (enModo && !tmp && AYUDA[herr]) || (elegido?.t === "foto" && herr === "mover" ? `Foto de ${cm(elegido.p[2])} × ${cm(elegido.p[3])}` : medida) || AYUDA[herr] || HERRAMIENTAS.find((x) => x[0] === herr)?.[2];
  const esEtiqueta = elegido?.t === "nota" && RENGLONES.some((k) => new RegExp(`^${k}:`, "m").test(elegido.s ?? ""));
  const textoNota = elegido?.t === "nota" && (
    <>
      <label htmlFor="d-nota" className="sr-only">Texto de la nota</label>
      <textarea id="d-nota" className="campo min-h-24 w-72 shrink-0" rows={3} maxLength={300} value={elegido.s ?? ""} onFocus={(e) => { if (e.target.value === "Nota") e.target.select(); }} onChange={(e) => cambiar({ s: e.target.value }, false)} onBlur={asentar} />
    </>
  );
  /** De la medida puesta en un lado a la casilla para escribir la exacta de ese lado. */
  const cambiarLaMedida = () => {
    const m = elegido && ladoEn(els, [elegido.p[0], elegido.p[1]], 3);
    if (!m || (m.e.t !== "pieza" && !editable(m.e))) return setAviso({ error: true, texto: "Ese contorno no tiene lados. Conviértelo en pieza para cambiarle la medida." });
    setHerr("mover"); setSel(m.e.id); ahora.current.herr = "mover"; pedirMedida(m.e, m.i);
  };
  const varios = Boolean(hebra) && !hebra!.cerrada && susLados.length > 1, curvo = !elLado || elLado.cerrado || !elegido ? -1 : porTramos ? (combada(elLado.p) ? ladoDe!.i : -1) : tramoCurvo(elegido, elLado.p[0], elLado.p[elLado.p.length - 1]);
  const ponerLado = (v: number) => {
    if (!elegido || !ladoDe || !elLado) return;
    if (!porTramos && ladoDe.crece !== "curva") return cambiarPor(ladoAMedida(elegido, ladoDe.i, v, ladoDe.crece));
    const n = medidaDeTramo(elegido, ladoDe.crece === "curva" ? curvo : ladoDe.i, v, ladoDe.crece, ladoDe.aparte), [a, b] = [elLado.p[0], elLado.p[elLado.p.length - 1]];
    if (n) { setAviso(null); return cambiarPor(n); }
    setAviso({ error: true, texto: `Con las puntas quietas, lo más corto es la recta: ${cm(Math.hypot(b[0] - a[0], b[1] - a[1]))}. Escoge en «Crece por» cuál punta se corre.` });
  };
  const medidaExacta = elLado && ladoDe && elegido && (
    <span className="flex shrink-0 items-center gap-2 border border-rojo px-2 py-1">
      <Medida clave="lado" nombre={porTramos ? "Este tramo" : "Este lado"} mm={elLado.l} poner={ponerLado} />
      {!elLado.cerrado && <label className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[15px] font-semibold">Crece por<select data-guia="crece" className="campo min-h-11" value={ladoDe.crece} onChange={(e) => setLadoDe({ ...ladoDe, crece: e.target.value as Crece })}>{curvo >= 0 && <option value="curva">La curva, sin mover las puntas</option>}<option value="dos">Las dos puntas</option><option value="ini">La punta roja</option><option value="fin">La punta azul</option></select></label>}
      {varios && ladoDe.crece !== "curva" && <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap text-[15px] font-semibold"><input type="checkbox" data-guia="aparte" className="h-5 w-5 accent-rojo" checked={ladoDe.aparte} onChange={(e) => setLadoDe({ ...ladoDe, aparte: e.target.checked })} />Sin cambiar los otros tramos</label>}
      {suTramo?.curvo && !elLado.cerrado && <button type="button" data-guia="enderezar" className={CHICO} onClick={() => conHebra((h) => enderezar(h, ladoDe.i))}>Enderezar</button>}
      <button type="button" className={CHICO} onClick={() => setLadoDe(null)}>{editando ? "Volver a los puntos" : "Listo"}</button>
    </span>
  );
  return (
    <main className={`mesa-taller flex h-[100dvh] flex-col bg-noche text-tiza ${practica ? "con-guia" : ""}`}>
      {practica && <Guia key={leccion} id={leccion} cargar={cargar} encuadrar={encuadrar} />}
      <header className="relative flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-tiza/20 px-3 py-2">
        <Link href={practica ? "/admin/taller/tutorial" : "/admin/taller"} className="inline-flex min-h-11 items-center gap-2 pr-2 text-[15px] font-semibold" aria-label={practica ? "Volver al tutorial" : "Volver al taller de Doble Eme"} onClick={(e) => { if (sucio && !practica && !window.confirm("Hay cambios sin guardar. ¿Salir sin guardar?")) e.preventDefault(); }}>
          <Image src="/marca/mark-blanco.svg" alt="" width={44} height={30} unoptimized /><span className="hidden sm:inline">{practica ? "Tutorial" : "Taller"}</span>
        </Link>
        <label htmlFor="d-nombre" className="sr-only">Nombre del dibujo</label>
        <input id="d-nombre" data-guia="nombre" enterKeyHint="done" className="campo min-w-0 flex-1 basis-40" value={nombre} maxLength={40} onFocus={(e) => { if (e.target.value === "Dibujo nuevo" || e.target.value === "Práctica") e.target.select(); }} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} onChange={(e) => { setNombre(e.target.value); setCambios((n) => n + 1); }} />
        <div className="flex gap-1 max-sm:w-full max-sm:[&>button]:flex-1 max-sm:[&>button]:px-1 max-sm:[&>button]:text-[14px] sm:contents">
        <button type="button" data-guia="deshacer" className={CHICO} disabled={h.i === 0 && !armando} onClick={() => paso(-1)} title="Ctrl + Z">Deshacer</button>
        <button type="button" data-guia="rehacer" className={CHICO} disabled={h.i >= h.pila.length - 1} onClick={() => paso(1)} title="Ctrl + Mayús + Z">Rehacer</button>
        <button type="button" data-guia="guardar" className={`${BOTON} ${sucio ? "bg-tiza text-black" : "border border-tiza/40"}`} disabled={ocupado} onClick={guardarDibujo}>{ocupado ? "Guardando…" : sucio ? "Guardar" : "Guardado"}</button>
        <button type="button" data-guia="exportar" className={`${BOTON} bg-rojo text-black`} aria-expanded={menu} disabled={trabajo === "exportar"} onClick={() => setMenu(!menu)}>{trabajo === "exportar" ? "Armando…" : "Exportar"}</button>
        <button type="button" data-guia="ayuda" aria-expanded={ayuda} className={ayuda ? `${BOTON} bg-tiza text-black` : CHICO} onClick={() => { if (!corte && !ficha && !papel && !copiando) setAyuda(!ayuda); }}>Ayuda</button>
        </div>
        {menu && (
          <div className="absolute right-3 top-full z-20 mt-1 flex w-72 flex-col border border-tiza/30 bg-noche shadow-xl">
            {([["papel", "Imprimir a tamaño real", "En hojas para pegar o en plotter, con sus medidas"], ["png", "Imagen PNG", "Para mandar por WhatsApp o subir"], ["svg", "Vector SVG", "A escala, para Illustrator o Inkscape"]] as const).map(([k, t, d]) => (
              <button key={k} type="button" data-guia={`e-${k}`} className="cursor-pointer border-b border-tiza/15 px-4 py-3 text-left last:border-0 hover:bg-tiza/10" onClick={() => exportar(k)}>
                <span className="block text-[15px] font-semibold">{t}</span><span className="block text-[13px] text-humo">{d}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div role="toolbar" aria-label="Herramientas" className="herramientas corre-x lg:corre-y flex shrink-0 gap-1 overflow-x-auto border-b border-tiza/20 p-2 lg:grid lg:w-60 lg:grid-cols-2 lg:content-start lg:overflow-y-auto lg:border-b-0 lg:border-r">
          {HERRAMIENTAS.map(([k, t]) => (
            <button key={k} type="button" data-guia={`h-${k}`} aria-pressed={herr === k} className={`${BOTON} ${herr === k ? "bg-rojo text-black" : "hover:bg-tiza/10"}`} onClick={() => elegir(k)}>{t}</button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-tiza/20 lg:col-span-2 lg:mx-0 lg:my-1 lg:h-px lg:w-full" />
          <button type="button" className={`${BOTON} border border-tiza/40 hover:bg-tiza/10 lg:col-span-2`} data-guia="copiar" title="De una foto de la prenda a su contorno a tamaño real" onClick={() => { setMenu(false); setAyuda(false); setCopiando(true); }}>Copiar una prenda</button>
          <button type="button" className={`${BOTON} border border-tiza/40 hover:bg-tiza/10`} data-guia="foto" disabled={trabajo === "foto"} onClick={() => archivo.current?.click()}>{trabajo === "foto" ? "Abriendo…" : "Traer foto"}</button>
          <button type="button" className={`${BOTON} border border-tiza/40 hover:bg-tiza/10`} data-guia="sello" onClick={ponerSello}>Sello MM</button>
          <button type="button" className={`${BOTON} border border-tiza/40 hover:bg-tiza/10 lg:col-span-2`} data-guia="etiqueta" onClick={ponerEtiqueta}>Etiqueta de pieza</button>
          <button type="button" data-guia="biblioteca" aria-expanded={estante} className={`${BOTON} border border-tiza/40 hover:bg-tiza/10 lg:col-span-2`} onClick={() => setEstante(!estante)}>Mi biblioteca{doc.biblioteca?.length ? ` (${doc.biblioteca.length})` : ""}</button>
          <button type="button" className={`${BOTON} bg-tiza text-black lg:col-span-2`} data-guia="corte" onClick={abrirCorte}>Plano de corte</button>
          <button type="button" className={`${BOTON} bg-tiza text-black lg:col-span-2`} data-guia="ficha" onClick={() => { setMenu(false); setAyuda(false); setFicha(true); }}>Ficha técnica</button>
          <input ref={archivo} type="file" accept="image/*" className="hidden" aria-label="Traer una foto" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) ponerFoto(f); }} />
          <span className="mx-1 w-px shrink-0 bg-tiza/20 lg:col-span-2 lg:mx-0 lg:my-1 lg:h-px lg:w-full" />
          <div data-guia="colores" className="flex shrink-0 items-center gap-1 lg:col-span-2 lg:flex-wrap">
            {COLORES.map(([c, t]) => (
              <button key={c} type="button" aria-pressed={color === c} aria-label={`Color ${t}`} className={`inline-flex h-12 w-11 cursor-pointer items-center justify-center ${color === c ? "outline outline-2 -outline-offset-2 outline-tiza" : ""}`} onClick={() => { setColor(c); if (lineal || elegido?.t === "nota" || elegido?.t === "sello") cambiar({ c }); }}>
                <span className="h-6 w-6 rounded-full border border-tiza/60" style={{ background: c }} />
              </button>
            ))}
            <input type="color" aria-label="Otro color" className="h-10 w-11 cursor-pointer bg-transparent" value={color} onChange={(e) => setColor(e.target.value)} />
          </div>
          <label className="flex shrink-0 items-center gap-2 px-2 text-[15px] font-semibold lg:col-span-2">Grosor
            <select data-guia="grosor" className="campo min-h-11 flex-1" value={grosor} onChange={(e) => { const w = Number(e.target.value); setGrosor(w); if (lineal) cambiar({ w }); }}>
              <option value={1}>Fino</option><option value={2}>Medio</option><option value={3}>Grueso</option>
            </select>
          </label>
          <button type="button" data-guia="guiones" aria-pressed={guion} className={`${BOTON} ${guion ? "bg-tiza/20" : "hover:bg-tiza/10"}`} onClick={() => { setGuion(!guion); if (lineal) cambiar({ g: !guion }); }}>Guiones</button>
          <button type="button" data-guia="iman" aria-pressed={iman} title="Pega los puntos a los extremos y a la cuadrícula" className={`${BOTON} ${iman ? "bg-tiza/20" : "hover:bg-tiza/10"}`} onClick={() => setIman(!iman)}>Imán</button>
          <button type="button" data-guia="medidas" aria-pressed={cotas} title="Muestra cuánto mide cada lado de cada pieza" className={`${BOTON} ${cotas ? "bg-tiza/20" : "hover:bg-tiza/10"}`} onClick={() => setCotas(!cotas)}>Medidas</button>
          <button type="button" className={`${BOTON} hover:bg-tiza/10`} data-guia="vertodo" onClick={verTodo}>Ver todo</button>
          {base && <button type="button" data-guia="tenue" aria-pressed={tenue} className={`${BOTON} ${tenue ? "bg-tiza/20" : "hover:bg-tiza/10"}`} onClick={() => setTenue(!tenue)}>Molde tenue</button>}
          {base && <button type="button" className={`${BOTON} border border-tiza/40 hover:bg-tiza/10 lg:col-span-2`} disabled={trabajo === "vector"} title="Convierte el molde en piezas que se pueden mover, curvar, abrir y escalar" data-guia="editable" onClick={hacerEditable}>{trabajo === "vector" ? "Leyendo…" : "Hacer editable el molde"}</button>}
          {base && <button type="button" className={`${BOTON} text-rojo hover:bg-tiza/10`} data-guia="quitarmolde" onClick={quitarMolde}>Quitar molde</button>}
          {(base || els.length > 0) && <button type="button" className={`${BOTON} text-rojo hover:bg-tiza/10`} data-guia="limpiar" onClick={limpiar}>Limpiar mesa</button>}
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="relative flex min-h-0 flex-1 flex-col bg-white">
          {/* Su logo de fondo: grande con la mesa vacía, pequeño en la esquina al trabajar. No sale en lo exportado */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/mark-negro.svg" alt="" aria-hidden className={`pointer-events-none absolute z-10 select-none transition-all duration-500 ${vacia && !practica ? "left-1/2 top-1/2 w-[min(58%,560px)] -translate-x-1/2 -translate-y-1/2 opacity-[0.07]" : "bottom-3 right-3 w-20 opacity-[0.12]"}`} />
          <svg ref={lienzo} data-guia="lienzo" className="min-h-0 w-full flex-1 touch-none select-none" style={{ cursor: herr === "mano" ? "grab" : herr === "mover" ? "default" : "crosshair" }} onPointerDown={abajo} onPointerMove={mueve} onPointerUp={arriba} onPointerCancel={arriba}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = [...e.dataTransfer.files].find((x) => x.type.startsWith("image/")); if (f) ponerFoto(f); }} role="img" aria-label="Mesa de dibujo a tamaño real">
            <defs>
              <pattern id="cuadro" width={10} height={10} patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#e4e4e8" strokeWidth={1} vectorEffect="non-scaling-stroke" /></pattern>
              <pattern id="cuadro5" width={50} height={50} patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#c4c4cc" strokeWidth={1} vectorEffect="non-scaling-stroke" /></pattern>
            </defs>
            <g transform={`translate(${vista.x} ${vista.y}) scale(${vista.k})`}>
              {paso10 && <rect x={-vista.x / vista.k} y={-vista.y / vista.k} width={tam[0] / vista.k} height={tam[1] / vista.k} fill="url(#cuadro)" />}
              <rect x={-vista.x / vista.k} y={-vista.y / vista.k} width={tam[0] / vista.k} height={tam[1] / vista.k} fill="url(#cuadro5)" />
              {base && url && <image href={url} width={base.ancho} height={base.alto} opacity={tenue ? 0.3 : 1} style={{ pointerEvents: "none" }} />}
              <Capa els={els} sel={sel} />
              <Cotas piezas={suyas} k={vista.k} marcado={elLado} />
              <Puestas van={aLaVista} k={vista.k} sel={elegido && esMedida(elegido) ? sel : ""} />
              {elLado && !elLado.cerrado && [elLado.p[0], elLado.p[elLado.p.length - 1]].map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={r * 1.5} fill={i ? "#1456c4" : "#ee1c25"} />)}
              {tmp && !esMedida(tmp) && <path d={camino(armando ? { ...tmp, t: "linea" } : tmp)} fill="none" stroke={tmp.c} strokeWidth={ANCHOS[tmp.w ?? 2]} strokeDasharray={tmp.g ? "7 5" : undefined} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
              {bordes.map((b, i) => <path key={i} d={`M${b.p.map((q) => `${q[0]} ${q[1]}`).join("L")}`} fill="none" stroke={i ? "#1456c4" : "#ee1c25"} strokeWidth={6} strokeOpacity={0.55} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
              {tmp?.f === "hilo" && <path d={flechas(tmp)} fill={tmp.c} />}
              {armando && puntos({ ...tmp!, t: "linea" }).map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={i ? r * 0.55 : r} fill={i ? tmp!.c : "#fff"} stroke="#ee1c25" strokeWidth={2} vectorEffect="non-scaling-stroke" />)}
              {elegido && !elegido.fijo && (herr === "mover" || (herr === "curva" && elegido.t === "curva")) &&
                asas(elegido).map(({ i, p }) => <circle key={i} cx={p[0]} cy={p[1]} r={r} fill="#fff" stroke="#ee1c25" strokeWidth={2} vectorEffect="non-scaling-stroke" />)}
              {editando && hebra && <Nodos h={hebra} k={vista.k} punto={punto} />}
              {marca && <Asas a={marca} k={vista.k} girando={Boolean(girando)} />}
            </g>
          </svg>
          {vacia && !practica && !borrador && <Oferta />}
          </div>

          {estante && (
            <div className="corre-x flex shrink-0 items-stretch gap-2 overflow-x-auto border-t border-tiza/20 bg-tiza/5 p-2" aria-label="Mi biblioteca de piezas">
              {!doc.biblioteca?.length && <p className="px-2 py-3 text-[15px] text-humo">Aún no hay piezas. Elige una pieza cerrada con Mover y toca «A mi biblioteca» para tenerla siempre a mano.</p>}
              {doc.biblioteca?.map((b) => (
                <div key={b.id} className="flex shrink-0 items-center border border-tiza/30">
                  <button type="button" className={`${BOTON} hover:bg-tiza/10`} onClick={() => deBiblioteca(b)}>{b.nombre}</button>
                  <button type="button" aria-label={`Borrar ${b.nombre} de la biblioteca`} className="min-h-12 cursor-pointer border-l border-tiza/30 px-3 text-rojo hover:bg-tiza/10" disabled={ocupado} onClick={() => guardar({ ...doc, biblioteca: doc.biblioteca.filter((x) => x.id !== b.id) }, `«${b.nombre}» salió de tu biblioteca.`)}>✕</button>
                </div>
              ))}
            </div>
          )}
          {(conLugar || practica) && (
            <div className="corre-x flex min-h-[66px] shrink-0 items-center gap-2 overflow-x-auto border-t border-tiza/20 bg-tiza/5 p-2" aria-label="Opciones de lo elegido">
              {!conLugar && <p className="px-2 text-[15px] text-humo">Aquí salen las opciones de lo que elijas.</p>}
              {armando && <><button type="button" data-guia="cerrarpieza" className={`${BOTON} bg-rojo text-black`} onClick={cerrarPieza}>Cerrar pieza</button><button type="button" className={CHICO} onClick={() => tmpYa(null)}>Cancelar</button></>}
              {calib && elegido?.t === "foto" && (
                <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); aplicarEscala(); }}>
                  <label htmlFor="d-real" className="shrink-0 text-[15px] font-semibold">Esa línea mide en la realidad</label>
                  <input id="d-real" data-guia="real" className="campo w-24" inputMode="decimal" autoFocus value={real} onChange={(e) => setReal(e.target.value)} /><span className="text-[15px]">cm</span>
                  <button type="submit" data-guia="aescala" className={`${BOTON} bg-rojo text-black`}>Poner a escala</button>
                </form>
              )}
              {herr === "pinza" && (
                <>
                  <label className="flex shrink-0 items-center gap-2 text-[15px] font-semibold">Ancho<select data-guia="pinza-ancho" className="campo min-h-11" value={medidas.pa} onChange={(e) => setMedidas({ ...medidas, pa: Number(e.target.value) })}>{[10, 15, 20, 25, 30, 40, 50, 60].map((v) => <option key={v} value={v}>{cm(v)}</option>)}</select></label>
                  <label className="flex shrink-0 items-center gap-2 text-[15px] font-semibold">Largo<select data-guia="pinza-largo" className="campo min-h-11" value={medidas.pl} onChange={(e) => setMedidas({ ...medidas, pl: Number(e.target.value) })}>{[50, 60, 70, 80, 90, 100, 120, 140, 160, 180].map((v) => <option key={v} value={v}>{cm(v)}</option>)}</select></label>
                </>
              )}
              {herr === "vuelo" && <label className="flex shrink-0 items-center gap-2 text-[15px] font-semibold">El ruedo crece<select data-guia="vuelo-cm" className="campo min-h-11" value={medidas.vuelo} onChange={(e) => setMedidas({ ...medidas, vuelo: Number(e.target.value) })}>{[30, 50, 80, 100, 150, 200, 300, 400, 600].map((v) => <option key={v} value={v}>{cm(v)}</option>)}</select></label>}
              {enModo && !editando && <button type="button" data-guia="cancelar" className={CHICO} onClick={() => elegir("mover")}>Cancelar</button>}
              {editando && (
                <>
                  <button type="button" data-guia="pt-listo" className={`${BOTON} bg-rojo text-black`} onClick={() => elegir("mover")}>Listo</button>
                  {medidaExacta}
                  {!elLado && (
                    <>
                      <span role="group" aria-label="Cómo pasa la línea por el punto elegido" className="flex shrink-0">
                        {([[false, "pt-esquina", "Esquina"], [true, "pt-curva", "En curva"]] as const).map(([c, k, t]) => <button key={k} type="button" data-guia={k} aria-pressed={elPunto?.curvo === c} disabled={!elPunto || esPunta} className={`${BOTON} border border-tiza/30 ${elPunto?.curvo === c && !esPunta ? "bg-tiza text-black" : "enabled:hover:bg-tiza/10"}`} onClick={() => { const v = hebra && volver(hebra, punto, c); if (v) conHebra(() => v.h, v.j); }}>{t}</button>)}
                      </span>
                      <button type="button" data-guia="pt-quitar" disabled={!elPunto} className={`${CHICO} text-rojo`} onClick={quitarElPunto}>Quitar punto</button>
                    </>
                  )}
                </>
              )}
              {elegido && !armando && !enModo && (
                <>
                  {medidaExacta}
                  {laPuesta && (
                    <>
                      <p className="shrink-0 px-2 text-[15px] font-semibold">{laPuesta.recta ? "Medida" : "Medida del lado"}: {cm(laPuesta.l.l)}</p>
                      {!laPuesta.recta && <button type="button" data-guia="cambiarmedida" className={CHICO} onClick={cambiarLaMedida}>Cambiar lo que mide</button>}
                    </>
                  )}
                  {editable(elegido) && <button type="button" data-guia="puntos" className={CHICO} title="Agregar, mover, curvar y quitar puntos, y darle a cada tramo su medida" onClick={() => elegir("puntos")}>Editar puntos</button>}
                  {sePuedeUnir(elegido, els) && <button type="button" data-guia="unir" className={CHICO} title="Junta en una sola las líneas que se tocan por las puntas" onClick={unirLineas}>Unir líneas</button>}
                  {elegido.t === "foto" && (
                    <>
                      <button type="button" data-guia="fijar" aria-pressed={Boolean(elegido.fijo)} className={`${BOTON} ${elegido.fijo ? "bg-tiza text-black" : "border border-tiza/30 hover:bg-tiza/10"}`} onClick={() => cambiar({ fijo: !elegido.fijo })}>{elegido.fijo ? "Soltar" : "Fijar"}</button>
                      <button type="button" className={`${BOTON} bg-rojo text-black`} data-guia="ponerescala" onClick={() => elegir("calibrar")}>Poner a escala</button>
                      <label className="flex shrink-0 items-center gap-2 text-[15px] font-semibold">Transparencia
                        <input type="range" data-guia="transparencia" min={0.1} max={1} step={0.05} value={elegido.o ?? 1} className="w-28 accent-rojo" onChange={(e) => cambiar({ o: Number(e.target.value) }, false)} onPointerUp={asentar} onKeyUp={asentar} onBlur={asentar} />
                      </label>
                      <button type="button" data-guia="recortar" className={CHICO} onClick={() => elegir("recortar")}>Recortar</button>
                      {([["bn", "Blanco y negro"], ["contraste", "Más contraste"], ["aclarar", "Aclarar"], ["girar", "Girar"], ["izq", "Enderezar −1°"], ["der", "Enderezar +1°"], ["voltear", "Voltear"]] as const).map(([k, t]) => (
                        <button key={k} type="button" className={CHICO} disabled={trabajo === "ajuste"} onClick={() => ajusteFoto(k)}>{t}</button>
                      ))}
                    </>
                  )}
                  {elegido.t === "nota" && !esEtiqueta && textoNota}
                  {elegido.t === "nota" && (
                    <>
                      {RENGLONES.filter((k) => new RegExp(`^${k}:`, "m").test(elegido.s ?? "")).map((k) => (
                        <label key={k} className="flex shrink-0 items-center gap-1 text-[15px] font-semibold">{k}<input data-guia={`et-${k}`} className="campo w-36" enterKeyHint="done" maxLength={40} value={renglon(elegido.s ?? "", k)} onChange={(e) => cambiar({ s: conRenglon(elegido.s ?? "", k, e.target.value) }, false)} onBlur={asentar} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} /></label>
                      ))}
                    </>
                  )}
                  {esMarca(elegido) && (
                    <>
                      <button type="button" data-guia="girar" className={CHICO} title="Un cuarto de vuelta" onClick={() => girarEspejo("girar")}>Girar</button>
                      <Angulo a={anguloDe(elegido)} poner={(a) => cambiarPor(girarA(elegido, a))} />
                      {elegido.t === "nota"
                        ? <label className="flex shrink-0 items-center gap-1 text-[15px] font-semibold">Letra<select data-guia="letra" className="campo min-h-11" value={letra(elegido)} onChange={(e) => cambiarPor(conTamano(elegido, Number(e.target.value)))}>{[...new Set([4, 5, 8, 10, 15, 20, 30, letra(elegido)])].sort((x, y) => x - y).map((v) => <option key={v} value={v}>{cm(v)}</option>)}</select></label>
                        : <Medida clave="tamano" nombre={elegido.t === "sello" ? "Tamaño" : "Largo"} mm={tamanoDe(elegido)} poner={(v) => cambiarPor(conTamano(elegido, v))} />}
                    </>
                  )}
                  {esEtiqueta && textoNota}
                  {elegido.t === "pieza" && (
                    <>
                      <button type="button" data-guia="desdoblar" className={CHICO} onClick={() => elegir("desdoblar")}>Desdoblar</button>
                      <button type="button" data-guia="pinza" className={CHICO} onClick={() => elegir("pinza")}>Pinza</button>
                      <button type="button" data-guia="curvar" className={CHICO} onClick={() => elegir("curvar")}>Curvar lado</button>
                      <button type="button" data-guia="vuelo" className={CHICO} onClick={() => elegir("vuelo")}>Dar vuelo</button>
                    </>
                  )}
                  {elegido.t === "linea" && elegido.p.length === 4 && elegido.f !== "piquete" && !esMedida(elegido) && <Medida clave="largo" nombre="Largo" mm={largo(elegido)} poner={(v) => cambiarPor(aMedida(elegido, null, null, v))} />}
                  {!esMarca(elegido) && !esMedida(elegido) && !(elegido.t === "linea" && elegido.p.length === 4) && !elegido.fijo && (() => { const c = caja({ ...elegido, m: 0 }); return (<>
                    <Medida clave="ancho" nombre="Ancho" mm={c[2] - c[0]} poner={(v) => ponerMedida(v, null)} />
                    <Medida clave="alto" nombre="Alto" mm={c[3] - c[1]} poner={(v) => ponerMedida(null, v)} />
                  </>); })()}
                  {cerrado(elegido) && <button type="button" data-guia="tallas" aria-expanded={tallas} className={`${BOTON} ${tallas ? "bg-tiza text-black" : "border border-tiza/30 hover:bg-tiza/10"}`} onClick={() => setTallas(!tallas)}>Tallas</button>}
                  {cerrado(elegido) && tallas && (
                    <span className="flex shrink-0 items-center gap-2 border border-tiza/30 px-2 text-[15px]">
                      {([["mas", "Más grandes"], ["menos", "Más pequeñas"]] as const).map(([k, t]) => <label key={k} className="flex items-center gap-1 font-semibold">{t}<select data-guia={`t-${k}`} className="campo min-h-11" value={medidas[k]} onChange={(e) => setMedidas({ ...medidas, [k]: Number(e.target.value) })}>{[0, 1, 2, 3, 4].map((v) => <option key={v}>{v}</option>)}</select></label>)}
                      <label className="flex items-center gap-1 font-semibold">Punto fijo<select data-guia="t-ancla" className="campo min-h-11" value={medidas.ancla} onChange={(e) => setMedidas({ ...medidas, ancla: e.target.value })}>{Object.entries(ANCLAS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></label>
                      {([["ta", "Ancho por talla"], ["tl", "Largo por talla"]] as const).map(([k, t]) => <label key={k} className="flex items-center gap-1 font-semibold">{t}<select data-guia={`t-${k}`} className="campo min-h-11" value={medidas[k]} onChange={(e) => setMedidas({ ...medidas, [k]: Number(e.target.value) })}>{[0, 2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 40].map((v) => <option key={v} value={v}>{(v / 10).toFixed(2).replace(".", ",").replace(/0$/, "")} cm</option>)}</select></label>)}
                      <button type="button" data-guia="creartallas" className={`${BOTON} bg-rojo text-black`} onClick={() => { const n = escalar(elegido, medidas.ta, medidas.tl, medidas.mas, medidas.menos, ANCLAS[medidas.ancla]?.[1] ?? [0.5, 0.5]); if (n.length) fijar([...els, ...n]); setTallas(false); }}>Crear tallas</button>
                    </span>
                  )}
                  {cerrado(elegido) && (
                    <label className="flex shrink-0 items-center gap-2 text-[15px] font-semibold">Margen de costura
                      <select data-guia="margen" className="campo min-h-11" value={elegido.m ?? 0} onChange={(e) => cambiar({ m: Number(e.target.value) })}>
                        {[0, 5, 7, 10, 12, 15, 20, 30].map((v) => <option key={v} value={v}>{v ? cm(v) : "Sin margen"}</option>)}
                      </select>
                    </label>
                  )}
                  {(elegido.t === "elipse" || (elegido.t === "trazo" && elegido.p.length >= 6)) && <button type="button" data-guia="convertir" className={CHICO} title="Para darle margen, desdoblarla, ponerle pinzas o abrirla" onClick={() => { const n = aPieza(elegido); if (n) cambiarPor(n); else setAviso({ error: true, texto: "Ese trazo es muy corto para ser una pieza." }); }}>Convertir en pieza</button>}
                  {lineal && elegido.f !== "piquete" && <button type="button" data-guia="espejo" className={CHICO} onClick={() => girarEspejo("espejo")}>Espejo</button>}
                  {!esMarca(elegido) && !esMedida(elegido) && elegido.t !== "foto" && <button type="button" data-guia="girar" className={CHICO} onClick={() => girarEspejo("girar")}>Girar</button>}
                  {cerrado(elegido) && <button type="button" data-guia="abiblioteca" className={CHICO} disabled={ocupado} onClick={aBiblioteca}>A mi biblioteca</button>}
                  {!esMedida(elegido) && <button type="button" data-guia="duplicar" className={CHICO} onClick={duplicar}>Duplicar</button>}
                  <button type="button" data-guia="quitar" className={`${CHICO} text-rojo`} onClick={quitar}>Quitar</button>
                  {esMedida(elegido) && puestas.length > 1 && <button type="button" data-guia="quitarmedidas" className={`${CHICO} text-rojo`} onClick={() => { fijar(els.filter((e) => !esMedida(e))); setSel(""); }}>Quitar todas las medidas</button>}
                </>
              )}
            </div>
          )}
        </div>
      </div>
      {ficha && <Ficha datos={fichaD ?? FICHA_VACIA} cambiar={(d) => { setFichaD(d); setCambios((n) => n + 1); }} nombre={nombre.trim() || "Dibujo"} molde={componer(nombre.trim() || "Dibujo", base, els.filter((e) => e.t !== "foto"), "", conPuestas(45))} cerrar={() => setFicha(false)} />}
      {copiando && <Copiar practica={practica} deLaMesa={(elegido?.t === "foto" ? elegido : els.filter((e) => e.t === "foto" && !e.k).at(-1))?.s} cerrar={() => setCopiando(false)} poner={ponerPrenda} />}
      {papel && <Imprimir nombre={nombre.trim() || "Dibujo"} base={base} els={els} practica={practica} hecho={() => mira.hito("exportar")} cerrar={() => setPapel(false)} />}
      {corte && <Corte fuentes={corte} nombre={nombre.trim() || "Dibujo"} cerrar={() => setCorte(null)} practica={practica} memoria={corteMem.current} recordar={(m) => (corteMem.current = m)} />}
      {borrador && (
        <div role="alertdialog" aria-label="Trabajo sin guardar" className="fixed inset-x-0 top-0 z-30 flex flex-wrap items-center gap-3 bg-rojo px-4 py-3 text-black">
          <p className="mr-auto text-[15px] font-semibold">Quedó trabajo sin guardar del {new Date(borrador.t).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}.</p>
          <button type="button" className={`${BOTON} bg-black text-tiza`} onClick={() => { const d = borrador.dibujo; fijar(d.elementos, d.base); setNombre(d.nombre); setFichaD(d.ficha ?? null); setCambios((n) => n + 1); setBorrador(null); encajar(d.base); }}>Recuperarlo</button>
          <button type="button" className={`${BOTON} border border-black`} onClick={() => { try { localStorage.removeItem(llaveBorrador); } catch {} setBorrador(null); }}>Descartarlo</button>
        </div>
      )}
      {ayuda && <Consulta herr={herr} practica={practica} cerrar={() => setAyuda(false)} />}
      <p role="status" data-guia="estado" className={`flex justify-between gap-x-6 border-t border-tiza/20 px-4 py-2 text-[15px] ${aviso?.error ? "text-rojo" : ""}`}>
        <span className="shrink-0 max-md:shrink md:max-w-full">{estado}</span>{!practica && <span className="min-w-0 truncate text-humo max-md:hidden">Cuadrícula de {paso10 ? "1 cm y 5 cm" : "5 cm"}. Dos dedos mueven y acercan; un toque con dos dedos deshace.</span>}
      </p>
    </main>
  );
}
