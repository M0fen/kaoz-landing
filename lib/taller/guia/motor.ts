// El motor de la guía: lleva el paso, mira la mesa, reconoce lo que salió bien o mal y decide cuándo mostrar la pista.
// No dibuja nada: la tira y las señales leen de aquí.
import type { P } from "../trazos";
import { alrededor, armarRepaso, leccionDe, LECCIONES, pistaDe, quedo } from "./lecciones";
import { mira, type Escena, type Foto } from "./mira";
import { curso } from "./progreso";
import type { Leccion, Opcion, Paso, Pista, Texto } from "./tipos";

export type Mesa = { cargar: (e: Escena) => void; encuadrar: (c: [number, number, number, number]) => void };
export type Estado = {
  leccion: Leccion | null; n: number;
  fase: "cargando" | "paso" | "bien" | "fin" | "nada";
  /** Lo que salió bien; en fase «bien» es lo único que se lee. */
  logro: string;
  /** Espera a que ella toque «Seguir» (lo próximo cambia la mesa). */
  espera: boolean;
  fallo: string; di: string; nota: string;
  hechos: boolean[]; opciones: Opcion[]; malas: number[];
  pista: Pista; muestra: boolean;
  /** Lleva rato en el mismo punto: se le recuerda que hay pistas. */
  quieta: boolean;
  /** Pistas que pidió en los retos. */
  pistas: number;
  /** La pieza terminó: qué ejercicios salieron sin ayuda (repaso). */
  solas: number;
  puedeAtras: boolean; puedeRepetir: boolean; puedeReto: boolean;
};

const NADA: Estado = { leccion: null, n: 0, fase: "cargando", logro: "", espera: false, fallo: "", di: "", nota: "", hechos: [], opciones: [], malas: [], pista: {}, muestra: false, quieta: false, pistas: 0, solas: 0, puedeAtras: false, puedeRepetir: false, puedeReto: false };
const dice = (t: Texto | undefined, f: Foto, a: Foto) => (typeof t === "function" ? t(f, a) : t ?? "");
/** Lo que tarda en leerse una frase corta. */
const lectura = (t: string) => Math.max(1100, Math.min(3200, 500 + t.length * 38));
/** El dibujo resumido en un número, para saber si la mesa volvió a un punto por el que ya pasó. */
const resumen = (f: Foto) => { let h = f.els.length; for (const e of f.els) for (const n of e.p) h = (h * 31 + Math.round(n * 10)) | 0; return h; };
const RATO = 13_000, RATO_RETO = 40_000, ESPERA_GUARDADA = 250_000;

export function crearMotor(id: string) {
  const repaso = id === "repaso" ? armarRepaso(curso.ver().hechas, curso.ver().ejercicios) : null;
  const leccion = repaso ? (repaso.leccion.pasos.length ? repaso.leccion : null) : leccionDe(id) ?? null;
  let e: Estado = { ...NADA, leccion, fase: leccion ? "cargando" : "nada" }, a: Foto = mira.ver(), mesa: Mesa | null = null, quitar = () => {};
  let reloj: ReturnType<typeof setTimeout> | undefined, calma: ReturnType<typeof setTimeout> | undefined, seguirSolo: ReturnType<typeof setTimeout> | undefined;
  let llave = "", imanes = "", dicho = "", turno = 0, conPista = false, punto = "", vueltas = new Map<string, number>();
  const inicios: Record<number, Escena> = {}, oyentes = new Set<() => void>();
  const poner = (c: Partial<Estado>) => { if ((Object.keys(c) as (keyof Estado)[]).every((k) => Object.is(e[k], c[k]))) return; e = { ...e, ...c }; oyentes.forEach((f) => f()); };
  const paso = (): Paso => leccion!.pasos[e.n];
  const ponImanes = (q: P[]) => { const t = JSON.stringify(q); if (t !== imanes) { imanes = t; mira.poner({ imanes: q }); } };
  const marco = (c: Escena["encuadre"] | null) => mira.poner({ marco: c ?? null });
  const clave = (i: number) => `${id}.${leccion!.pasos[i].id}`;

  const contar = () => {
    clearTimeout(reloj);
    const p = paso();
    reloj = setTimeout(() => { if (e.fase !== "paso") return; if (p.reto) poner({ quieta: true }); else poner({ muestra: true }); }, p.reto ? RATO_RETO : RATO);
  };

  function revisar() {
    if (!leccion || e.fase !== "paso") return;
    const p = paso(), f = mira.ver();
    let pista: Pista = { senala: "g-repetir", di: "Algo quedó raro. Repite este paso." }, listo = false, fallo = "", hechos = e.hechos, opciones = e.opciones, di = e.di, nota = e.nota, q: P[] = [];
    // Un estado que nadie previó no puede tumbar la mesa: en ese caso la salida es repetir el paso
    try {
      q = p.imanes?.(f, a) ?? [];
      listo = quedo(p, f, a);
      // Si ya quedó, no hay nada más que señalar
      pista = listo ? {} : pistaDe(p, f, a);
      fallo = f.quieto && !listo ? p.error?.(f, a) ?? dicho : f.quieto ? dicho : e.fallo;
      const h = p.criterios?.map(([, ok]) => { try { return ok(f, a); } catch { return false; } }) ?? [];
      if (h.length !== hechos.length || h.some((x, i) => x !== hechos[i])) hechos = h;
      const o = p.pregunta?.(f, a) ?? [];
      if (JSON.stringify(o) !== JSON.stringify(opciones)) opciones = o;
      di = dice(p.di, f, a); nota = dice(p.nota, f, a);
    } catch { /* queda la pista de repetir */ }
    ponImanes(q);
    // Si siguiendo las pistas vuelve una y otra vez al mismo punto, esa pista no la está sacando de ahí
    if (e.muestra && f.quieto && !listo && !p.deshace && !p.en && (pista.gesto || pista.senala)) {
      const aqui = `${resumen(f)}|${JSON.stringify(pista)}`;
      if (aqui !== punto) { punto = aqui; vueltas.set(aqui, (vueltas.get(aqui) ?? 0) + 1); }
      if ((vueltas.get(aqui) ?? 0) > 6) pista = { senala: "g-repetir", di: "Empieza este paso otra vez y sigue la mano." };
    }
    const k = `${pista.senala ?? ""}|${pista.gesto?.t ?? ""}|${pista.di ?? ""}`;
    // En un reto cada pista sirve para una sola acción: hecha esa, vuelve a intentarlo sola
    const otra = k !== llave, muestra = otra && p.reto && llave !== "" ? false : e.muestra;
    if (otra) { llave = k; contar(); }
    poner({ pista: JSON.stringify(pista) === JSON.stringify(e.pista) ? e.pista : pista, fallo, hechos, opciones, di, nota, muestra, quieta: otra ? false : e.quieta });
    // Cuando escribe, cada tecla vuelve a contar la espera; en lo demás, la espera corre aunque la vista se siga moviendo
    if (p.calma || !listo || !f.quieto) { clearTimeout(calma); calma = undefined; }
    if (listo && f.quieto && !calma) calma = setTimeout(() => { calma = undefined; const g = mira.ver(); let ya = false; try { ya = e.fase === "paso" && g.quieto && quedo(p, g, a); } catch {} if (ya) logrado(); }, p.calma ?? 90);
  }

  function logrado() {
    const p = paso(), f = mira.ver(), sig = leccion!.pasos[e.n + 1];
    let logro = "";
    try { logro = dice(p.bien, f, a); } catch { logro = "Bien."; }
    clearTimeout(reloj); clearTimeout(calma); calma = undefined; ponImanes([]);
    curso.vista(clave(e.n));
    if (typeof navigator !== "undefined") navigator.vibrate?.(14);
    // Lo que haga mientras lee ya cuenta para el paso que sigue: se compara contra este momento
    a = f;
    const espera = Boolean(sig?.arranque);
    poner({ fase: "bien", logro, espera, fallo: "", muestra: false, quieta: false, solas: e.solas + (p.reto && !conPista ? 1 : 0), hechos: e.hechos.map(() => true) });
    if (!espera) seguirSolo = setTimeout(() => (sig ? entrar(e.n + 1, f) : terminar()), lectura(logro));
  }

  function terminar() {
    clearTimeout(seguirSolo);
    if (repaso) curso.repasado(repaso.ids, e.pistas === 0); else curso.terminar(id);
    poner({ fase: "fin" });
  }

  async function entrar(i: number, desde?: Foto, escena?: Escena | Promise<Escena>) {
    const mio = ++turno, p = leccion!.pasos[i];
    clearTimeout(reloj); clearTimeout(calma); clearTimeout(seguirSolo); calma = undefined;
    llave = ""; dicho = ""; conPista = false; punto = ""; vueltas = new Map();
    const s = escena ?? p.arranque?.();
    if (s) {
      if (s instanceof Promise) poner({ n: i, fase: "cargando", logro: "", di: "Preparando la mesa…", nota: "", fallo: "", muestra: false, pista: {} });
      let lista: Escena;
      try { lista = await s; } catch { if (mio === turno) poner({ n: i, fase: "nada", fallo: "No se pudo preparar la mesa. Revisa la conexión y vuelve a abrir la lección." }); return; }
      if (mio !== turno || !mesa) return;
      mesa.cargar(lista); marco(lista.encuadre ?? null);
      a = mira.ver(); inicios[i] = lista;
    } else {
      a = desde ?? mira.ver();
      const f = mira.ver();
      inicios[i] = { els: a.els, sel: a.sel, herr: "mover", iman: a.iman, nombre: a.nombre };
      if (p.encuadre) { try { const c = p.encuadre(f); mesa?.encuadrar(c); marco(c); inicios[i].encuadre = c; } catch {} }
    }
    // Los pasos que viven del historial (deshacer, rehacer) no se pueden volver a armar: para repetirlos se empieza de nuevo
    const enPaso = !p.en, reto = leccion!.pasos.at(-1)!, previo = leccion!.pasos[i - 1];
    poner({
      n: i, fase: "paso", logro: "", espera: false, fallo: "", malas: [], hechos: [], opciones: [], pista: {}, quieta: false,
      muestra: Boolean(p.nueva) && !curso.ver().vistas.includes(clave(i)),
      puedeRepetir: enPaso, puedeAtras: enPaso && i > 0 && Boolean(inicios[i - 1]) && !previo.en && !previo.deshace && !repaso,
      puedeReto: !repaso && !p.reto && Boolean(reto.arranque ?? reto.desde),
    });
    if (!repaso) { const t = JSON.stringify(a.els).length; curso.va(id, i, t < ESPERA_GUARDADA ? a.els : [], a.nombre); }
    revisar(); contar();
  }

  return {
    ver: () => e,
    oir(f: () => void) { oyentes.add(f); return () => { oyentes.delete(f); }; },
    empezar(m: Mesa) {
      if (!leccion) return;
      mesa = m; quitar(); quitar = mira.oir(revisar);
      // Si dejó la lección a medias, sigue donde iba
      const c = curso.ver().enCurso, p = c && c.id === id ? leccion.pasos[c.paso] : undefined;
      if (c && p && c.paso > 0 && (p.arranque || (!p.en && !p.deshace && c.els.length))) entrar(c.paso, undefined, p.arranque ? undefined : { els: c.els, herr: "mover", nombre: c.nombre ?? "Práctica", iman: false, encuadre: alrededor(c.els) });
      else entrar(0);
    },
    parar() { turno++; quitar(); clearTimeout(reloj); clearTimeout(calma); clearTimeout(seguirSolo); ponImanes([]); marco(null); },
    pedir() { const p = paso(); if (p.reto && !e.muestra) { conPista = true; poner({ pistas: e.pistas + 1 }); } poner({ muestra: true, quieta: false }); },
    seguir() { if (e.fase !== "bien") return; clearTimeout(seguirSolo); if (leccion!.pasos[e.n + 1]) entrar(e.n + 1, a); else terminar(); },
    responder(i: number) { if (e.fase !== "paso") return; const o = e.opciones[i], falta = paso().criterios?.find((_, j) => !e.hechos[j]); if (!o) return; if (falta) { dicho = `Antes de responder falta esto: ${falta[0][0].toLowerCase()}${falta[0].slice(1)}.`; return poner({ fallo: dicho }); }
      if (o.bien) return logrado();
      conPista = true; dicho = o.di ?? "No es esa."; poner({ malas: [...e.malas, i], fallo: dicho, pistas: e.pistas + (paso().reto ? 1 : 0) });
    },
    repetir() { const s = inicios[e.n], p = paso(); if (p.deshace) entrar(0); else if (s) entrar(e.n, undefined, p.arranque ? undefined : { ...s, encuadre: s.encuadre ?? mira.ver().marco ?? undefined }); },
    atras() { const s = inicios[e.n - 1]; if (s) entrar(e.n - 1, undefined, s); },
    alReto() { const i = leccion!.pasos.length - 1, p = leccion!.pasos[i]; entrar(i, undefined, p.arranque ? undefined : p.desde?.()); },
    deNuevo() { if (leccion) { poner({ pistas: 0, solas: 0 }); entrar(0); } },
  };
}
export type Motor = ReturnType<typeof crearMotor>;

/** La lección que sigue: la que dejó a medias, o la primera sin hacer. */
export function sigue(hechas: Record<string, number>, enCurso: { id: string } | null, tras = ""): Leccion | undefined {
  const van = LECCIONES.filter((l) => !l.extra), aMedias = enCurso && van.find((l) => l.id === enCurso.id && !hechas[l.id]), aqui = van.findIndex((l) => l.id === tras);
  // Al terminar una, la siguiente es la de adelante; las que se saltó quedan para después
  return (aqui >= 0 ? van.slice(aqui + 1).find((l) => !hechas[l.id]) : undefined) ?? (aMedias || van.find((l) => !hechas[l.id]));
}
