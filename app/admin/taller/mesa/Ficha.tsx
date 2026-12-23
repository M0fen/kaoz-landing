"use client";

import { useEffect, useState } from "react";
import { mira } from "@/lib/taller/guia/mira";
import type { FichaDatos as Datos, FilaFicha as Fila, Molde } from "@/lib/taller/datos";

export const VACIA: Datos = { ref: "", talla: "", descripcion: "", pasos: "", foto: "", filas: [{ que: "Tela principal", cuanto: "", unidad: "m", precio: "" }, { que: "Hilo", cuanto: "1", unidad: "und", precio: "" }], mano: "", otros: "", margen: "100" };
const BOTON = "inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center px-4 text-[15px] font-semibold disabled:opacity-50";
// El punto separa miles («28.000»), salvo que se use para decimales («0.9», «1.5»)
const num = (t: string) => Number(String(t).trim().replace(/^0\./, "0,").replace(/\.(?=\d{3}(?!\d))/g, "").replace(",", ".").replace(/[^\d.]/g, "")) || 0;
const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;
const imagenDe = (src: string) => new Promise<HTMLImageElement>((bien, mal) => { const i = new Image(); i.onload = () => bien(i); i.onerror = mal; i.src = src; });

/** Ficha técnica de la prenda: datos, materiales y costos en pesos, lista para producción o para cotizar. */
export default function Ficha({ datos: d, cambiar: setD, nombre, molde, cerrar }: { datos: Datos; cambiar: (d: Datos) => void; nombre: string; molde: Molde | null; cerrar: () => void }) {
  const [aviso, setAviso] = useState("");
  const [bajando, setBajando] = useState(false);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fila = (i: number, c: Partial<Fila>) => setD({ ...d, filas: d.filas.map((f, j) => (j === i ? { ...f, ...c } : f)) });
  const materiales = d.filas.reduce((s, f) => s + num(f.cuanto) * num(f.precio), 0), costo = materiales + num(d.mano) + num(d.otros), precio = costo * (1 + num(d.margen) / 100);
  // Para la guía: los números que lleva la ficha
  useEffect(() => { mira.poner({ ficha: { filas: d.filas.map((f) => ({ que: f.que, cuanto: num(f.cuanto), precio: num(f.precio) })), mano: num(d.mano), margen: num(d.margen), materiales, costo, precio } }); }, [d, materiales, costo, precio]);
  useEffect(() => () => mira.poner({ ficha: null }), []);
  const foto = async (f?: File) => {
    if (!f) return;
    try { const { traerFoto } = await import("@/lib/taller/fotos"); const r = await traerFoto(f), img = await imagenDe(r.src), k = Math.min(1, 900 / Math.max(r.ancho, r.alto)), c = document.createElement("canvas"); c.width = r.ancho * k; c.height = r.alto * k; c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); setD({ ...d, foto: c.toDataURL("image/jpeg", 0.8) }); }
    catch { setAviso("No se pudo abrir esa foto."); }
  };

  const pdf = async () => {
    setBajando(true); setAviso("");
    try {
      const [{ jsPDF }, { comoDato }] = await Promise.all([import("jspdf"), import("@/lib/taller/fotos")]), doc = new jsPDF({ unit: "mm", format: "letter" }), M = 15, A = 215.9 - 2 * M;
      const logo = await comoDato("/marca/mark-negro.svg", 500);
      doc.addImage(logo.src, "PNG", M, 12, 26, (26 * logo.alto) / logo.ancho);
      doc.setFont("helvetica", "bold").setFontSize(20).text("Ficha técnica", M + 32, 20);
      doc.setFont("helvetica", "normal").setFontSize(11).setTextColor(90).text(`Doble Eme · ${new Date().toLocaleDateString("es-CO", { dateStyle: "long", timeZone: "America/Bogota" })}`, M + 32, 26.5);
      doc.setTextColor(0).setFont("helvetica", "bold").setFontSize(15).text(nombre, M, 42);
      doc.setFont("helvetica", "normal").setFontSize(11).text([d.ref && `Referencia: ${d.ref}`, d.talla && `Talla: ${d.talla}`].filter(Boolean).join("     "), M, 48.5);
      let y = 54;
      // Foto de la prenda y dibujo del molde, lado a lado
      const cuadro = async (src: string, tipo: "JPEG" | "PNG", x: number, w: number, h: number) => { const i = await imagenDe(src), k = Math.min(w / i.naturalWidth, h / i.naturalHeight); doc.addImage(src, tipo, x + (w - i.naturalWidth * k) / 2, y + (h - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k); doc.setDrawColor(190).rect(x, y, w, h); };
      let plano = "";
      if (molde) { const i = await imagenDe(URL.createObjectURL(new Blob([molde.svg], { type: "image/svg+xml" }))), k = Math.min(1400 / molde.ancho, 1400 / molde.alto), c = document.createElement("canvas"); c.width = molde.ancho * k; c.height = molde.alto * k; const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); plano = c.toDataURL("image/jpeg", 0.9); }
      if (d.foto || plano) {
        const dos = Boolean(d.foto && plano), w = dos ? (A - 6) / 2 : A, h = 78;
        if (d.foto) await cuadro(d.foto, "JPEG", M, w, h);
        if (plano) await cuadro(plano, "JPEG", dos ? M + w + 6 : M, w, h);
        y += h + 8;
      }
      const parrafo = (titulo: string, texto: string) => { if (!texto.trim()) return; doc.setFont("helvetica", "bold").setFontSize(11).text(titulo, M, y); const l = doc.setFont("helvetica", "normal").splitTextToSize(texto.trim(), A); doc.text(l, M, y + 5.5); y += 5.5 + l.length * 5 + 4; };
      parrafo("Descripción", d.descripcion);
      doc.setFont("helvetica", "bold").setFontSize(11).text("Materiales", M, y); y += 3;
      const col = [M, M + 92, M + 116, M + 138, M + A];
      doc.setFillColor(238, 238, 238).rect(M, y, A, 7, "F").setFontSize(10);
      doc.text("Material", col[0] + 2, y + 5).text("Cantidad", col[1], y + 5).text("Unidad", col[2], y + 5).text("Precio unidad", col[3], y + 5).text("Total", col[4] - 2, y + 5, { align: "right" }); y += 7;
      doc.setFont("helvetica", "normal");
      for (const f of d.filas.filter((x) => x.que.trim())) { doc.text(doc.splitTextToSize(f.que, 88)[0], col[0] + 2, y + 5).text(f.cuanto || "–", col[1], y + 5).text(f.unidad, col[2], y + 5).text(num(f.precio) ? pesos(num(f.precio)) : "–", col[3], y + 5).text(pesos(num(f.cuanto) * num(f.precio)), col[4] - 2, y + 5, { align: "right" }); doc.setDrawColor(215).line(M, y + 7, M + A, y + 7); y += 7; }
      y += 4;
      const renglon = (t: string, v: string, fuerte = false) => { doc.setFont("helvetica", fuerte ? "bold" : "normal").setFontSize(fuerte ? 12 : 10.5).text(t, col[3] - 40, y + 4).text(v, col[4] - 2, y + 4, { align: "right" }); y += fuerte ? 7.5 : 6; };
      renglon("Materiales", `${pesos(materiales)} COP`); renglon("Mano de obra", `${pesos(num(d.mano))} COP`); if (num(d.otros)) renglon("Otros costos", `${pesos(num(d.otros))} COP`);
      renglon("Costo de la prenda", `${pesos(costo)} COP`, true); renglon(`Precio sugerido (+${num(d.margen)} %)`, `${pesos(precio)} COP`, true);
      y += 3;
      if (y > 235 && d.pasos.trim()) { doc.addPage(); y = 20; }
      parrafo("Confección, paso a paso", d.pasos);
      doc.save(`Ficha técnica ${nombre}.pdf`.replace(/[^\p{L}\p{N} ._,-]/gu, ""));
    } catch {
      setAviso("No se pudo armar el PDF.");
    }
    setBajando(false);
  };

  const campo = (k: "ref" | "talla" | "mano" | "otros" | "margen", t: string, extra = "") => (
    <label className="block text-[15px] font-semibold">{t}<input data-guia={`f-${k}`} className="campo mt-1 w-full" inputMode={k === "ref" || k === "talla" ? "text" : "numeric"} placeholder={extra} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></label>
  );
  return (
    <div role="dialog" aria-modal="true" aria-label="Ficha técnica" className="fixed inset-x-0 bottom-0 top-[var(--guia,0px)] z-40 flex flex-col bg-noche text-tiza">
      <header className="flex flex-wrap items-center gap-2 border-b border-tiza/20 px-4 py-2">
        <h2 className="gotica mr-auto text-4xl">Ficha técnica</h2>
        <button type="button" className={`${BOTON} bg-rojo text-black`} disabled={bajando} onClick={pdf}>{bajando ? "Armando…" : "Descargar PDF"}</button>
        <button type="button" className={`${BOTON} border border-tiza/30`} data-guia="f-cerrar" onClick={cerrar}>Volver a la mesa</button>
      </header>
      <div className="corre-y min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-5xl gap-8 p-5 lg:grid-cols-2">
          <section className="space-y-4">
            <p className="text-2xl font-semibold">{nombre}</p>
            <div className="grid grid-cols-2 gap-3">{campo("ref", "Referencia", "DE-001")}{campo("talla", "Talla", "M")}</div>
            <label className="block text-[15px] font-semibold">Descripción<textarea className="campo mt-1 min-h-24 w-full" value={d.descripcion} maxLength={600} onChange={(e) => setD({ ...d, descripcion: e.target.value })} /></label>
            <label className="block text-[15px] font-semibold">Confección, paso a paso<textarea className="campo mt-1 min-h-40 w-full" value={d.pasos} maxLength={2500} placeholder={"1. Cerrar hombros\n2. Pegar cuello"} onChange={(e) => setD({ ...d, pasos: e.target.value })} /></label>
            <div>
              <p className="text-[15px] font-semibold">Foto de la prenda</p>
              <div className="mt-1 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {d.foto && <img src={d.foto} alt="" className="h-24 w-24 bg-white object-contain" />}
                <label className={`${BOTON} border border-tiza/30`}>{d.foto ? "Cambiar foto" : "Poner foto"}<input type="file" accept="image/*" className="hidden" onChange={(e) => { foto(e.target.files?.[0]); e.target.value = ""; }} /></label>
                {d.foto && <button type="button" className={`${BOTON} text-rojo`} onClick={() => setD({ ...d, foto: "" })}>Quitar</button>}
              </div>
              <p className="mt-2 text-[14px] text-humo">{molde ? "El dibujo del molde sale en la ficha solo." : "Este dibujo está vacío: la ficha sale sin molde."} La ficha se guarda con el dibujo, al tocar Guardar en la mesa.</p>
            </div>
          </section>
          <section className="space-y-4">
            <h3 className="text-[15px] font-semibold">Materiales</h3>
            <ul className="space-y-2">
              {d.filas.map((f, i) => (
                <li key={i} className="grid grid-cols-[4.5rem_4.5rem_1fr_2.75rem] items-center gap-1 max-sm:pb-2 sm:grid-cols-[1fr_4.5rem_4.5rem_6.5rem_2.75rem]">
                  <input aria-label="Material" data-guia={`f-que-${i}`} className="campo min-w-0 max-sm:col-span-4" placeholder="Material" value={f.que} onChange={(e) => fila(i, { que: e.target.value })} />
                  <input aria-label="Cantidad" data-guia={`f-cuanto-${i}`} className="campo min-w-0" inputMode="decimal" placeholder="Cant." value={f.cuanto} onChange={(e) => fila(i, { cuanto: e.target.value })} />
                  <select aria-label="Unidad" className="campo min-h-11 min-w-0" value={f.unidad} onChange={(e) => fila(i, { unidad: e.target.value })}>{["m", "cm", "und", "par", "g"].map((u) => <option key={u}>{u}</option>)}</select>
                  <input aria-label="Precio por unidad en pesos" data-guia={`f-precio-${i}`} className="campo min-w-0" inputMode="numeric" placeholder="$ unidad" value={f.precio} onChange={(e) => fila(i, { precio: e.target.value })} />
                  <button type="button" aria-label={`Quitar ${f.que || "material"}`} className="h-11 cursor-pointer text-rojo" onClick={() => setD({ ...d, filas: d.filas.filter((_, j) => j !== i) })}>✕</button>
                </li>
              ))}
            </ul>
            <button type="button" data-guia="f-agregar" className={`${BOTON} border border-tiza/30`} onClick={() => setD({ ...d, filas: [...d.filas, { que: "", cuanto: "", unidad: "und", precio: "" }] })}>Agregar material</button>
            <div className="grid grid-cols-3 gap-3">{campo("mano", "Mano de obra (COP)")}{campo("otros", "Otros costos (COP)")}{campo("margen", "Ganancia (%)")}</div>
            <dl role="status" data-guia="f-costo" className="space-y-1 border-t border-tiza/20 pt-3 text-[15px]">
              <div className="flex justify-between"><dt className="text-humo">Materiales</dt><dd>{pesos(materiales)} COP</dd></div>
              <div className="flex justify-between text-xl font-semibold"><dt>Costo de la prenda</dt><dd>{pesos(costo)} COP</dd></div>
              <div className="flex justify-between text-xl font-semibold text-rojo"><dt>Precio sugerido</dt><dd>{pesos(precio)} COP</dd></div>
            </dl>
            {aviso && <p className="text-[15px] text-rojo">{aviso}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
