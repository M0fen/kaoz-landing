"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Molde, Trazo } from "@/lib/taller/datos";
import { cotasSvg, EN_PAPEL, enCm, medirPiezas, type PiezaMedida } from "@/lib/taller/cotas";
import { mira } from "@/lib/taller/guia/mira";
import { esMedida, puestasDe, puestasSvg, yaSeLee, type Puesta } from "@/lib/taller/medir";
import { ajustesGuardados, comoVa, guardarAjustes, huella, juzgar, papelDe, PAPELES, repartir, ROLLOS, SIN_AJUSTE, type Ajuste, type Huella, type Veredicto } from "@/lib/taller/papel";
import type { Impreso } from "@/lib/taller/pdf";
import { componer } from "@/lib/taller/trazos";
import { Cotas, Puestas } from "./Cotas";

const BASE = "inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center text-[15px] font-semibold disabled:cursor-default disabled:opacity-50";
const BOTON = `${BASE} px-4`, FICHA = `${BASE} px-2.5`;
const CHICO = `${BOTON} border border-tiza/30 hover:bg-tiza/10`;
const LLAVE = "doble-eme:papel";
const num = (t: string) => Number(t.trim().replace(",", ".")) * 10;
const pc = (n: number) => `${n.toFixed(1).replace(".", ",").replace(",0", "")} %`;
const PEDIDO = "Hola, necesito imprimir este PDF en plotter al 100 %, sin ajustar al papel. Las dos reglas del borde deben medir 20 cm exactos.";

/** Lo que dice la comprobación de un lado: cuánto debía medir y cuánto midió en el papel, en mm. */
function comprobar(debe: number, da: number): { bien: boolean; di: string } {
  const d = da - debe, p = (da / debe) * 100, cuanto = `${enCm(Math.abs(d))} cm ${d < 0 ? "de menos" : "de más"}`;
  if (Math.abs(d) <= Math.max(1, debe * 0.004)) return { bien: true, di: "Está a escala. Mide otro lado de otra pieza y puedes cortar." };
  if (p < 60 || p > 150) return { bien: false, di: "Ese número no parece de este lado. Revisa cuál estás midiendo: va de esquina a esquina, por la línea continua." };
  if (Math.abs(p - 100) <= 1.1) return { bien: false, di: `Hay ${cuanto}. Con tan poco suele ser el pegado: revisa que cada par de medios rombos forme uno entero.` };
  return { bien: false, di: `Hay ${cuanto}: salió al ${pc(p)}. La impresora cambió el tamaño. No cortes: haz la prueba del paso 2 y vuelve a imprimir.` };
}

/** Imprimir con certeza: el papel, la prueba de la impresora, el PDF y con qué comprobarlo antes de cortar. */
export default function Imprimir({ nombre, base, els, notas, practica = false, volver = "Volver a la mesa", hecho, cerrar }: { nombre: string; base: Molde | null; els: Trazo[]; notas?: [string, string][]; practica?: boolean; volver?: string; hecho?: () => void; cerrar: () => void }) {
  const [papelId, setPapelId] = useState(() => { try { return practica ? "carta" : papelDe(localStorage.getItem(LLAVE) ?? "").id; } catch { return "carta"; } });
  const [ajustes, setAjustes] = useState<Record<string, Ajuste>>(() => (practica ? {} : ajustesGuardados()));
  const hayFotos = els.some((e) => e.t === "foto"), [conFotos, setConFotos] = useState(false), [conMedidas, setConMedidas] = useState(true);
  const [listo, setListo] = useState<{ molde: Molde; piezas: PiezaMedida[]; puestas: Puesta[]; u: Huella; soloFotos: boolean } | null>(null);
  const [error, setError] = useState(""), [trabajo, setTrabajo] = useState(""), [ultimo, setUltimo] = useState<{ que: string; de: string; r: Impreso } | null>(null);
  const [mx, setMx] = useState(""), [my, setMy] = useState(""), [juicio, setJuicio] = useState<Veredicto | null>(null), [mal, setMal] = useState(""), [otra, setOtra] = useState(false);
  const [toca, setToca] = useState<{ id: string; i: number } | null>(null), [midio, setMidio] = useState(""), [copiado, setCopiado] = useState(false);
  const [vista, setVista] = useState([600, 460]), marco = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let vivo = true;
    // Las medidas que ella dejó puestas se escriben encima, con las demás: no cuentan para repartir las hojas
    const dibujado = els.filter((e) => !esMedida(e)), van = dibujado.filter((e) => conFotos || e.t !== "foto");
    (async () => {
      const piezas = medirPiezas(base ? [...(await import("@/lib/taller/vector")).vectorizar(base), ...els] : els), solo = !base && !van.length;
      const molde = componer(nombre, base, solo ? dibujado : van);
      if (!molde) throw new Error("vacío");
      const u = await huella(molde);
      if (vivo) { setListo({ molde, piezas, puestas: puestasDe(els).filter((p) => !yaSeLee(p, piezas, EN_PAPEL)), u, soloFotos: solo }); setError(""); }
    })().catch(() => vivo && setError("Todavía no hay nada que imprimir."));
    return () => { vivo = false; };
  }, [base, els, nombre, conFotos]);
  useEffect(() => {
    const ojo = new ResizeObserver(() => marco.current && setVista([marco.current.clientWidth, marco.current.clientHeight]));
    if (marco.current) ojo.observe(marco.current);
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    window.addEventListener("keydown", tecla);
    return () => { ojo.disconnect(); window.removeEventListener("keydown", tecla); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const papel = papelDe(papelId), ajuste = papel.rollo ? SIN_AJUSTE : ajustes[papelId] ?? SIN_AJUSTE, probada = Boolean(ajustes[papelId]?.t), corrige = Math.abs(ajuste.x - 1) > 0.0005 || Math.abs(ajuste.y - 1) > 0.0005;
  const plan = useMemo(() => (listo ? repartir(listo.molde, listo.u, papelDe(papelId), papelDe(papelId).rollo ? SIN_AJUSTE : ajustes[papelId] ?? SIN_AJUSTE) : null), [listo, papelId, ajustes]);
  // Los moldes con sus propias notas (la pava) ya traen el margen por dentro de la línea de corte
  const margenes = !notas || Boolean(listo?.piezas.some((p) => p.corte)), hojas = plan?.hojas.length ?? 0, dePlan = `${papelId}|${ajuste.x}|${ajuste.y}|${conMedidas}|${conFotos}`, fresco = ultimo?.de === dePlan || ultimo?.que === "prueba" ? ultimo : null;
  // Como va en el papel, así se ve aquí: el mapa de la primera hoja y esta vista son el mismo
  const va = useMemo(() => (listo && plan ? comoVa(listo.molde, listo.piezas, plan.girado, listo.puestas) : null), [listo, plan]);
  const url = useMemo(() => (va ? URL.createObjectURL(new Blob([va.molde.svg], { type: "image/svg+xml" })) : ""), [va]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  // El lado que está comprobando
  const marca = useMemo(() => { const p = toca && va?.piezas.find((x) => x.id === toca.id), l = p ? p.lados[toca!.i] : null; return p && l ? { p, l } : null; }, [toca, va]);
  const v = useMemo(() => {
    if (!va || !plan) return null;
    const c = plan.papel.rollo ? [] : plan.hojas, x0 = Math.min(0, ...c.map((q) => q.x)), y0 = Math.min(0, ...c.map((q) => q.y)), w = Math.max(va.molde.ancho, ...c.map((q) => q.x + q.w)) - x0, h = Math.max(va.molde.alto, ...c.map((q) => q.y + q.h)) - y0, k = Math.min((vista[0] - 24) / w, (vista[1] - 24) / h);
    return { k, x: (vista[0] - w * k) / 2 - x0 * k, y: (vista[1] - h * k) / 2 - y0 * k };
  }, [va, plan, vista]);

  const encoge = corrige ? 200 / (ajuste.x + ajuste.y) : 100;
  useEffect(() => { mira.poner({ imprime: { papel: papelId, hojas, corrige, encoge, x: num(mx) || 0, y: num(my) || 0, marca: marca?.l.l ?? 0, mide: num(midio) || 0 } }); }, [papelId, hojas, corrige, encoge, mx, my, marca, midio]);
  useEffect(() => () => mira.poner({ imprime: null }), []);

  const elegirPapel = (id: string) => { setPapelId(id); setJuicio(null); setMx(""); setMy(""); setMal(""); setOtra(false); if (!practica) try { localStorage.setItem(LLAVE, id); } catch {} };
  const ponerAjuste = (a: Ajuste | null) => { const { [papelId]: _fuera, ...resto } = ajustes, n = a ? { ...resto, [papelId]: { ...a, t: Date.now() } } : resto; void _fuera; setAjustes(n); if (!practica) guardarAjustes(n); };
  const bajar = async (que: "prueba" | "molde") => {
    if (!va || !plan) return;
    setTrabajo(que); setError("");
    try {
      const { pdfMolde, pdfPrueba } = await import("@/lib/taller/pdf"), { bajar: baja } = await import("@/lib/taller/fotos");
      const molde = conMedidas ? { ...va.molde, svg: va.molde.svg.replace(/<\/svg>\s*$/, `${cotasSvg(va.piezas)}${puestasSvg(va.puestas, 3.8)}</svg>`) } : va.molde;
      const r = que === "prueba" ? await pdfPrueba(papel, ajuste) : await pdfMolde({ molde, plan, nombre, piezas: va.piezas, notas });
      baja(r.blob, r.archivo);
      setUltimo({ que, de: dePlan, r });
      if (que === "molde") hecho?.(); else mira.hito("prueba");
    } catch { setError("No se pudo armar el PDF. Intenta de nuevo."); }
    setTrabajo("");
  };
  const compartir = async () => {
    if (!fresco) return;
    try { await navigator.share({ files: [new File([fresco.r.blob], fresco.r.archivo, { type: "application/pdf" })] }); } catch { /* cerró el menú de compartir */ }
  };
  const puedeCompartir = Boolean(fresco) && typeof navigator !== "undefined" && Boolean(navigator.canShare?.({ files: [new File([], "a.pdf", { type: "application/pdf" })] }));
  const revisar = () => {
    const j = juzgar(num(mx), num(my), ajuste);
    if (!j) return setMal("Revisa esos números: la acostada debe dar cerca de 15 y la parada cerca de 20.");
    setMal(""); setJuicio(j); setOtra(false); ponerAjuste(j.ajuste); setMx(""); setMy(""); mira.hito("juzgar");
  };
  const juzgado = marca && num(midio) > 5 ? comprobar(marca.l.l, num(midio)) : null;
  const dato = (id: string, t: string, debe: string, val: string, poner: (s: string) => void) => (
    <label className="text-[15px] font-semibold">{t}<span className="mt-1 flex items-center gap-2"><input data-guia={id} className="campo w-24" inputMode="decimal" enterKeyHint="done" placeholder={debe} value={val} onChange={(e) => { poner(e.target.value); setMal(""); }} /><span className="font-normal text-humo">cm</span></span></label>
  );

  return (
    <div role="dialog" aria-modal="true" aria-label="Imprimir a tamaño real" className="fixed inset-x-0 bottom-0 top-[var(--guia,0px)] z-40 flex flex-col bg-noche text-tiza">
      <header className="flex flex-wrap items-center gap-2 border-b border-tiza/20 px-4 py-2">
        <h2 className="gotica mr-auto text-4xl">Imprimir a tamaño real</h2>
        <button type="button" data-guia="i-cerrar" className={CHICO} onClick={cerrar}>{volver}</button>
      </header>
      <div className="corre-y flex min-h-0 flex-1 flex-col max-lg:overflow-y-auto lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col lg:order-2 lg:min-h-0">
          <div ref={marco} className="relative min-h-0 flex-1 overflow-hidden bg-white max-lg:h-[44svh] max-lg:flex-none">
            {error && !listo ? <p className="p-6 text-[15px] text-black">{error}</p> : !v || !va || !plan ? <p className="p-6 text-[15px] text-black/60">Repartiendo el molde en hojas…</p> : (
              <svg width={vista[0]} height={vista[1]} className="absolute inset-0" role="group" aria-label={`El molde repartido en ${hojas} hojas, con sus medidas`}>
                <g transform={`translate(${v.x} ${v.y}) scale(${v.k})`}>
                  <image href={url} width={va.molde.ancho} height={va.molde.alto} />
                  {!papel.rollo && plan.hojas.map((h) => (
                    <g key={h.n}>
                      <rect x={h.x} y={h.y} width={h.w} height={h.h} fill="none" stroke="#c4161c" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
                      <text transform={`translate(${h.x} ${h.y}) scale(${1 / v.k})`} x={7} y={19} fontSize={15} fontWeight={700} fill="#c4161c">{h.n}</text>
                    </g>
                  ))}
                  <g transform={`translate(${-va.origen[0]} ${-va.origen[1]})`}><Cotas piezas={va.piezas} k={v.k} titulos toca={(p, l) => { setToca({ id: p.id, i: p.lados.indexOf(l) }); setMidio(""); }} marcado={marca?.l} />{conMedidas && <Puestas van={va.puestas} k={v.k} />}</g>
                </g>
              </svg>
            )}
          </div>
          {listo && listo.piezas.length > 0 && (
            <div className="corre-y max-h-[30%] shrink-0 overflow-y-auto border-t border-tiza/20 px-4 py-2 max-lg:max-h-none">
              <table className="w-full text-left text-[15px]">
                <thead><tr className="text-[14px] text-humo"><th className="py-1 font-normal">Pieza</th><th className="font-normal">Ancho × alto</th>{margenes && <th className="font-normal">Con el margen</th>}</tr></thead>
                <tbody>{listo.piezas.map((p) => <tr key={p.id} className="border-t border-tiza/15"><td className="py-1.5 pr-3">{p.n}. {p.nombre || "Pieza"}</td><td className="pr-3 font-semibold">{enCm(p.ancho)} × {enCm(p.alto)} cm</td>{margenes && <td className="text-humo">{p.corte ? `${enCm(p.corte[0])} × ${enCm(p.corte[1])} cm` : "Sin margen"}</td>}</tr>)}</tbody>
              </table>
            </div>
          )}
        </div>

        <div className="corre-y shrink-0 divide-y divide-tiza/20 border-tiza/20 max-lg:border-t lg:order-1 lg:w-[27rem] lg:overflow-y-auto lg:border-r">
          <Paso n={1} t="El papel">
            <div className="flex flex-wrap gap-2">
              {PAPELES.map((p) => <button key={p.id} type="button" data-guia={`i-${p.id}`} aria-pressed={papelId === p.id} title={p.detalle} className={`${FICHA} ${papelId === p.id ? "bg-tiza text-black" : "border border-tiza/30 hover:bg-tiza/10"}`} onClick={() => elegirPapel(p.id)}>{p.nombre}</button>)}
              <button type="button" data-guia="i-plotter" aria-pressed={Boolean(papel.rollo)} className={`${FICHA} ${papel.rollo ? "bg-tiza text-black" : "border border-tiza/30 hover:bg-tiza/10"}`} onClick={() => elegirPapel(papel.rollo ? papelId : "rollo900")}>Plotter</button>
            </div>
            {papel.rollo && <label className="mt-3 flex items-center gap-2 text-[15px] font-semibold">Ancho del rollo<select data-guia="i-rollo" className="campo min-h-11 w-32" value={papel.w} onChange={(e) => elegirPapel(`rollo${e.target.value}`)}>{ROLLOS.map((r) => <option key={r} value={r}>{r / 10} cm</option>)}</select></label>}
            <p className="mt-3 text-[15px] text-humo">{!plan ? "Contando las hojas…" : papel.rollo ? (hojas > 1 ? `No cabe en ese ancho: sale en ${hojas} tiras para pegar. Con un rollo más ancho sale en una.` : `Sale en un solo pliego de ${enCm(papel.w)} × ${enCm(plan.th + 2 * papel.my)} cm.`) : `${papel.detalle}. ${hojas === 1 ? "Cabe en una hoja" : `Salen ${hojas} hojas`}, y una más con el cuadro de prueba y las medidas.`}</p>
            <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-rojo" checked={conMedidas} onChange={(e) => setConMedidas(e.target.checked)} />Escribir en cada pieza lo que mide</label>
            {hayFotos && !listo?.soloFotos && <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-rojo" checked={conFotos} onChange={(e) => setConFotos(e.target.checked)} />Imprimir también las fotos</label>}
          </Paso>

          {papel.rollo ? (
            <Paso n={2} t="En la papelería">
              <p className="text-[15px] text-tiza/85">Pide que lo impriman al 100 %, sin ajustar al papel. En los bordes van dos reglas de 20 cm: mídelas ahí mismo, antes de pagar.</p>
              <button type="button" className={`${CHICO} mt-3`} onClick={() => { navigator.clipboard?.writeText(PEDIDO).then(() => setCopiado(true), () => {}); }}>{copiado ? "Mensaje copiado" : "Copiar el mensaje para pedirlo"}</button>
            </Paso>
          ) : (
            <Paso n={2} t="Tu impresora">
              {probada && !otra ? (
                <div data-guia="i-estado" role="status">
                  <p className="text-[15px] font-semibold">{corrige ? (juicio?.tipo === "chueca" ? "Cambia distinto a lo ancho que a lo alto. Ya está corregido." : `Tu impresora ${ajuste.x > 1 ? "encoge" : "agranda"} todo al ${pc(encoge)}. Ya está corregido.`) : "Imprime a tamaño real. No hay nada que corregir."}</p>
                  {corrige && <p className="mt-1 text-[15px] text-humo">Desde ahora el PDF sale al {pc((ajuste.x + ajuste.y) * 50)} y en tu papel queda exacto: 96 cm miden 96. Imprime otra vez la prueba para confirmarlo.</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" data-guia="i-prueba" className={CHICO} disabled={Boolean(trabajo) || !plan} onClick={() => bajar("prueba")}>{trabajo === "prueba" ? "Armando…" : "Hoja de prueba"}</button>
                    <button type="button" data-guia="i-otra" className={CHICO} onClick={() => { setOtra(true); setJuicio(null); }}>Anotar otra medida</button>
                    {corrige && <button type="button" className={`${BOTON} text-rojo hover:bg-tiza/10`} onClick={() => { ponerAjuste(null); setJuicio(null); }}>Quitar la corrección</button>}
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-[15px] text-tiza/85">Casi todas las tablets, y muchos computadores, encogen la hoja sin avisar: una cadera de 96 sale de 91. Mira cuánto encoge la tuya y el taller lo corrige.</p>
                  <Encoge />
                  <button type="button" data-guia="i-prueba" className={CHICO} disabled={Boolean(trabajo) || !plan} onClick={() => bajar("prueba")}>{trabajo === "prueba" ? "Armando…" : "Descargar la hoja de prueba"}</button>
                  <p className="mt-3 text-[15px] text-tiza/85">Imprímela y mide sus dos líneas con una regla dura:</p>
                  <form className="mt-2 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); revisar(); }}>
                    {dato("i-x", "La acostada", "15", mx, setMx)}{dato("i-y", "La parada", "20", my, setMy)}
                    <button type="submit" data-guia="i-revisar" className={`${BOTON} bg-tiza text-black`} disabled={!mx || !my}>Corregir</button>
                  </form>
                  {mal && <p role="alert" className="mt-2 text-[15px] text-rojo">{mal}</p>}
                  {otra && <button type="button" className="enlace mt-2 min-h-11 cursor-pointer text-[15px]" onClick={() => setOtra(false)}>Dejarlo como estaba</button>}
                </>
              )}
            </Paso>
          )}

          <Paso n={3} t={hojas > 1 ? "Imprime y pega" : "Imprime"}>
            <button type="button" data-guia="i-bajar" className={`${BOTON} w-full bg-rojo text-black`} disabled={Boolean(trabajo) || !plan} onClick={() => bajar("molde")}>{trabajo === "molde" ? "Armando el PDF…" : papel.rollo ? "Descargar para plotter" : `Descargar ${hojas + 1} hojas`}</button>
            {puedeCompartir && <button type="button" className={`${CHICO} mt-2 w-full`} onClick={compartir}>{fresco!.que === "prueba" ? "Imprimir o compartir la prueba" : "Imprimir o compartir"}</button>}
            <p role="status" className={`mt-2 text-[15px] ${error ? "text-rojo" : "text-humo"}`}>{error || (fresco ? `«${fresco.r.archivo}» está en tus descargas.` : !papel.rollo && !probada ? "Sin la prueba también puedes imprimir: mide el cuadro de la primera hoja antes de cortar." : "")}</p>
            {hojas > 1 && !papel.rollo && <Pegado />}
            <details className="mt-3 text-[15px]">
              <summary className="enlace inline-flex min-h-11 cursor-pointer items-center font-semibold">Dónde se pide el tamaño real</summary>
              <ul className="space-y-2 pb-1 text-tiza/85">
                <li><b>Acrobat Reader:</b> en «Tamaño», elige «Tamaño real».</li>
                <li><b>Chrome o Edge:</b> en «Más opciones», deja la escala en 100 y sin «Ajustar».</li>
                <li><b>Mac, Vista Previa:</b> escribe 100 % en «Escala».</li>
                <li><b>Tablet y celular:</b> casi nunca dejan elegirlo. Haz la prueba del paso 2: el taller corrige lo que encojan.</li>
              </ul>
            </details>
          </Paso>

          <Paso n={4} t="Mide antes de cortar">
            {!listo?.piezas.length ? <p className="text-[15px] text-humo">Aquí solo hay trazos sueltos. Con una pieza cerrada salen las medidas de cada lado.</p> : !marca ? (
              <p className="text-[15px] text-tiza/85">Con el papel ya pegado, toca en el dibujo la medida de un lado y mídelo. Aquí te digo si quedó a escala.</p>
            ) : (
              <>
                <p className="text-[15px]"><b>{marca.p.n}. {marca.p.nombre || "Pieza"}.</b> {marca.l.cerrado ? "Todo el contorno" : "Ese lado"} debe medir <b>{enCm(marca.l.l)} cm</b>, de esquina a esquina.</p>
                <label className="mt-2 flex items-center gap-2 text-[15px] font-semibold">En el papel mide<input data-guia="i-mide" autoFocus className="campo w-24" inputMode="decimal" enterKeyHint="done" value={midio} onChange={(e) => setMidio(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} /><span className="font-normal text-humo">cm</span></label>
                {juzgado && <p role="status" data-guia="i-juicio" className={`mt-2 text-[15px] font-semibold ${juzgado.bien ? "text-[#4fd18b]" : "text-rojo"}`}>{juzgado.di}</p>}
              </>
            )}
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

/** Qué hace «ajustar a la página»: la misma hoja, con todo más pequeño. */
function Encoge() {
  const hoja = (x: number, k: number, t: string, n: string) => (
    <g transform={`translate(${x} 0)`}>
      <rect x={0.5} y={0.5} width={99} height={78} fill="#fff" />
      <g transform={`translate(${50 - 50 * k} ${39.5 - 39.5 * k}) scale(${k})`}>
        {k < 1 && <rect x={0.5} y={0.5} width={99} height={78} fill="none" stroke="#8f8f96" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
        <path d="M14 66L20 14Q50 20 80 14L88 66Z" fill="none" stroke="#111" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </g>
      <text x={50} y={58} textAnchor="middle" fontSize={15} fontWeight={700} fill={k < 1 ? "#c4161c" : "#0a6b3d"}>{n}</text>
      <text x={0} y={96} fontSize={13} fill="#ecebe8">{t}</text>
    </g>
  );
  return <svg viewBox="0 0 250 102" className="my-3 block w-full max-w-72" role="img" aria-label="Con «ajustar a la página» la cadera de 96 sale de 91. A tamaño real, de 96.">{hoja(0, 0.8, "Ajustar a la página", "91 cm")}{hoja(136, 1, "Tamaño real", "96 cm")}</svg>;
}

/** Cómo se unen dos hojas: se corta la orilla con tijeras y se monta sobre la pestaña gris hasta completar los rombos. */
function Pegado() {
  const rombo = (x: number, y: number, lado: -1 | 1) => <path d={`M${x} ${y - 8}L${x + 8 * lado} ${y}L${x} ${y + 8}Z`} fill="#d6e2f7" stroke="#1456c4" />;
  return (
    <figure className="mt-3">
      <svg viewBox="0 0 330 96" className="block w-full" role="img" aria-label="Se recorta la orilla con tijeras de la hoja 2 y se pega encima de la pestaña gris de la hoja 1, hasta que los medios rombos formen uno entero">
        <rect x={0} y={4} width={62} height={88} fill="#fff" /><rect x={62} y={4} width={12} height={88} fill="#c9c9ce" />{rombo(62, 28, -1)}{rombo(62, 68, -1)}<text x={8} y={26} fontSize={17} fontWeight={700} fill="#8f8f96">1</text>
        <rect x={98} y={4} width={62} height={88} fill="#fff" /><path d="M98 4V92" stroke="#111" strokeWidth={1.6} strokeDasharray="5 3" />{rombo(98, 28, 1)}{rombo(98, 68, 1)}<text x={138} y={26} fontSize={17} fontWeight={700} fill="#8f8f96">2</text>
        <g fill="none" stroke="#111" strokeWidth={1.5}><circle cx={94.5} cy={43} r={3} fill="#fff" /><circle cx={101.5} cy={43} r={3} fill="#fff" /><path d="M96 45.5L102 56M100 45.5L94 56" /></g>
        <path d="M176 48H200M193 41L200 48L193 55" fill="none" stroke="#ecebe8" strokeWidth={2.4} />
        <rect x={214} y={4} width={112} height={88} fill="#fff" /><path d="M270 4V92" stroke="#8f8f96" />{rombo(270, 28, -1)}{rombo(270, 28, 1)}{rombo(270, 68, -1)}{rombo(270, 68, 1)}<text x={222} y={26} fontSize={17} fontWeight={700} fill="#8f8f96">1</text><text x={308} y={26} fontSize={17} fontWeight={700} fill="#8f8f96">2</text>
      </svg>
      <figcaption className="mt-2 text-[15px] text-humo">Recorta solo la orilla con tijeras y pégala encima de la pestaña gris. Está bien cuando los rombos quedan enteros.</figcaption>
    </figure>
  );
}
