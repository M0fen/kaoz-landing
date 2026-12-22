"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { Contenido, Pantalla } from "@/lib/contenido";
import type { Foto } from "@/lib/cromo";
import { guardar, salir } from "./acciones";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const FORMATOS = ["Taller", "Probador", "Partida"];

const fecha = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });

async function subirArchivo(archivo: File): Promise<Foto> {
  if (archivo.size > 20 * 1024 * 1024) throw new Error("La foto pesa más de 20 MB. Prueba con una más liviana.");
  const { upload } = await import("@vercel/blob/client");
  const mapa = await createImageBitmap(archivo);
  const w = mapa.width;
  const h = mapa.height;
  mapa.close();
  const nombre = archivo.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60) || "foto.jpg";
  const blob = await upload(`doble-eme/${nombre}`, archivo, { access: "public", handleUploadUrl: "/api/admin/subir" });
  return { src: blob.url, w, h, alt: "" };
}

export function Panel({
  inicial,
  looksBase,
  almacenamiento,
  fotos,
  enVivo,
  abierto,
}: {
  enVivo: boolean;
  abierto: boolean;
  inicial: Contenido;
  looksBase: Foto[];
  almacenamiento: boolean;
  fotos: boolean;
}) {
  const [c, setC] = useState(inicial);
  const [cambios, setCambios] = useState(false);
  const [aviso, setAviso] = useState<{ error: boolean; texto: string }>({
    error: false,
    texto: inicial.actualizado ? `Guardado por última vez: ${fecha(inicial.actualizado)}` : "",
  });
  const [guardando, iniciar] = useTransition();
  const [vivo, setVivo] = useState(enVivo);

  // «Estoy en vivo» se guarda de una vez: no espera al botón de guardar
  const marcarVivo = (encender: boolean) =>
    iniciar(async () => {
      const nuevo = { ...c, vivoHasta: encender ? new Date(Date.now() + 6 * 3_600_000).toISOString() : "" };
      const r = await guardar(nuevo);
      if (r.ok) {
        setC(nuevo);
        setVivo(encender);
        setCambios(false);
        setAviso({ error: false, texto: encender ? "La página ya te muestra en vivo. Se apaga sola en 6 horas." : "La página ya no te muestra en vivo." });
      } else {
        setAviso({ error: true, texto: r.error ?? "No se pudo cambiar. Intenta de nuevo." });
      }
    });

  // «En pantalla»: manda una tarjeta al overlay sin esperar al botón de guardar
  const [mensajePantalla, setMensajePantalla] = useState("");
  const mandarAPantalla = (pedido: Omit<Pantalla, "id" | "hasta">) =>
    iniciar(async () => {
      const nuevo = { ...c, pantalla: { ...pedido, id: String(Date.now()), hasta: new Date(Date.now() + 35_000).toISOString() } };
      const r = await guardar(nuevo);
      if (r.ok) {
        setC(nuevo);
        setCambios(false);
        setAviso({ error: false, texto: "Va para el overlay: sale en unos segundos y dura unos 20." });
      } else {
        setAviso({ error: true, texto: r.error ?? "No se pudo mandar. Intenta de nuevo." });
      }
    });

  const cambiar = (f: (x: Contenido) => Contenido) => {
    setC((x) => f(x));
    setCambios(true);
  };
  const moverLook = (i: number, paso: number) =>
    cambiar((x) => {
      const looks = [...x.looks];
      const j = i + paso;
      if (j < 0 || j >= looks.length) return x;
      [looks[i], looks[j]] = [looks[j], looks[i]];
      return { ...x, looks };
    });

  const alGuardar = () =>
    iniciar(async () => {
      const r = await guardar(c);
      if (r.ok) {
        setCambios(false);
        setAviso({ error: false, texto: "Guardado. La página se actualiza en unos segundos." });
      } else {
        setAviso({ error: true, texto: r.error ?? "No se pudo guardar. Intenta de nuevo." });
      }
    });

  return (
    <main className="mx-auto max-w-2xl px-5 pb-44 pt-10 md:pt-16">
      <header className="flex items-start justify-between gap-6">
        <div>
          <h1 className="gotica text-6xl md:text-7xl">Panel</h1>
          <p className="mt-3 text-humo">Lo que cambies aquí sale en la página y en el overlay.</p>
        </div>
        <div className="flex flex-col items-end text-[15px] font-medium">
          <a className="enlace inline-flex min-h-11 items-center whitespace-nowrap" href="/" target="_blank" rel="noopener noreferrer">
            Ver la página
          </a>
          <a className="enlace inline-flex min-h-11 items-center whitespace-nowrap" href="/admin/guia">
            Guía de Kick
          </a>
          <a className="enlace inline-flex min-h-11 items-center whitespace-nowrap" href="/admin/taller">
            Taller de moldes
          </a>
          {!abierto && (
            <form action={salir}>
              <button type="submit" className="enlace inline-flex min-h-11 cursor-pointer items-center">
                Salir
              </button>
            </form>
          )}
        </div>
      </header>

      {abierto && (
        <p className="mt-8 border-l-4 border-rojo bg-[#140405] p-4 text-[15px] leading-relaxed">
          Este panel está abierto: cualquiera que tenga el enlace puede cambiar la página. Para cerrarlo, crea la variable
          ADMIN_PASSWORD en Vercel.
        </p>
      )}

      {!almacenamiento && (
        <p className="mt-8 border-l-4 border-rojo bg-[#140405] p-4 text-[15px] leading-relaxed">
          Puedes revisar el panel, pero todavía no guarda: falta conectar Vercel Blob en Vercel, en la pestaña Storage del
          proyecto.
        </p>
      )}

      <section className={`mt-10 p-5 ${vivo ? "bg-rojo text-noche" : "border border-tiza/25"}`}>
        <h2 className="gotica text-4xl">{vivo ? "Estás en vivo" : "¿Vas a transmitir?"}</h2>
        <p className="mt-2 text-[15px] leading-relaxed">
          {vivo
            ? "La página muestra «En vivo» y el reproductor de Kick. Apágalo al terminar; si se te olvida, se apaga solo."
            : "Tócalo al empezar el directo y la página mostrará «En vivo» con el reproductor de Kick."}
        </p>
        <button
          type="button"
          disabled={guardando || !almacenamiento}
          onClick={() => marcarVivo(!vivo)}
          className={`${vivo ? "boton-oscuro" : "boton-claro"} mt-4 cursor-pointer disabled:opacity-40`}
        >
          {vivo ? "Terminé el directo" : "Estoy en vivo"}
        </button>
      </section>

      <section className="mt-6 border-l-4 border-rojo bg-[#140405] p-4 text-[15px] leading-relaxed">
        <p className="font-semibold">¿Lag, o la cámara se pone negra al cambiar de escena?</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Termina el directo y cierra OBS.</li>
          <li>
            Descarga{" "}
            <a className="enlace" href="/kit/doble-eme-arreglar-obs.zip" download>
              Arreglar OBS
            </a>
            , ábrelo y dale Extraer todo.
          </li>
          <li>
            Doble clic en «Arreglar OBS Doble Eme». Si Windows avisa, toca Más información y Ejecutar de todas formas. Al terminar, OBS
            se abre solo, ya ajustado.
          </li>
        </ol>
      </section>

      <Seccion
        titulo="En pantalla"
        ayuda="Manda una tarjeta al overlay: sale en unos segundos y dura unos 20. En el chat, la gente también puede pedirlas con !redes, !encargo, !piezas y !horario."
      >
        <div className="flex flex-wrap gap-3">
          <button type="button" className="boton-claro cursor-pointer disabled:opacity-40" disabled={guardando || !almacenamiento} onClick={() => mandarAPantalla({ tipo: "redes" })}>
            Redes
          </button>
          <button type="button" className="boton-claro cursor-pointer disabled:opacity-40" disabled={guardando || !almacenamiento} onClick={() => mandarAPantalla({ tipo: "encargos" })}>
            Encargos
          </button>
          {c.horario.length > 0 && (
            <button type="button" className="boton-claro cursor-pointer disabled:opacity-40" disabled={guardando || !almacenamiento} onClick={() => mandarAPantalla({ tipo: "horario" })}>
              Horario
            </button>
          )}
        </div>
        {c.piezas.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {c.piezas.map((p, i) => (
              <button
                key={`${p.nombre}-${i}`}
                type="button"
                className="min-h-11 cursor-pointer border border-tiza/30 px-4 text-[15px] hover:border-tiza disabled:opacity-40"
                disabled={guardando || !almacenamiento}
                onClick={() => mandarAPantalla({ tipo: "pieza", pieza: i })}
              >
                {p.nombre}
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-3">
          <input
            className="campo"
            value={mensajePantalla}
            maxLength={60}
            placeholder="Mensaje corto, por ejemplo: Ya casi termino la manga"
            aria-label="Mensaje corto para el overlay"
            onChange={(e) => setMensajePantalla(e.target.value)}
          />
          <button
            type="button"
            className="boton-claro flex-none cursor-pointer disabled:opacity-40"
            disabled={guardando || !almacenamiento || !mensajePantalla.trim()}
            onClick={() => mandarAPantalla({ tipo: "mensaje", texto: mensajePantalla.trim() })}
          >
            Mostrar
          </button>
        </div>
      </Seccion>

      <Seccion titulo="Directo">
        <Campo id="tema" etiqueta="Tema de hoy" ayuda="Sale en la barra del overlay. Si lo dejas vacío, sale el nombre de la escena.">
          <input
            id="tema"
            className="campo"
            value={c.tema}
            maxLength={60}
            placeholder="Chaqueta de Cromo"
            onChange={(e) => cambiar((x) => ({ ...x, tema: e.target.value }))}
          />
        </Campo>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#ee1c25]"
            checked={c.anuncio.activo}
            onChange={(e) => cambiar((x) => ({ ...x, anuncio: { ...x.anuncio, activo: e.target.checked } }))}
          />
          Mostrar el próximo directo en la página
        </label>
        <Campo id="cuando" etiqueta="Cuándo">
          <input
            id="cuando"
            className="campo"
            value={c.anuncio.cuando}
            maxLength={60}
            placeholder="Jueves 7:00 p. m."
            onChange={(e) => cambiar((x) => ({ ...x, anuncio: { ...x.anuncio, cuando: e.target.value } }))}
          />
        </Campo>
        <Campo id="que" etiqueta="Qué va a hacer">
          <input
            id="que"
            className="campo"
            value={c.anuncio.texto}
            maxLength={140}
            placeholder="Cortamos el patrón de la chaqueta"
            onChange={(e) => cambiar((x) => ({ ...x, anuncio: { ...x.anuncio, texto: e.target.value } }))}
          />
        </Campo>
      </Seccion>

      <Seccion titulo="Horario" ayuda="Los días fijos de directo. Si no hay ninguno, la página no muestra horario.">
        <ul className="space-y-4">
          {c.horario.map((t, i) => (
            <li key={i} className="grid grid-cols-2 gap-3 border-b border-tiza/10 pb-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
              <Campo id={`dia-${i}`} etiqueta="Día">
                <select
                  id={`dia-${i}`}
                  className="campo"
                  value={t.dia}
                  onChange={(e) => cambiar((x) => ({ ...x, horario: x.horario.map((y, k) => (k === i ? { ...y, dia: e.target.value } : y)) }))}
                >
                  {DIAS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </Campo>
              <Campo id={`hora-${i}`} etiqueta="Hora">
                <input
                  id={`hora-${i}`}
                  className="campo"
                  value={t.hora}
                  maxLength={24}
                  placeholder="7:00 p. m."
                  onChange={(e) => cambiar((x) => ({ ...x, horario: x.horario.map((y, k) => (k === i ? { ...y, hora: e.target.value } : y)) }))}
                />
              </Campo>
              <Campo id={`formato-${i}`} etiqueta="Escena">
                <select
                  id={`formato-${i}`}
                  className="campo"
                  value={t.que}
                  onChange={(e) => cambiar((x) => ({ ...x, horario: x.horario.map((y, k) => (k === i ? { ...y, que: e.target.value } : y)) }))}
                >
                  {FORMATOS.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </Campo>
              <button
                type="button"
                className="enlace inline-flex min-h-11 cursor-pointer items-center self-end text-[15px] text-humo"
                onClick={() => cambiar((x) => ({ ...x, horario: x.horario.filter((_, k) => k !== i) }))}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="enlace mt-2 inline-flex min-h-11 cursor-pointer items-center text-[15px] font-medium"
          onClick={() => cambiar((x) => ({ ...x, horario: [...x.horario, { dia: "Lunes", hora: "", que: "Taller" }] }))}
        >
          Agregar un día
        </button>
      </Seccion>

      <Seccion titulo="Sobre ella" ayuda="Con texto, la página muestra la sección «La diseñadora». Deja una línea en blanco entre párrafos.">
        <Campo id="sobre" etiqueta="Texto">
          <textarea
            id="sobre"
            className="campo"
            value={c.sobre.texto}
            maxLength={1500}
            rows={6}
            onChange={(e) => cambiar((x) => ({ ...x, sobre: { ...x.sobre, texto: e.target.value } }))}
          />
        </Campo>
        <div className="flex flex-wrap items-center gap-5">
          {c.sobre.foto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.sobre.foto.src} alt="" className="h-28 w-auto bg-[#111] object-cover" />
          )}
          <SubirFoto
            etiqueta={c.sobre.foto ? "Cambiar foto" : "Subir foto"}
            activo={fotos}
            alSubir={(f) => cambiar((x) => ({ ...x, sobre: { ...x.sobre, foto: { ...f, alt: "Doble Eme en su taller" } } }))}
          />
          {c.sobre.foto && (
            <button
              type="button"
              className="enlace inline-flex min-h-11 cursor-pointer items-center text-[15px] text-humo"
              onClick={() => cambiar((x) => ({ ...x, sobre: { ...x.sobre, foto: null } }))}
            >
              Quitar foto
            </button>
          )}
        </div>
      </Seccion>

      <Seccion titulo="Portada" ayuda="Las fotos grandes del inicio: tuyas o de tus prendas. Hasta tres, verticales. En celular solo se ve la primera. Si no hay ninguna, salen tres prendas de Cromo.">
        <ul className="grid grid-cols-3 gap-3">
          {c.portada.map((f, i) => (
            <li key={f.src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.src} alt="" className="aspect-[3/4] w-full bg-[#111] object-cover" />
              <div className="flex flex-wrap gap-x-4 text-[15px]">
                {i > 0 && (
                  <button
                    type="button"
                    className="enlace inline-flex min-h-11 cursor-pointer items-center"
                    onClick={() =>
                      cambiar((x) => {
                        const portada = [...x.portada];
                        [portada[i - 1], portada[i]] = [portada[i], portada[i - 1]];
                        return { ...x, portada };
                      })
                    }
                  >
                    Antes
                  </button>
                )}
                <button
                  type="button"
                  className="enlace inline-flex min-h-11 cursor-pointer items-center text-humo"
                  onClick={() => cambiar((x) => ({ ...x, portada: x.portada.filter((_, k) => k !== i) }))}
                >
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ul>
        {c.portada.length < 3 && (
          <SubirFoto
            etiqueta="Agregar foto"
            activo={fotos}
            alSubir={(f) => cambiar((x) => ({ ...x, portada: [...x.portada, { ...f, alt: "Doble Eme" }].slice(0, 3) }))}
          />
        )}
      </Seccion>

      <Seccion titulo="Piezas en venta" ayuda="Lo que tienes listo para vender. Cada pieza sale en la página con su precio y un botón para pedirla por WhatsApp.">
        <ul className="space-y-5">
          {c.piezas.map((pz, i) => (
            <li key={pz.foto.src} className="flex gap-4 border-b border-tiza/10 pb-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pz.foto.src} alt="" className="h-28 w-20 flex-none bg-[#111] object-cover" />
              <div className="min-w-0 flex-1 space-y-3">
                <Campo id={`pz-nombre-${i}`} etiqueta="Nombre">
                  <input
                    id={`pz-nombre-${i}`}
                    className="campo"
                    value={pz.nombre}
                    maxLength={60}
                    placeholder="Camiseta Eskarabajo"
                    onChange={(e) => cambiar((x) => ({ ...x, piezas: x.piezas.map((y, k) => (k === i ? { ...y, nombre: e.target.value } : y)) }))}
                  />
                </Campo>
                <div className="grid grid-cols-2 gap-3">
                  <Campo id={`pz-precio-${i}`} etiqueta="Precio en pesos">
                    <input
                      id={`pz-precio-${i}`}
                      className="campo"
                      inputMode="numeric"
                      value={pz.precio ? String(pz.precio) : ""}
                      placeholder="90000"
                      onChange={(e) =>
                        cambiar((x) => ({
                          ...x,
                          piezas: x.piezas.map((y, k) => (k === i ? { ...y, precio: Number(e.target.value.replace(/\D/g, "").slice(0, 8)) } : y)),
                        }))
                      }
                    />
                  </Campo>
                  <Campo id={`pz-nota-${i}`} etiqueta="Tallas o nota">
                    <input
                      id={`pz-nota-${i}`}
                      className="campo"
                      value={pz.nota}
                      maxLength={80}
                      placeholder="S, M, L"
                      onChange={(e) => cambiar((x) => ({ ...x, piezas: x.piezas.map((y, k) => (k === i ? { ...y, nota: e.target.value } : y)) }))}
                    />
                  </Campo>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 text-[15px]">
                  <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      className="h-5 w-5 accent-[#ee1c25]"
                      checked={pz.agotada}
                      onChange={(e) => cambiar((x) => ({ ...x, piezas: x.piezas.map((y, k) => (k === i ? { ...y, agotada: e.target.checked } : y)) }))}
                    />
                    Agotada
                  </label>
                  <button
                    type="button"
                    className="enlace inline-flex min-h-11 cursor-pointer items-center text-humo"
                    onClick={() => cambiar((x) => ({ ...x, piezas: x.piezas.filter((_, k) => k !== i) }))}
                  >
                    Quitar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <SubirFoto
          etiqueta="Agregar pieza"
          activo={fotos}
          alSubir={(f) => cambiar((x) => ({ ...x, piezas: [...x.piezas, { foto: f, nombre: "", precio: 0, nota: "", agotada: false }] }))}
        />
        {c.piezas.some((pz) => !pz.nombre.trim()) && <p className="text-sm text-rojo">Ponle nombre a cada pieza; las que no tengan nombre no se guardan.</p>}
      </Seccion>

      <Seccion titulo="Lookbook" ayuda="Si la lista está vacía, la página muestra los looks de Cromo. La descripción sale debajo de cada foto.">
        {c.looks.length === 0 && (
          <button
            type="button"
            className="enlace inline-flex min-h-11 cursor-pointer items-center text-[15px] font-medium"
            onClick={() => cambiar((x) => ({ ...x, looks: looksBase }))}
          >
            Empezar con los looks de Cromo
          </button>
        )}
        <ul className="space-y-5">
          {c.looks.map((f, i) => (
            <li key={f.src} className="flex gap-4 border-b border-tiza/10 pb-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.src} alt="" className="h-28 w-20 flex-none bg-[#111] object-cover" />
              <div className="min-w-0 flex-1">
                <Campo id={`look-${i}`} etiqueta="Descripción">
                  <input
                    id={`look-${i}`}
                    className="campo"
                    value={f.alt}
                    maxLength={140}
                    placeholder="Chaqueta de retazos"
                    onChange={(e) => cambiar((x) => ({ ...x, looks: x.looks.map((y, k) => (k === i ? { ...y, alt: e.target.value } : y)) }))}
                  />
                </Campo>
                <div className="mt-1 flex flex-wrap gap-x-5 text-[15px]">
                  <button type="button" disabled={i === 0} className="enlace inline-flex min-h-11 cursor-pointer items-center disabled:opacity-30" onClick={() => moverLook(i, -1)}>
                    Subir
                  </button>
                  <button
                    type="button"
                    disabled={i === c.looks.length - 1}
                    className="enlace inline-flex min-h-11 cursor-pointer items-center disabled:opacity-30"
                    onClick={() => moverLook(i, 1)}
                  >
                    Bajar
                  </button>
                  <button
                    type="button"
                    className="enlace inline-flex min-h-11 cursor-pointer items-center text-humo"
                    onClick={() => cambiar((x) => ({ ...x, looks: x.looks.filter((_, k) => k !== i) }))}
                  >
                    Quitar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <SubirFoto etiqueta="Agregar foto" activo={fotos} alSubir={(f) => cambiar((x) => ({ ...x, looks: [...x.looks, f] }))} />
      </Seccion>

      <Seccion titulo="Encargos">
        <Campo id="encargos" etiqueta="Texto">
          <textarea
            id="encargos"
            className="campo"
            value={c.encargos.texto}
            maxLength={400}
            rows={4}
            onChange={(e) => cambiar((x) => ({ ...x, encargos: { ...x.encargos, texto: e.target.value } }))}
          />
        </Campo>
        <Campo id="mensaje" etiqueta="Mensaje de WhatsApp" ayuda="Lo que aparece escrito cuando alguien toca «Escribir por WhatsApp».">
          <input
            id="mensaje"
            className="campo"
            value={c.encargos.mensaje}
            maxLength={200}
            onChange={(e) => cambiar((x) => ({ ...x, encargos: { ...x.encargos, mensaje: e.target.value } }))}
          />
        </Campo>
      </Seccion>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-tiza/15 bg-noche/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-5 py-3">
          <p role="status" className={`text-[15px] leading-snug ${aviso.error ? "text-rojo" : "text-humo"}`}>
            {cambios ? "Tienes cambios sin guardar." : aviso.texto}
          </p>
          <button
            type="button"
            onClick={alGuardar}
            disabled={guardando || !almacenamiento || !cambios}
            className="boton-claro flex-none cursor-pointer disabled:cursor-default disabled:opacity-40"
          >
            {guardando ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </div>
    </main>
  );
}

function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: ReactNode }) {
  return (
    <section className="mt-14 border-t border-tiza/15 pt-8">
      <h2 className="gotica text-4xl md:text-5xl">{titulo}</h2>
      {ayuda && <p className="mt-3 text-[15px] leading-relaxed text-humo">{ayuda}</p>}
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  );
}

function Campo({ id, etiqueta, ayuda, children }: { id: string; etiqueta: string; ayuda?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[15px] font-semibold">
        {etiqueta}
      </label>
      {ayuda && <p className="mt-1 text-sm text-humo">{ayuda}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function SubirFoto({ etiqueta, activo, alSubir }: { etiqueta: string; activo: boolean; alSubir: (f: Foto) => void }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  return (
    <div>
      <label className={`subir inline-flex min-h-11 items-center border border-tiza/40 px-4 text-[15px] font-medium ${activo ? "cursor-pointer hover:border-tiza" : "opacity-40"}`}>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={!activo || subiendo}
          onChange={async (e) => {
            const archivo = e.target.files?.[0];
            e.target.value = "";
            if (!archivo) return;
            setSubiendo(true);
            setError("");
            try {
              alSubir(await subirArchivo(archivo));
            } catch (err) {
              setError((err as Error).message || "No se pudo subir la foto.");
            } finally {
              setSubiendo(false);
            }
          }}
        />
        {subiendo ? "Subiendo…" : etiqueta}
      </label>
      {!activo && <p className="mt-2 text-sm text-humo">Para subir fotos falta conectar Vercel Blob (gratis) en el proyecto.</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-rojo">
          {error}
        </p>
      )}
    </div>
  );
}
