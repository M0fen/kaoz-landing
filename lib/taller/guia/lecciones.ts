// El curso: Eme hace una falda evasé de principio a fin y cada lección cierra con un reto sin ayuda.
// Cada paso sabe tres cosas: si ya quedó (listo), qué sigue desde donde esté (pista) y qué salió mal (error).
import { enCm, letrero, separa, tramosDe } from "../cotas";
import type { FichaDatos, Molde, Trazo } from "../datos";
import { esMedida, puestasDe, separado } from "../medir";
import { combada, leer, sePuedeUnir, tramos, unir } from "../puntos";
import { alTrazo, aMedida, bordeEn, caja, cerrado, desdoblar, distancia, escalar, largo, puntos, vuelta, type P } from "../trazos";
import {
  bajaCintura, BAJA, casi, comoEspalda, conPinzas, conVuelo, curvada, dims, dondeTocar, enCintura, enCostado, entero, flecha, grupoDe, libre, lista, mayor, MEDIO, NEGRO, nuevos, origen, pieza, piezas, pinzas, pretina, ROJO, ruedo, simetrica,
} from "./falda";
import type { Foto } from "./mira";
import type { Gesto, Leccion, Paso, Pista } from "./tipos";

// ---------- Cómo se dicen los números ----------
export const cm = (mm: number) => enCm(mm).replace(/,0$/, "");
export const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;
export const metros = (mm: number) => (mm / 1000).toFixed(2).replace(".", ",");
const hizo = (f: Foto, a: Foto, k: string) => (f.hitos[k] ?? 0) > (a.hitos[k] ?? 0);
const lejos = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cerca = (a: P, b: P, tol: number) => lejos(a, b) <= tol;

// ---------- Desvíos: qué hacer antes, según cómo esté la mesa ----------
const MODOS = ["desdoblar", "pinza", "vuelo", "curvar", "calibrar", "recortar", "puntos"];
const salir = (f: Foto): Pista => (f.herr === "puntos" ? { senala: "pt-listo", di: "Toca Listo para salir de los puntos." } : { senala: "cancelar" });
/** Primero la herramienta. */
const usa = (f: Foto, h: string): Pista | null => (f.herr === h ? null : { senala: `h-${h}` });
/** ¿Lo elegido es ese elemento, o la misma pieza por otra de sus líneas? (Un molde base trae contorno de costura y de corte.) */
const esLaMisma = (f: Foto, e: Trazo) => { const s = f.els.find((x) => x.id === f.sel); return Boolean(s) && (s!.id === e.id || Boolean(s!.k && s!.k === e.k && cerrado(s!) && cerrado(e))); };
/** Primero elegir el elemento. */
function elige(f: Foto, e?: Trazo): Pista | null {
  if (!e || esLaMisma(f, e)) return null;
  const d = dondeTocar(e, f.els, f.vista.k);
  if (!d.ok) return { senala: "g-repetir", di: "Quedó tapada por otra cosa. Repite este paso para empezar limpio." };
  return f.herr !== "mover" ? { senala: "h-mover", di: "Primero elígela: toca Mover." } : { gesto: { t: "toca", p: d.p }, di: e.t === "nota" ? "Toca la etiqueta para elegirla." : e.t === "foto" ? "Toca la foto para elegirla." : cerrado(e) ? "Toca la pieza para elegirla." : "Toca la línea para elegirla." };
}
/** Una opción de las que salen abajo al elegir algo. */
const opcion = (f: Foto, e: Trazo | undefined, clave: string, mas: Pista = {}): Pista => (MODOS.includes(f.herr) ? salir(f) : elige(f, e) ?? { senala: clave, ...mas });
/** Una herramienta de pieza (Curvar lado, Pinza…): si ya está puesta sobre esa pieza, no falta nada. */
const conPieza = (f: Foto, e: Trazo | undefined, h: string, clave = h): Pista | null => (f.herr === h && (!e || esLaMisma(f, e)) ? null : opcion(f, e, clave));
/** El panel de Tallas abierto sobre esa pieza. */
const conTallas = (f: Foto, e: Trazo | undefined): Pista | null => (f.tallas && e && esLaMisma(f, e) && !MODOS.includes(f.herr) ? null : opcion(f, e, "tallas"));
const toca = (p: P, di?: string): Pista => ({ gesto: { t: "toca", p }, ...(di ? { di } : {}) });
const arrastra = (de: P, a: P): Pista => ({ gesto: { t: "arrastra", de, a } as Gesto });
const DESHACER: Pista = { senala: "deshacer" };
/** El punto, metido en lo que se alcanza a ver de la mesa: un gesto que se sale de la pantalla no se puede seguir. */
const aLaVista = (f: Foto, [x, y]: P): P => { const { x: vx, y: vy, k } = f.vista, m = 34 / k, dentro = (v: number, a: number, b: number) => Math.min(Math.max(v, a + m), Math.max(a + m, b - m)); return [dentro(x, -vx / k, (f.tam[0] - vx) / k), dentro(y, -vy / k, (f.tam[1] - vy) / k)]; };

/** Algo que no era de este paso: una pieza que se fue, que sobra o que cambió de forma. */
function ajeno(p: Paso, f: Foto, a: Foto): string {
  const antes = a.els.filter(cerrado);
  if (!p.quita && antes.some((e) => !f.els.some((x) => x.id === e.id))) return "Se fue una pieza.";
  if (!p.quita && a.els.some((e) => e.t === "foto" && !f.els.some((x) => x.id === e.id))) return "Se fue la foto.";
  if (a.els.some((e) => e.t === "foto") && nuevos(f.els, a.els).some((e) => e.t === "foto")) return "Hay otra foto encima.";
  if (!p.escala && a.els.some((e) => { const x = e.t === "foto" ? f.els.find((y) => y.id === e.id) : undefined; return x && (Math.abs(x.p[2] - e.p[2]) > 1 || Math.abs(x.p[3] - e.p[3]) > 1); })) return "La foto cambió de tamaño.";
  if (!p.nace && nuevos(f.els, a.els).some(cerrado)) return "Sobra una pieza.";
  return !p.moldea && antes.some((e) => { const x = f.els.find((y) => y.id === e.id); return x && !mismaForma(x, e); }) ? "Cambió la forma de una pieza." : "";
}
/** ¿El paso quedó hecho? Con lo pedido bien y sin haber dañado lo demás: así el siguiente arranca limpio. */
export const quedo = (p: Paso, f: Foto, a: Foto): boolean => p.listo(f, a) && (Boolean(p.en) || !ajeno(p, f, a));

/** Lo siguiente, contando con que ella puede haber abierto otra cosa o deshecho de más. */
export function pistaDe(p: Paso, f: Foto, a: Foto): Pista {
  if (f.corte && p.en !== "corte") return { senala: "c-cerrar", di: "Vuelve a la mesa." };
  if (f.ficha && p.en !== "ficha") return { senala: "f-cerrar", di: "Vuelve a la mesa." };
  if (f.imprime && p.en !== "imprime") return { senala: "i-cerrar", di: "Vuelve a la mesa." };
  if (f.copia) return p.en === "copia" || p.copia ? p.pista(f, a) : { senala: "p-cerrar", di: "Vuelve a la mesa." };
  if (p.en === "corte" && f.corte) return f.corte.n > 0 && f.corte.cant.every((c) => !c) ? { senala: "c-mas-1", di: "No quedó ninguna pieza en la tela. Suma una." } : p.pista(f, a);
  if (p.en === "ficha" && f.ficha) return p.pista(f, a);
  if (p.en === "imprime" && f.imprime) return f.imprime.papel !== "carta" ? { senala: "i-carta", di: "Vuelve a poner papel carta." } : p.pista(f, a);
  if (f.ayuda) return { senala: "ayuda-cerrar", di: "Cierra la ayuda para seguir." };
  // En qué punto del historial empezó el paso. Si deshizo de más y siguió por otro lado, ese punto ya no existe
  const inicio = f.pila.lastIndexOf(a.els), adelante = inicio >= 0 ? f.i - inicio : 0;
  if (!p.deshace && adelante < 0) return { senala: "rehacer", di: "Deshiciste un paso de más. Toca Rehacer." };
  // Se deshace; si ya pasó mucho desde entonces, sale mejor repetir el paso
  const arregla = (que: string): Pista => (adelante > 0 && adelante <= 3 ? { senala: "deshacer", di: `${que} Toca Deshacer.` } : { senala: "g-repetir", di: `${que} Repite este paso para dejarla como estaba.` }), otro = ajeno(p, f, a);
  if (otro) return arregla(otro);
  // En un paso que moldea de una sola vez, la pieza está como estaba o ya quedó bien: cualquier otra cosa se deshace
  if (p.moldea === true && a.els.some((e) => { const x = f.els.find((y) => y.id === e.id); return cerrado(e) && x && !mismaForma(x, e); })) return arregla("Así no era.");
  if (p.en) return p.en === "corte" ? { senala: "corte", di: "Abre el Plano de corte." } : p.en === "ficha" ? { senala: "ficha", di: "Abre la Ficha técnica." } : p.en === "copia" ? { senala: "copiar", di: "Abre «Copiar una prenda»." } : f.menu ? { senala: "e-papel", di: "Elige «Imprimir a tamaño real»." } : { senala: "exportar", di: "Toca Exportar." };
  const q = p.pista(f, a);
  // Deshacer sirve mientras haya algo de este paso que deshacer; si no, se empieza limpio
  if (q.senala === "deshacer" && !p.deshace && !f.tmp && (inicio >= 0 ? adelante <= 0 : f.i === 0)) return { senala: "g-repetir", di: "Repite este paso para empezar limpio." };
  const g = q.gesto, puntosG = g?.t === "toca" ? [g.p] : g?.t === "arrastra" ? [g.de, g.a] : g?.t === "traza" ? g.q : [];
  if (f.quieto && puntosG.some((m) => !seVe(f, m))) return { senala: "vertodo", di: "Lo que sigue quedó fuera de la vista. Toca Ver todo." };
  // De muy lejos un dedo tapa la pieza entera y no hay forma de atinarle a un punto. Si «Ver todo» no acerca (hay algo regado lejos), se empieza limpio
  if (f.quieto && f.marco && puntosG.length) {
    const [x, y, w, h] = f.marco, c = [[x, y, x + w, y + h], ...f.els.map(caja)], cabe = (w: number, h: number) => Math.min(f.tam[0] / Math.max(50, w), f.tam[1] / Math.max(50, h)) * 0.94, justo = cabe(w, h) * 0.5;
    if (f.vista.k < justo) {
      if (cabe(Math.max(...c.map((q) => q[2])) - Math.min(...c.map((q) => q[0])), Math.max(...c.map((q) => q[3])) - Math.min(...c.map((q) => q[1]))) > justo) return { senala: "vertodo", di: "Está muy lejos para atinarle. Toca Ver todo." };
      // Repetir encuadra el sitio de trabajo: solo sirve si lo que sigue pasa ahí
      if (puntosG.every(([a, b]) => a > x && b > y && a < x + w && b < y + h)) return { senala: "g-repetir", di: "Está muy lejos para atinarle. Repite este paso y queda a la mano." };
    }
  }
  return q;
}
/** Igual salvo que la hayan corrido de sitio. */
const mismaForma = (x: Trazo, o: Trazo) => x.t !== o.t || x.p.length !== o.p.length ? false : x.t === "elipse" ? Math.abs(x.p[2] - o.p[2]) < 0.4 && Math.abs(x.p[3] - o.p[3]) < 0.4 : o.p.every((v, i) => Math.abs(x.p[i] - v - (x.p[i % 2] - o.p[i % 2])) < 0.4);
const seVe = (f: Foto, [x, y]: P, m = 4) => { const X = f.vista.x + x * f.vista.k, Y = f.vista.y + y * f.vista.k; return X > m && Y > m && X < f.tam[0] - m && Y < f.tam[1] - m; };

/** Un punto del trazado original de la falda, llevado a donde esté ahora. */
const en = (e: Trazo, [x, y]: P): P => { const [ox, oy] = origen(e); return [ox + x, oy + y]; };
/** La mitad del lado izquierdo. */
const izquierda = (e: Trazo): P => { const c = caja({ ...e, m: 0 }); return [c[0], (c[1] + c[3]) / 2]; };
/** ¿El lado izquierdo es el recto de arriba abajo, el del doblez? Si volteó o deformó la pieza, ya no. */
const dobla = (e: Trazo) => { const m = izquierda(e), q = bordeEn(e, m).p; return q.every((p) => Math.abs(p[0] - m[0]) < 1.5); };

// ---------- Marcar una pieza punto por punto ----------
const puestos = (f: Foto): P[] => (f.tmp?.t === "pieza" ? puntos({ ...f.tmp, t: "linea" }) : []);
function marcar(f: Foto, q: P[], tol = 6): Pista {
  const m = usa(f, "pieza");
  if (m) return m;
  const van = puestos(f), malo = van.findIndex((p, i) => !q[i] || !cerca(p, q[i], tol));
  if (malo >= 0) return { senala: "deshacer", di: q[malo] ? `Ese punto cayó lejos del ${malo + 1}. Toca Deshacer.` : "Sobra un punto. Toca Deshacer." };
  if (van.length < q.length && sePega(f, q[van.length])) return { senala: "iman", di: "Imán se está pegando a otra raya. Apágalo." };
  return van.length < q.length ? toca(q[van.length], `Toca el punto ${van.length + 1}.`) : toca(q[0], "Toca otra vez el 1 para cerrar.");
}
/** ¿El imán se llevaría ese punto para la punta o el borde de otra raya? */
const sePega = (f: Foto, m: P) => f.iman && !f.imanes.some((p) => cerca(p, m, 0.5)) && f.els.some((e) => {
  if (e.t === "foto" || e.t === "nota" || e.t === "sello" || e.t === "elipse" || esMedida(e)) return false;
  const d = e.f ? 0 : distancia({ ...e, m: 0 }, m);
  return (d > 1 && d < 10 / f.vista.k) || puntos({ ...e, t: "linea" }).some((p) => lejos(p, m) > 1 && lejos(p, m) < 14 / f.vista.k);
});
const siguiente = (f: Foto, q: P[]): P[] => { const n = puestos(f).length; return [q[n < q.length ? n : 0]]; };

// ---------- Escenas ----------
const sinNotas = (els: Trazo[]) => els.filter((e) => e.t !== "nota");
/** La falda sobre su tela, con precio o repartida en hojas carta: así se reconoce cada lección de un vistazo. */
const enLaTela = (): Trazo[] => [{ ...pieza("tela", [[-350, -210], [1000, -210], [1000, 560], [-350, 560]]), c: ROJO, w: 3 }, ...sinNotas(falda())];
const conPrecio = (): Trazo[] => [...sinNotas(lista()), { id: "precio", t: "nota", c: ROJO, z: 118, s: "$119.000", p: [-265, 660] }];
const enHojas = (): Trazo[] => [...sinNotas(falda()), ...[-120, 75, 270, 465, 660, 855].map((x): Trazo => ({ id: `v${x}`, t: "linea", c: "#8f8f96", g: true, w: 1, p: [x, -200, x, 550] })), ...[50, 300].map((y): Trazo => ({ id: `h${y}`, t: "linea", c: "#8f8f96", g: true, w: 1, p: [-315, y, 955, y] }))];
const falda = (): Trazo[] => [...lista(), ...comoEspalda(lista(), 640), ...pretina(-55, -150)];
const E_UNA: [number, number, number, number] = [-320, -45, 640, 585];
const E_DOS: [number, number, number, number] = [-310, -45, 1270, 585];
const E_TODO: [number, number, number, number] = [-310, -175, 1270, 715];
const ola = (id: string, c: string, x0: number, y0: number, w: number, h: number, giro = 0): Trazo => ({ id, t: "trazo", c, p: Array.from({ length: 25 }, (_, i): P => { const t = i / 24; return [x0 + w * t, y0 + Math.sin(t * Math.PI * 2) * h + giro * t]; }).flat().map((n) => Math.round(n * 10) / 10) });
/** La ficha de la falda ya llena, para quien va directo al reto del precio. */
const CUENTAS: FichaDatos = { ref: "", talla: "", descripcion: "", pasos: "", foto: "", filas: [{ que: "Tela principal", cuanto: "0,9", unidad: "m", precio: "28000" }, { que: "Hilo", cuanto: "1", unidad: "und", precio: "3500" }, { que: "Cierre", cuanto: "1", unidad: "und", precio: "2500" }], mano: "35000", otros: "", margen: "100" };
const GARABATO: P[] = Array.from({ length: 41 }, (_, i): P => { const t = i / 40; return [90 + t * 210 + Math.cos(t * Math.PI * 6) * 26, 130 + Math.sin(t * Math.PI * 6) * 46]; });
const elDe = (f: Foto, id: string) => f.els.find((e) => e.id === id);
const ultima = (f: Foto) => piezas(f.els).at(-1);

// ---------- Ejercicios que sirven de reto y de repaso, con medidas que cambian ----------
export function bolsillo(w: number, h: number, m: number): Paso {
  return {
    id: "bolsillo", reto: true, nace: true, moldea: "varias", di: `Haz un bolsillo de ${cm(w)} × ${cm(h)} cm con ${cm(m)} cm de margen.`, nota: "Con Rectángulo y sus medidas exactas.",
    arranque: () => ({ els: [], herr: "mover", iman: false, encuadre: [0, 0, 420, 270] }),
    criterios: [
      [`${cm(w)} cm de ancho`, (f) => piezas(f.els).some((e) => casi(dims(e)[0], w, 1))],
      [`${cm(h)} cm de alto`, (f) => piezas(f.els).some((e) => casi(dims(e)[1], h, 1))],
      [`Margen de ${cm(m)} cm`, (f) => piezas(f.els).some((e) => e.m === m)],
    ],
    listo: (f) => piezas(f.els).some((e) => casi(dims(e)[0], w, 1) && casi(dims(e)[1], h, 1) && e.m === m),
    pista: (f) => {
      const e = ultima(f);
      if (!e) return usa(f, "rect") ?? arrastra([130, 60], [250, 190]);
      if (!casi(dims(e)[0], w, 1)) return opcion(f, e, "ancho", { escribe: cm(w) });
      if (!casi(dims(e)[1], h, 1)) return opcion(f, e, "alto", { escribe: cm(h) });
      return opcion(f, e, "margen", { elige: [String(m), `${(m / 10).toFixed(1).replace(".", ",")} cm`] });
    },
    bien: `Bolsillo de ${cm(w)} × ${cm(h)} cm, listo para cortar.`,
  };
}

/** Media pieza (canesú de espalda) que hay que dejar entera. */
export function mediaAEntera(m: number): Paso {
  const Q: P[] = [[0, 0], [75, -22], [190, 18], [200, 130], [0, 130]];
  const ok = (e: Trazo) => casi(dims(e)[0], 400, 3) && simetrica(e);
  return {
    id: "media", reto: true, moldea: "varias", di: `Este es medio canesú. Déjalo entero y con ${cm(m)} cm de margen.`, nota: "El doblez va a la izquierda, por el lado recto.",
    arranque: () => ({ els: [pieza("media", Q)], herr: "mover", iman: false, encuadre: [-240, -60, 480, 225] }),
    criterios: [["Está entero, igual a los dos lados", (f) => piezas(f.els).some(ok)], [`Margen de ${cm(m)} cm`, (f) => piezas(f.els).some((e) => e.m === m)]],
    listo: (f) => piezas(f.els).some((e) => ok(e) && e.m === m),
    pista: (f, a) => { const e = elDe(f, "media"), o = elDe(a, "media"); return !e || !o || (!ok(e) && !(mismaForma(e, o) && dobla(e))) ? DESHACER : !ok(e) ? conPieza(f, e, "desdoblar") ?? toca(izquierda(e)) : opcion(f, e, "margen", { elige: [String(m), `${(m / 10).toFixed(1).replace(".", ",")} cm`] }); },
    error: (f) => { const e = elDe(f, "media"); return e && !ok(e) && (dims(e)[0] > 203 || dims(e)[1] > 156) ? "Se reflejó por otro lado. Deshaz y toca el de la izquierda." : null; },
    bien: "De medio canesú a canesú entero.",
  };
}

/** El eje de cada pinza, medido desde el centro de la cintura. */
const ejes = (f: Foto, a?: Foto) => { const d = elDe(f, "delantero"), [ox, oy] = d ? origen(d) : [0, 0]; return (a ? nuevos(pinzas(f.els), a.els) : pinzas(f.els)).map((e) => ({ x: e.p[0] - ox, y: e.p[1] - oy, l: largo(e) })); };
/** A qué lado y a qué distancia quedó la primera pinza (la última que había al empezar). */
const primera = (a: Foto) => ejes(a).at(-1)?.x ?? -100;
/** Ancho de la pinza que tiene ese eje: distancia entre sus dos patas en el borde. */
const boca = (f: Foto, eje: Trazo) => { const punta: P = [eje.p[2], eje.p[3]], patas = f.els.filter((e) => e.t === "linea" && e.id !== eje.id && e.p.length === 4 && cerca([e.p[2], e.p[3]], punta, 1)); return patas.length >= 2 ? lejos([patas[0].p[0], patas[0].p[1]], [patas[1].p[0], patas[1].p[1]]) : 0; };
export function dosPinzas(ancho: number, hondo: number): Paso {
  const buenas = (f: Foto) => pinzas(f.els).filter((e) => casi(boca(f, e), ancho, 1.5) && casi(largo(e), hondo, 2) && ejes(f).some((v) => casi(v.l, largo(e), 0.1) && v.y < 60));
  return {
    id: "pinzas", reto: true, di: `Ponle dos pinzas de ${cm(ancho)} × ${cm(hondo)} cm en la cintura.`, nota: "A la misma distancia del centro.",
    arranque: () => ({ els: [curvada()], herr: "mover", iman: false, encuadre: E_UNA }),
    imanes: (f) => { const e = elDe(f, "delantero"), x = ejes(f)[0]?.x; return e && x !== undefined ? [enCintura(e, -x)] : []; },
    criterios: [[`Dos pinzas de ${cm(ancho)} × ${cm(hondo)} cm`, (f) => buenas(f).length === 2 && pinzas(f.els).length === 2], ["Una a cada lado, a la misma distancia", (f) => { const [a, b] = ejes(f); return Boolean(a && b) && Math.abs(a.x + b.x) < 12; }]],
    listo: (f) => { const [a, b] = ejes(f); return buenas(f).length === 2 && pinzas(f.els).length === 2 && Math.abs(a.x + b.x) < 12; },
    pista: (f) => {
      const e = elDe(f, "delantero"), v = ejes(f);
      if (!e || buenas(f).length < v.length || (v.length === 2 && Math.abs(v[0].x + v[1].x) >= 12)) return DESHACER;
      const c = conPieza(f, e, "pinza");
      if (c) return c;
      if (f.medidas.pa !== ancho) return { senala: "pinza-ancho", elige: [String(ancho), `${(ancho / 10).toFixed(1).replace(".", ",")} cm`] };
      if (f.medidas.pl !== hondo) return { senala: "pinza-largo", elige: [String(hondo), `${(hondo / 10).toFixed(1).replace(".", ",")} cm`] };
      return toca(enCintura(e, v.length ? -v[0].x : -100));
    },
    bien: "Dos pinzas parejas.",
  };
}
export function masVuelo(n: number): Paso {
  const antes = ruedo(curvada());
  return {
    id: "vuelo", reto: true, moldea: true, di: `Súbele ${cm(n)} cm al ruedo.`, nota: "La cintura tiene que quedar igual.",
    arranque: () => ({ els: conPinzas(), herr: "mover", iman: false, encuadre: E_UNA }),
    criterios: [[`El ruedo mide ${cm(antes + n)} cm`, (f) => { const e = elDe(f, "delantero"); return Boolean(e) && casi(ruedo(e!), antes + n, 6); }]],
    listo: (f) => { const e = elDe(f, "delantero"); return Boolean(e) && casi(ruedo(e!), antes + n, 6); },
    pista: (f) => { const e = elDe(f, "delantero"); if (!e || Math.abs(ruedo(e) - antes) > 1 || dims(e)[1] > 505) return DESHACER; return conPieza(f, e, "vuelo") ?? (f.medidas.vuelo !== n ? { senala: "vuelo-cm", elige: [String(n), `${(n / 10).toFixed(1).replace(".", ",")} cm`] } : toca(en(e, [0, 500]))); },
    error: (f) => { const e = elDe(f, "delantero"); return e && !casi(ruedo(e), antes + n, 6) && Math.abs(ruedo(e) - antes) > 1 ? `Quedó de ${cm(ruedo(e))} cm. Deshaz y elige ${cm(n)} cm.` : null; },
    bien: "Más vuelo abajo y la misma cintura.",
  };
}

const hilos = (f: Foto) => f.els.filter((e) => e.f === "hilo");
const aPlomo = (e: Trazo) => Math.abs(e.p[2] - e.p[0]) <= Math.abs(e.p[3] - e.p[1]) * 0.04;
/** A plomo, de buen largo y dentro del delantero. */
const buenHilo = (f: Foto, h: Trazo) => { const e = elDe(f, "delantero"); return Boolean(e) && aPlomo(h) && largo(h) > 50 && grupoDe(f.els, e!).some((x) => x.id === h.id); };
const aNivel = (e: Trazo) => Math.abs(e.p[3] - e.p[1]) <= Math.abs(e.p[2] - e.p[0]) * 0.04;
const medioDe = (e: Trazo): P => [(e.p[0] + e.p[2]) / 2, (e.p[1] + e.p[3]) / 2];
const piquetes = (f: Foto) => f.els.filter((e) => e.f === "piquete").map(medioDe);
/** Los piquetes de cadera: uno por costado, a la misma altura. */
const cadera = (f: Foto, a?: Foto, y0 = 120, y1 = 320) => { const pz = elDe(f, "delantero"), [ox, oy] = pz ? origen(pz) : [0, 0], q = piquetes(f).map(([x, y]): P => [x - ox, y - oy]).filter((p) => p[1] > y0 && p[1] < y1), i = q.find((p) => p[0] < -180), d = q.find((p) => p[0] > 180); return { i, d, ok: Boolean(i && d) && Math.abs(i![1] - d![1]) < 8, sobra: piquetes(f).length - (a ? piquetes(a).length : 0) > (i ? 1 : 0) + (d ? 1 : 0) }; };
export function dejarLista(m: number): Paso {
  const op = `${(m / 10).toFixed(1).replace(".", ",")} cm`, lados = (f: Foto): P[] => { const e = elDe(f, "delantero"); return e ? [enCostado(e, 1, 200), enCostado(e, -1, 200)] : []; };
  return {
    id: "lista", reto: true, di: "Deja este delantero listo para cortar.", nota: "Lo que necesita quien lo va a coser.",
    arranque: () => ({ els: conVuelo(), herr: "mover", iman: false, encuadre: E_UNA }), imanes: lados,
    criterios: [[`Margen de ${cm(m)} cm`, (f) => elDe(f, "delantero")?.m === m], ["Hilo a plomo", (f) => hilos(f).some(aPlomo)], ["Un piquete en cada costado", (f) => cadera(f).ok]],
    listo: (f) => elDe(f, "delantero")?.m === m && hilos(f).some(aPlomo) && cadera(f).ok,
    pista: (f) => { const e = elDe(f, "delantero"), c = cadera(f); return !e || (hilos(f).length && !hilos(f).some(aPlomo)) || c.sobra ? DESHACER : e.m !== m ? opcion(f, e, "margen", { elige: [String(m), op] }) : !hilos(f).length ? usa(f, "hilo") ?? arrastra(en(e, [0, 190]), en(e, [0, 400])) : usa(f, "piquete") ?? toca(lados(f)[c.d ? 1 : 0]); },
    bien: "Lista para cortar.",
  };
}

const costadoL = (e: Trazo, l: 1 | -1) => bordeEn(e, enCostado(e, l, 330)).l;
/** Delantero y una espalda a la que le sobra algo en el costado. Devuelve la escena y cuánto le sobra de verdad. */
function desiguales(extra: number) {
  const d = lista(), e = comoEspalda(d, 640), larga = aMedida(e[0], null, dims(e[0])[1] + extra), els = [...d, larga, ...e.slice(1)];
  return { els, dif: Math.abs(costadoL(larga, -1) - costadoL(d[0], 1)) };
}
const medidas = (f: Foto) => f.els.filter(esMedida);
/** La cadera del delantero, de piquete a piquete. */
const deCadera = (e: Trazo) => e.p.length === 4 && casi(largo(e), 521.8, 8);
const parDe = (f: Foto): [Trazo, Trazo] | null => { const p = piezas(f.els).filter((e) => dims(e)[1] > 300).sort((x, y) => caja(x)[0] - caja(y)[0]); return p.length >= 2 ? [p[0], p[1]] : null; };
/** Lo que salió nuevo en este paso: cuántas son copia del delantero y cuántas no. */
const copias = (f: Foto, a: Foto) => { const o = elDe(f, "delantero"), van = nuevos(piezas(f.els), a.els), n = van.filter((e) => o && casi(dims(e)[0], dims(o)[0], 2) && casi(dims(e)[1], dims(o)[1], 2)).length; return { n, otras: van.length - n }; };
const medios = (f: Foto) => f.bordes.map((b) => b.p[Math.floor(b.p.length / 2)]);
const pistaCasar = (f: Foto): Pista => { const p = parDe(f); if (!p) return DESHACER; return usa(f, "casar") ?? (f.bordes.length === 1 ? toca(enCostado(p[1], -1, 330), "Ahora el costado de la otra pieza.") : toca(enCostado(p[0], 1, 330), "Toca un costado.")); };
export function cuantoSobra(extra: number): Paso {
  const { els, dif } = desiguales(extra);
  const compara = (f: Foto) => f.bordes.length === 2 && casi(Math.abs(f.bordes[0].l - f.bordes[1].l), dif, 1);
  const otras = [dif - 7, dif, dif + 9].map((d) => (d <= 1 ? dif + 16 : d)).sort((x, y) => x - y);
  return {
    id: "sobra", reto: true, di: "La espalda quedó más larga en el costado. ¿Cuánto le sobra?", nota: "Compara los dos costados que se cosen juntos.",
    arranque: () => ({ els, herr: "mover", iman: false, encuadre: E_DOS }),
    criterios: [["Compara los costados con Casar", compara]],
    pregunta: () => otras.map((d) => ({ t: `${cm(d)} cm`, bien: d === dif, di: "No es esa. Con Casar, la línea de abajo te dice cuánto más largo es uno." })),
    listo: () => false,
    pista: (f) => (compara(f) ? { senala: "estado", di: "Lee aquí cuánto más largo es uno." } : pistaCasar(f)),
    error: (f) => (f.bordes.length === 2 && !compara(f) ? "Esos dos no se cosen juntos. Toca un costado de cada pieza, los que quedan frente a frente." : null),
    bien: `Le sobran ${cm(dif)} cm: se recortan abajo o se reparten al coser.`,
  };
}

export function telaPara(n: number, ancho: 110 | 140 | 150): Paso {
  const veces = n === 2 ? "dos faldas iguales" : `${n} faldas iguales`;
  return {
    id: "tela", reto: true, en: "corte", di: `¿Cuánta tela necesitas para ${veces}, en tela de ${ancho}?`, nota: "Cambia el ancho y las cantidades.",
    criterios: [[`Tela de ${ancho} cm`, (f) => f.corte?.ancho === ancho * 10], [`${n} de cada pieza`, (f) => Boolean(f.corte?.n) && f.corte!.cant.every((c) => c === n)]],
    listo: (f) => f.corte?.ancho === ancho * 10 && f.corte.n > 0 && f.corte.cant.every((c) => c === n), calma: 500,
    pista: (f) => { const c = f.corte!; if (c.ancho !== ancho * 10) return { senala: `c-${ancho}` }; const i = c.cant.findIndex((x) => x !== n); return { senala: `c-${c.cant[i] < n ? "mas" : "menos"}-${i + 1}` }; },
    bien: (f) => `Compras ${metros(f.corte?.compra ?? 0)} m${f.corte?.precio ? `: ${pesos((f.corte.compra / 1000) * f.corte.precio)}` : ""}.`,
  };
}
export const telaSuelta = (n: number, ancho: 110 | 140 | 150): Paso => ({ ...telaPara(n, ancho), arranque: () => ({ els: falda(), herr: "mover", encuadre: E_TODO }) });

const aMil = (n: number) => Math.round(n / 1000) * 1000;
/** Lo que lleva la ficha: cantidad y precio de cada material, y la mano de obra. */
type Cuenta = { filas: [number, number][]; mano: number };
/** La primera casilla de la ficha que no va con la cuenta (o que ella quitó). */
function casilla(f: Foto, { filas, mano }: Cuenta): Pista | null {
  const c = f.ficha!, t = (n: number) => String(n).replace(".", ",");
  for (const [i, [cuanto, precio]] of filas.entries()) {
    const x = c.filas[i];
    if (!x) return { senala: "f-agregar" };
    if (x.cuanto !== cuanto) return { senala: `f-cuanto-${i}`, escribe: t(cuanto) };
    if (x.precio !== precio) return { senala: `f-precio-${i}`, escribe: t(precio) };
  }
  const sobra = c.filas.findIndex((x, i) => i >= filas.length && x.cuanto * x.precio > 0);
  if (sobra >= 0) return { senala: `f-precio-${sobra}`, escribe: "0" };
  if (c.mano !== mano) return { senala: "f-mano", escribe: t(mano) };
  return Math.abs(c.costo - c.materiales - c.mano) > 1 ? { senala: "f-otros", escribe: "0" } : null;
}
export function ganancia(costo: number, pct: number, base: Cuenta): Paso {
  const meta = aMil(costo * (1 + pct / 100)), min = meta * 0.96, max = meta * 1.04;
  return {
    id: "ganancia", reto: true, en: "ficha", di: `¿Con cuánta ganancia queda cerca de ${pesos(meta)}?`, nota: "Prueba números en Ganancia y mira el precio sugerido.",
    criterios: [[`Precio sugerido entre ${pesos(aMil(min))} y ${pesos(aMil(max))}`, (f) => Boolean(f.ficha) && f.ficha!.precio >= min && f.ficha!.precio <= max]],
    listo: (f) => Boolean(f.ficha) && f.ficha!.precio >= min && f.ficha!.precio <= max, calma: 1100,
    // Con un costo que ya pasa del precio no hay ganancia que sirva: primero se arregla la cuenta
    pista: (f) => { const c = f.ficha!; return (c.costo <= 0 || c.costo > max ? casilla(f, base) : null) ?? { senala: "f-margen", escribe: String(c.costo > 0 ? Math.max(0, Math.round((meta / c.costo - 1) * 100)) : pct) }; },
    bien: (f) => `Con ${Math.round(f.ficha?.margen ?? 0)} % de ganancia la vendes en ${pesos(f.ficha?.precio ?? 0)}.`,
  };
}
/** La cuenta completa desde cero, para el repaso. */
export function cuenta(tela: number, metro: number, mano: number, pct: number): Paso {
  const costo = tela * metro + mano, base: Cuenta = { filas: [[tela, metro]], mano }, g = ganancia(costo, pct, base), t = String(tela).replace(".", ",");
  const ok = (f: Foto) => { const c = f.ficha; return Boolean(c) && casi(c!.materiales, tela * metro, 1) && c!.mano === mano; };
  return {
    ...g, id: "cuenta", di: `Tela: ${t} m a ${pesos(metro)}. Mano de obra: ${pesos(mano)}. ¿Con cuánta ganancia queda cerca de ${pesos(aMil(costo * (1 + pct / 100)))}?`, nota: "Todo va en la Ficha técnica.",
    arranque: () => ({ els: falda(), herr: "mover", ficha: null, encuadre: E_TODO }),
    criterios: [[`Cuesta ${pesos(costo)}`, ok], ...g.criterios!], listo: (f, a) => ok(f) && g.listo(f, a),
    pista: (f, a) => casilla(f, base) ?? g.pista(f, a),
  };
}

// ---------- Retos propios de una lección ----------
const RAYAS = () => [ola("negro", NEGRO, 50, 90, 300, 34), ola("rojo", ROJO, 60, 175, 290, 40, -90), ola("azul", "#1456c4", 50, 215, 300, 22)];
const mismo = (f: Foto, e: Trazo) => { const x = elDe(f, e.id); return Boolean(x) && x!.p.length === e.p.length && x!.p.every((v, i) => Math.abs(v - e.p[i]) < 0.2); };
const COLOR = { rojo: "el rojo", azul: "el azul", negro: "el negro" };
export function soloUno(cual: keyof typeof COLOR): Paso {
  const otros = (a: Foto) => a.els.filter((e) => e.id !== cual), quedan = (Object.keys(COLOR) as (keyof typeof COLOR)[]).filter((k) => k !== cual).map((k) => COLOR[k]);
  return {
    id: "reto", reto: true, quita: true, di: `Quita solo el rayón ${cual}.`, nota: "Los otros dos se quedan como están.",
    arranque: () => ({ els: RAYAS(), herr: "lapiz", encuadre: [0, 0, 400, 290] }),
    criterios: [[`${COLOR[cual][0].toUpperCase()}${COLOR[cual].slice(1)} ya no está`, (f) => !elDe(f, cual)], [`${quedan[0][0].toUpperCase()}${quedan[0].slice(1)} y ${quedan[1]} siguen en su sitio`, (f, a) => otros(a).every((e) => mismo(f, e))]],
    listo: (f, a) => !elDe(f, cual) && f.els.length === 2 && otros(a).every((e) => mismo(f, e)),
    pista: (f, a) => (otros(a).some((e) => !mismo(f, e)) || f.els.length > 3 || (f.els.length === 3 && !elDe(f, cual)) ? DESHACER : opcion(f, elDe(f, cual), "quitar")),
    error: (f, a) => (otros(a).some((e) => !elDe(f, e.id)) ? "Se fue el que no era. Deshaz y prueba otra vez." : otros(a).some((e) => !mismo(f, e)) ? "Moviste otro trazo. Deshaz para devolverlo." : null),
    bien: "Solo ese, y los demás en su sitio.",
  };
}
/** La impresora cambió la escala: cuánto cambia la prenda. */
export function escalaMal(mm: number): Paso {
  const da = (96 * mm) / 100, al = (96 * 100) / mm, tres = [da, 96, al].sort((x, y) => x - y);
  return {
    id: "escala", reto: true, di: `El cuadro de prueba te midió ${cm(mm)} cm en vez de 10. ¿De cuánto sale una cadera de 96?`, nota: "Todo cambia en la misma proporción.", listo: () => false,
    arranque: () => ({ els: falda(), herr: "mover", iman: false, encuadre: E_TODO }),
    pista: () => ({ di: `Divide ${cm(mm)} entre 10 y multiplícalo por 96.` }),
    pregunta: () => tres.map((v) => ({ t: `${cm(v * 10)} cm`, bien: v === da, di: v === 96 ? "Eso sería si el cuadro midiera 10 exactos." : "Al revés: si el cuadro sale más pequeño, la falda también." })),
    bien: `${cm(da * 10)} cm. Por eso se mide el cuadro antes de cortar, y si no da, se corrige con la hoja de prueba.`,
  };
}
const TAPA: P[] = [[0, 0], [70, 0], [70, 50], [0, 90]];
const enPunta = (e: Trazo) => { const q = puntos(e), y = Math.max(...q.map((p) => p[1])), abajo = q.filter((p) => p[1] > y - 2), c = caja({ ...e, m: 0 }); return abajo.length === 1 && Math.abs(abajo[0][0] - (c[0] + c[2]) / 2) < 3; };
// ---------- El bolsillo: una costura de adentro ----------
export const E_BOLSA: [number, number, number, number] = [5, -45, 330, 335];
/** El delantero sin pinzas, para que el bolsillo quede a la vista. */
const liso = (): Trazo => ({ ...conVuelo()[0], m: 10 });
/** Las esquinas del bolsillo: sale de la cintura, baja, dobla y llega al costado. */
const esquinasBolsa = (d: Trazo): Record<"a" | "b" | "c" | "d", P> => ({ a: enCintura(d, 70), b: en(d, [70, 165]), c: en(d, [165, 240]), d: enCostado(d, 1, 215) });
export function conBolsa(): Trazo[] {
  const d = liso(), { a, b, c, d: z } = esquinasBolsa(d), va = (id: string, t: Trazo["t"], ...q: P[]): Trazo => ({ id, t, c: ROJO, p: q.flat().map((n) => Math.round(n * 10) / 10) });
  return [d, va("b1", "linea", a, b), va("b2", "curva", b, en(d, [94, 224]), c), va("b3", "linea", c, z)];
}
const bolsas = (f: Foto) => f.els.filter((e) => /^b[123]$/.test(e.id));
/**
 * El bolsillo ya unido. a, b, c y d dicen qué punto de la línea es cada esquina (c es −1 si ya no está); suyos, los puntos que ella puso entre a y b,
 * y tramo, cuál tramo va de a hasta b sin quebrarse. null: no está unido, o se corrió una esquina de las que no se tocan.
 */
function laBolsa(f: Foto) {
  const d = elDe(f, "delantero"), v = bolsas(f), e = v[0], h = d && v.length === 1 ? leer(e) : null;
  if (!d || !h || h.cerrada) return null;
  const q = esquinasBolsa(d), donde = (m: P) => h.nodos.findIndex((x) => !x.curvo && cerca(x.p, m, 2.5)), a = donde(q.a), b = donde(q.b), c = donde(q.c), z = donde(q.d);
  if (a < 0 || b < 0 || z < 0) return null;
  const [x, y] = a < b ? [a, b] : [b, a], quiebres = h.nodos.flatMap((n, i) => (n.curvo ? [] : [i])), r = quiebres.indexOf(x);
  return { e, h, q, c, n: h.nodos.length, quiebres: quiebres.length, suyos: h.nodos.slice(x + 1, y).map((n, i) => ({ ...n, i: x + 1 + i })), tramo: quiebres[r + 1] === y ? r : -1 };
}
const quedaCurvo = (b: NonNullable<ReturnType<typeof laBolsa>>) => b.c < 0 && b.quiebres === 3 && b.tramo >= 0;
/** Los puntos de esa línea, a la vista. */
const conPuntos = (f: Foto, e: Trazo): Pista | null => (f.herr === "puntos" && f.sel === e.id ? null : opcion(f, e, "puntos"));
/** Solo la mano: lo que dice el paso ya alcanza. */
const callada = (p: Pista): Pista => (p.gesto ? { gesto: p.gesto } : p);
/** Tocar la medida del tramo i y escribir la exacta. */
function conMedida(f: Foto, e: Trazo, i: number, mm: number): Pista {
  const l = tramosDe(e)[i];
  if (f.sel !== e.id || (f.herr !== "puntos" && f.herr !== "mover")) return f.herr === "puntos" ? salir(f) : elige(f, e) ?? { senala: "h-mover" };
  if (f.lado === i) return { senala: "lado", escribe: cm(mm) };
  const t = letrero(l, separa(l) / f.vista.k);
  return toca([t.x, t.y], `Toca su medida: ${cm(l.l)}.`);
}
/** La boca de un bolsillo, que llega recta y tiene que quedar en curva y de una medida exacta. */
export function bocaCurva(mm: number): Paso {
  const puntas = (d: Trazo): [P, P] => [enCintura(d, 125), enCostado(d, 1, 115)];
  const boca = (f: Foto) => {
    const d = elDe(f, "delantero"), e = elDe(f, "boca"), h = e ? leer(e) : null;
    if (!d || !e || !h || h.cerrada) return null;
    const [u, v] = puntas(d), n = h.nodos.map((x) => x.p), ini = n[0], fin = n[n.length - 1], t = tramos(h);
    return { e, u, v, quieta: (cerca(ini, u, 2.5) && cerca(fin, v, 2.5)) || (cerca(ini, v, 2.5) && cerca(fin, u, 2.5)), entera: t.length === 1, curva: t.length === 1 && combada(t[0].p), l: largo(e) };
  };
  return {
    id: "boca", reto: true, di: `Curva la boca de este bolsillo y déjala de ${cm(mm)} cm.`, nota: "Sin moverla de la cintura ni del costado.",
    arranque: () => { const d = liso(); return { els: [d, { id: "boca", t: "linea", c: ROJO, p: puntas(d).flat().map((n) => Math.round(n * 10) / 10) }], herr: "mover", iman: false, nombre: "Falda con bolsillo", encuadre: E_BOLSA }; },
    criterios: [["Va en curva, sin quiebres", (f) => Boolean(boca(f)?.curva)], [`Mide ${cm(mm)} cm`, (f) => casi(boca(f)?.l ?? 0, mm, 0.6)], ["Sigue de la cintura al costado", (f) => Boolean(boca(f)?.quieta)]],
    listo: (f) => { const b = boca(f); return Boolean(b) && b!.curva && b!.quieta && casi(b!.l, mm, 0.6); },
    pista: (f) => {
      const b = boca(f);
      if (!b || !b.quieta || !b.entera) return DESHACER;
      if (b.curva) return conMedida(f, b.e, 0, mm);
      const [x, y] = [(b.u[0] + b.v[0]) / 2, (b.u[1] + b.v[1]) / 2], l = lejos(b.u, b.v);
      return conPuntos(f, b.e) ?? arrastra([x, y], [x - ((b.v[1] - b.u[1]) / l) * 22, y + ((b.v[0] - b.u[0]) / l) * 22]);
    },
    error: (f) => { const b = boca(f); return b && !b.quieta ? "Se movió una punta. Deshaz y, en «Crece por», deja «La curva»." : b && !b.entera ? "Quedó con un quiebre. Deshaz, o toca ese punto y luego «En curva»." : null; },
    bien: `Boca en curva, de ${cm(mm)} cm exactos.`,
  };
}

const CORPINO: P[] = [[0, 85], [75, 0], [180, 42], [250, 215], [200, 430], [0, 430]];
const rotulo = (id: string, s: string, p: P): Trazo => ({ id, t: "nota", c: "#77777c", s, p, z: 11 });
const curvas = (f: Foto) => {
  const e = elDe(f, "corpino");
  if (!e) return null;
  const c = caja({ ...e, m: 0 }), va = ([x, y]: P): P => [c[0] + x, c[3] - 430 + y], q = CORPINO.map(va), esquinas = casi(c[2] - c[0], 250, 4) && casi(c[3] - c[1], 430, 4) && q.every((m) => puntos(e).some((p) => cerca(p, m, 2)));
  return { e, va, esquinas, escote: flecha(e, q[0], q[1]), hombro: flecha(e, q[1], q[2]), sisa: flecha(e, q[2], q[3]), costado: flecha(e, q[3], q[4]) };
};

/** La etiqueta de pieza trae sus renglones; una nota cualquiera no. */
const conRenglones = (e: Trazo) => e.t === "nota" && /^Pieza:/m.test(e.s ?? "");
/** El centro del borde de arriba de la pretina, y si ya tiene su piquete en la mitad. */
const alMedio = (f: Foto) => { const e = elDe(f, "pretina"), c = e ? caja({ ...e, m: 0 }) : [0, 0, 0, 0], x = (c[0] + c[2]) / 2; return { arriba: [x, c[1]] as P, ok: piquetes(f).some((p) => Math.abs(p[0] - x) < 10) }; };

export const LECCIONES: Leccion[] = [
  {
    id: "mesa", titulo: "Suelta la mano", que: "Rayar, deshacer, acercarte y mover. Aquí nada se daña.",
    sabes: ["Deshacer y rehacer lo que sea", "Acercarte y volver a ver todo", "Elegir, mover y quitar"],
    dibujo: () => [{ id: "g", t: "trazo", c: NEGRO, w: 3, p: GARABATO.flat() }],
    pasos: [
      {
        id: "rayar", nueva: true, nace: true, di: "Raya lo que quieras en la mesa.", nota: "Nada se daña: todo se puede deshacer.",
        arranque: () => ({ els: [], herr: "lapiz", iman: false, nombre: "Práctica", encuadre: [0, 0, 400, 260] }),
        pista: (f) => usa(f, "lapiz") ?? { gesto: { t: "traza", q: GARABATO } },
        listo: (f, a) => f.els.length > a.els.length, bien: "Ya quedó en la mesa.",
      },
      {
        id: "deshacer", nueva: true, deshace: true,
        di: (f) => (f.tactil ? "Deshazlo: un toque corto con dos dedos." : "Deshazlo con Ctrl + Z o con el botón."), nota: (f) => (f.tactil ? "El botón Deshacer hace lo mismo." : "Así se arregla cualquier error."),
        pista: (f) => (f.i === 0 ? { senala: "rehacer" } : f.tactil ? { gesto: { t: "dedos", n: 2, que: "toca" } } : DESHACER),
        listo: (f, a) => hizo(f, a, "deshacer"), bien: "Se fue.",
      },
      {
        id: "rehacer", nueva: true, deshace: true,
        di: (f) => (f.tactil ? "Tráelo de vuelta: un toque con tres dedos." : "Tráelo de vuelta con Rehacer."), nota: (f) => (f.tactil ? "O con el botón Rehacer, arriba." : "También con Ctrl + Mayús + Z."),
        pista: (f, a) => (f.i > a.i ? { senala: "deshacer", di: "Dibujaste algo nuevo. Deshazlo primero." } : f.tactil ? { gesto: { t: "dedos", n: 3, que: "toca" } } : { senala: "rehacer" }),
        listo: (f, a) => hizo(f, a, "rehacer"), bien: "Volvió.",
      },
      {
        id: "acercar", nueva: true, di: (f) => (f.tactil ? "Acércate: separa dos dedos sobre la mesa." : "Acércate con la rueda del mouse."), nota: (f) => (f.tactil ? "Con los dos dedos también corres la mesa." : "En un portátil, con dos dedos en el touchpad."),
        pista: (f) => ({ gesto: f.tactil ? { t: "dedos", n: 2, que: "abre" } : { t: "rueda" } }),
        listo: (f, a) => f.vista.k > Math.min(a.vista.k, 9) * 1.2, bien: "Así trabajas los detalles.",
      },
      {
        id: "vertodo", nueva: true, di: "Toca Ver todo para volver a encuadrar.", nota: "Si algo no aparece donde lo esperas, este es el botón.",
        pista: () => ({ senala: "vertodo" }), listo: (f, a) => hizo(f, a, "vertodo"), bien: "Todo a la vista.",
      },
      {
        id: "mover", nueva: true, di: "Toca Mover y arrastra tu trazo a otro lado.",
        pista: (f) => { const e = f.els.filter((x) => !x.fijo).at(-1); if (!e) return DESHACER; const m = libre(e, f.els, f.vista.k); return usa(f, "mover") ?? arrastra(m, aLaVista(f, [m[0] + (m[0] > 200 ? -90 : 90), m[1] + (m[1] > 130 ? -50 : 50)])); },
        listo: (f, a) => hizo(f, a, "mover"),
        error: (f, a) => (a.els.some((e) => { const x = elDe(f, e.id); return x && !mismaForma(x, e); }) ? "Lo estiraste desde una punta. Agárralo por el medio." : null), bien: "Se movió.",
      },
      {
        id: "quitar", nueva: true, quita: true, di: "Con el trazo elegido, toca Quitar.", nota: (f) => (f.tactil ? "Abajo salen las opciones de lo que elijas." : "La tecla Supr hace lo mismo."),
        pista: (f) => opcion(f, f.els.at(-1), "quitar"), listo: (f, a) => f.els.length < a.els.length, bien: "Fuera.",
      },
      soloUno("rojo"),
    ],
  },
  {
    id: "exacta", titulo: "La pretina", que: "Un rectángulo con medidas exactas y su margen de costura.",
    sabes: ["Dar ancho y alto exactos", "Poner margen de costura", "Encuadrar lo que se sale de la vista"],
    dibujo: () => pretina(0, 0),
    pasos: [
      {
        id: "rect", nueva: true, nace: true, moldea: "varias", di: "Toca Rectángulo y arrastra en la mesa.", nota: "El tamaño da igual: ahora lo dejas exacto.",
        arranque: () => ({ els: [], herr: "mover", iman: false, nombre: "Práctica", encuadre: [0, 0, 600, 330] }),
        pista: (f) => usa(f, "rect") ?? arrastra([90, 110], [360, 200]),
        listo: (f) => piezas(f.els).some((e) => dims(e)[0] > 15 && dims(e)[1] > 10), bien: (f) => { const [w, h] = dims(ultima(f)!); return `Te salió de ${cm(w)} × ${cm(h)} cm.`; },
      },
      {
        id: "ancho", nueva: true, moldea: "varias", di: (f) => (f.tactil ? "En Ancho escribe 75 y toca la mesa para aplicarlo." : "En Ancho escribe 75 y oprime Enter."), nota: "72 de cintura y 3 para el cruce del botón.",
        pista: (f) => opcion(f, ultima(f), "ancho", { escribe: "75" }), listo: (f) => piezas(f.els).some((e) => casi(dims(e)[0], 750, 1)),
        error: (f, a) => { const e = ultima(f), o = ultima(a); return e && o && Math.abs(dims(e)[0] - dims(o)[0]) > 1 ? `Quedó de ${cm(dims(e)[0])} cm. Escribe 75.` : null; }, bien: "75 cm exactos.",
      },
      { id: "vertodo", di: "Toca Ver todo para verla completa.", pista: () => ({ senala: "vertodo" }), listo: (f, a) => hizo(f, a, "vertodo"), bien: "Ahí está entera." },
      {
        id: "alto", moldea: "varias", di: "Ahora el Alto: 8 cm.", nota: "Doblada queda de 4.", pista: (f) => (casi(dims(ultima(f)!)[0], 750, 1) ? opcion(f, ultima(f), "alto", { escribe: "8" }) : opcion(f, ultima(f), "ancho", { escribe: "75" })), listo: (f) => piezas(f.els).some((e) => casi(dims(e)[0], 750, 1) && casi(dims(e)[1], 80, 1)),
        error: (f, a) => { const e = ultima(f), o = ultima(a); return !e || !o ? null : !casi(dims(e)[0], 750, 1) ? `El ancho quedó de ${cm(dims(e)[0])} cm. Vuelve a ponerlo en 75.` : Math.abs(dims(e)[1] - dims(o)[1]) > 1 ? `Quedó de ${cm(dims(e)[1])} cm. Escribe 8.` : null; }, bien: "75 × 8 cm.",
      },
      {
        id: "margen", nueva: true, di: "Ponle 1 cm de margen de costura.", pista: (f) => opcion(f, ultima(f), "margen", { elige: ["10", "1,0 cm"] }), listo: (f) => ultima(f)?.m === 10,
        error: (f) => { const m = ultima(f)?.m; return m && m !== 10 ? `Quedó de ${cm(m)} cm. Elige 1 cm.` : null; }, bien: "Coses por la línea continua y cortas por la punteada.",
      },
      bolsillo(140, 160, 10),
    ],
  },
  {
    id: "pieza", titulo: "El delantero", que: "Marcas medio delantero punto por punto y lo desdoblas.",
    sabes: ["Marcar una pieza por sus esquinas", "Caer justo en la cuadrícula con Imán", "Dejar entera una media pieza"],
    dibujo: () => [entero()],
    pasos: [
      {
        id: "iman", nueva: true, di: "Toca Imán para encenderlo.", nota: "Los puntos van a caer justo en la cuadrícula.",
        arranque: () => ({ els: [], herr: "mover", iman: false, nombre: "Práctica", encuadre: [-90, -45, 420, 585] }), modelo: [pieza("m", MEDIO)],
        pista: () => ({ senala: "iman" }), listo: (f) => f.iman, bien: "Imán encendido.",
      },
      {
        id: "puntos", nueva: true, nace: true, di: "Toca Pieza y marca los puntos del 1 al 6. Cierra en el 1.", nota: "Cintura 72 ÷ 4 más 3 de pinza: 21. Cadera 96 ÷ 4: 24.",
        modelo: [pieza("m", MEDIO)], puntos: MEDIO, imanes: (f) => siguiente(f, MEDIO),
        pista: (f, a) => (nuevos(piezas(f.els), a.els).length ? { senala: "deshacer", di: "Se cerró antes de tiempo. Toca Deshacer." } : marcar(f, MEDIO)),
        listo: (f, a) => { const n = nuevos(piezas(f.els), a.els); return n.length > 0 && n.every((e) => { const q = puntos(e); return q.length === 6 && q.every((p, i) => cerca(p, MEDIO[i], 6)); }); },
        bien: "Medio delantero, a la medida.",
      },
      {
        id: "desdoblar", nueva: true, moldea: true, di: "Toca Desdoblar y luego el lado izquierdo, donde va el doblez.", encuadre: () => [-300, -45, 600, 585],
        pista: (f) => { const e = mayor(f.els); return e && !dobla(e) ? { senala: "deshacer", di: "Esa pieza quedó volteada. Toca Deshacer." } : conPieza(f, e, "desdoblar") ?? toca(izquierda(e!)); },
        listo: (f) => { const e = mayor(f.els); return Boolean(e) && casi(dims(e!)[0], 480, 14) && casi(dims(e!)[1], 500, 10) && simetrica(e!); },
        error: (f) => { const e = mayor(f.els); return e && (dims(e)[0] > 243 || dims(e)[1] > 503) && !(casi(dims(e)[0], 480, 14) && simetrica(e)) ? "Se reflejó por otro lado. Deshaz y toca el de la izquierda." : null; },
        bien: "De 24 a 48 cm, con los dos lados idénticos.",
      },
      {
        id: "tapa", reto: true, nace: true, moldea: "varias", di: "Haz una tapa de bolsillo en punta.", nota: "Dibuja solo media y desdóblala.",
        arranque: () => ({ els: [], herr: "mover", iman: true, encuadre: [-150, -45, 330, 185] }),
        criterios: [["Los dos lados iguales", (f) => { const e = ultima(f); return Boolean(e) && simetrica(e!); }], ["De 10 a 20 cm de ancho", (f) => { const e = ultima(f); return Boolean(e) && dims(e!)[0] >= 99 && dims(e!)[0] <= 201; }], ["Una sola punta abajo, al centro", (f) => { const e = ultima(f); return Boolean(e) && enPunta(e!); }]],
        listo: (f) => { const e = ultima(f); return Boolean(e) && simetrica(e!) && dims(e!)[0] >= 99 && dims(e!)[0] <= 201 && enPunta(e!); },
        pista: (f) => {
          const e = ultima(f);
          if (!e) return marcar(f, TAPA);
          if (simetrica(e) && enPunta(e)) return opcion(f, e, "ancho", { escribe: "14" });
          // Por el lado que deje una sola punta; si no sale por ninguno, esa pieza no sirve para la tapa
          const c = caja({ ...e, m: 0 }), doblez = [c[0], c[2]].map((x): P => [x, (c[1] + c[3]) / 2]).find((m) => { const x = desdoblar(e, m); return simetrica(x) && enPunta(x); });
          return doblez ? conPieza(f, e, "desdoblar") ?? toca(alTrazo(e, doblez).p) : opcion(f, e, "quitar", { di: "Con esa pieza no sale una sola punta. Quítala y marca otra." });
        },
        bien: "Simétrica a la primera: media pieza siempre es más fácil.",
      },
    ],
  },
  {
    id: "forma", titulo: "La forma", que: "Curvas la cintura, pones las pinzas y le das vuelo al ruedo.",
    sabes: ["Curvar un lado", "Poner pinzas parejas", "Dar vuelo sin tocar la cintura"],
    dibujo: () => conVuelo(),
    pasos: [
      {
        id: "curvar", nueva: true, moldea: true, di: "Toca la pieza, luego Curvar lado, y arrastra la cintura un poco hacia abajo.", nota: "El cuerpo no es plano: al centro, la cintura baja 1 o 2 cm.",
        arranque: () => ({ els: [entero()], herr: "mover", iman: false, nombre: "Práctica", encuadre: E_UNA }), imanes: (f) => { const e = elDe(f, "delantero"); return e ? [en(e, [0, BAJA])] : []; },
        pista: (f) => { const e = elDe(f, "delantero")!; return conPieza(f, e, "curvar") ?? arrastra(en(e, [0, 0]), en(e, [0, BAJA + 18 / f.vista.k])); },
        listo: (f) => { const e = elDe(f, "delantero"); return Boolean(e) && casi(bajaCintura(e!), 16, 9); },
        error: (f) => { const e = elDe(f, "delantero"); if (!e || puntos(e).length === 10) return null; const b = bajaCintura(e); return b > 25 ? `Bajó ${cm(b)} cm, es mucho. Deshaz y arrástrala menos.` : caja({ ...e, m: 0 })[1] < origen(e)[1] - 3 ? "Quedó hacia arriba. Deshaz y arrástrala hacia abajo." : b < 7 ? "Curvaste otro lado o casi nada. Deshaz y arrastra la cintura, el borde de arriba." : null; },
        bien: (f) => `Al centro baja ${cm(bajaCintura(elDe(f, "delantero")!))} cm.`,
      },
      {
        id: "pinza1", nueva: true, di: "Toca Pinza y luego la cintura, en el punto marcado.", nota: "Recoge lo que sobra entre la cadera y la cintura.",
        imanes: (f) => { const e = elDe(f, "delantero"); return e ? [enCintura(e, -100)] : []; },
        pista: (f, a) => { const e = elDe(f, "delantero"); return ejes(f, a).length ? DESHACER : conPieza(f, e, "pinza") ?? toca(enCintura(e!, -100)); },
        listo: (f, a) => { const v = ejes(f, a); return v.length === 1 && v[0].y < 60 && Math.abs(v[0].x) > 45 && Math.abs(v[0].x) < 185; },
        error: (f, a) => { const [v] = ejes(f, a); return !v ? null : v.y >= 60 ? "Cayó en otro borde. Deshaz y toca la cintura." : Math.abs(v.x) <= 45 ? "Quedó muy al centro. Deshaz y ponla más al lado." : Math.abs(v.x) >= 185 ? "Quedó muy cerca del costado. Deshaz y ponla más al centro." : null; },
        bien: (f, a) => { const v = ejes(f, a)[0]; return `Pinza de 3 cm, a ${cm(Math.abs(v.x))} del centro.`; },
      },
      {
        id: "pinza2", di: "Pon la otra al otro lado, a la misma distancia.",
        imanes: (f, a) => { const e = elDe(f, "delantero"), v = primera(a); return e && v ? [enCintura(e, -v)] : []; },
        pista: (f, a) => { const e = elDe(f, "delantero"); return ejes(f, a).length ? DESHACER : conPieza(f, e, "pinza") ?? toca(enCintura(e!, -primera(a))); },
        listo: (f, a) => { const v = ejes(f, a); return v.length === 1 && v[0].y < 60 && Math.abs(v[0].x + primera(a)) < 12; },
        error: (f, a) => { const v = ejes(f, a); return v.length > 1 ? "Sobra una pinza. Toca Deshacer." : !v.length ? null : v[0].y >= 60 ? "Cayó en otro borde. Deshaz y toca la cintura." : Math.abs(v[0].x + primera(a)) >= 12 ? `Una quedó a ${cm(Math.abs(primera(a)))} cm del centro y la otra a ${cm(Math.abs(v[0].x))}. Deshaz la última.` : null; },
        bien: "42 menos dos pinzas de 3 dan 36: la mitad de 72.",
      },
      {
        id: "vuelo", nueva: true, moldea: true, di: "Toca Dar vuelo y luego el ruedo, el borde de abajo.", nota: "Es como abrir el molde en abanico: la cintura no cambia.",
        pista: (f) => { const e = elDe(f, "delantero")!; return conPieza(f, e, "vuelo") ?? toca(en(e, [0, 500])); },
        listo: (f, a) => { const e = elDe(f, "delantero"), o = elDe(a, "delantero"); return Boolean(e && o) && ruedo(e!) > ruedo(o!) + 25 && casi(bordeEn(e!, enCintura(e!, 50)).l, bordeEn(o!, enCintura(o!, 50)).l, 12); },
        error: (f, a) => { const e = elDe(f, "delantero"), o = elDe(a, "delantero"); return e && o && bordeEn(e, enCintura(e, 50)).l > bordeEn(o, enCintura(o, 50)).l + 12 ? "Se abrió la cintura. Deshaz y toca el borde de abajo." : null; },
        bien: (f, a) => `El ruedo pasó de ${cm(ruedo(elDe(a, "delantero")!))} a ${cm(ruedo(elDe(f, "delantero")!))} cm.`,
      },
      {
        id: "corpino", reto: true, moldea: "varias", di: "Dale curva al escote y a la sisa de este medio corpiño.", nota: "Las dos entran en la pieza.",
        arranque: () => ({ els: [pieza("corpino", CORPINO), rotulo("r1", "Escote", [-42, 24]), rotulo("r2", "Hombro", [128, 6]), rotulo("r3", "Sisa", [232, 122]), rotulo("r4", "Costado", [240, 330])], herr: "mover", encuadre: [-60, -35, 400, 500] }),
        criterios: [["El escote entra en curva", (f) => (curvas(f)?.escote ?? 0) > 6], ["La sisa entra en curva", (f) => (curvas(f)?.sisa ?? 0) > 6], ["Hombro y costado siguen rectos", (f) => { const c = curvas(f); return Boolean(c?.esquinas) && Math.abs(c!.hombro) < 3 && Math.abs(c!.costado) < 3; }]],
        listo: (f) => { const c = curvas(f); return Boolean(c?.esquinas) && c!.escote > 6 && c!.sisa > 6 && Math.abs(c!.hombro) < 3 && Math.abs(c!.costado) < 3; },
        pista: (f) => { const c = curvas(f); if (!c || !c.esquinas || Math.abs(c.hombro) >= 3 || Math.abs(c.costado) >= 3 || c.escote < -3 || c.sisa < -3) return DESHACER; return conPieza(f, c.e, "curvar") ?? (c.escote <= 6 ? arrastra(c.va([37, 42]), c.va([58, 62])) : arrastra(c.va([215, 128]), c.va([188, 146]))); },
        error: (f) => { const c = curvas(f); return !c ? null : !c.esquinas ? "Se movió una esquina o cambió de tamaño. Deshaz." : Math.abs(c.hombro) >= 3 ? "Se curvó el hombro. Deshaz." : Math.abs(c.costado) >= 3 ? "Se curvó el costado. Deshaz." : c.escote < -3 || c.sisa < -3 ? "Esa curva salió hacia afuera. Deshaz y arrástrala hacia adentro." : null; },
        bien: "Escote y sisa con su curva.",
      },
    ],
  },
  {
    id: "coser", titulo: "Las marcas", que: "Margen, hilo, piquetes y etiqueta: lo que necesita quien la va a coser.",
    sabes: ["Marcar el hilo de la tela", "Poner piquetes que casan", "Etiquetar cada pieza y girar la etiqueta"],
    dibujo: () => lista(),
    pasos: [
      {
        id: "margen", di: "Ponle 1 cm de margen al delantero.", nota: "Ya lo hiciste con la pretina: primero elige la pieza.",
        arranque: () => ({ els: conVuelo(), herr: "mover", iman: false, nombre: "Falda evasé", encuadre: E_UNA }),
        pista: (f) => opcion(f, elDe(f, "delantero"), "margen", { elige: ["10", "1,0 cm"] }), listo: (f) => elDe(f, "delantero")?.m === 10,
        error: (f) => { const m = elDe(f, "delantero")?.m; return m && m !== 10 ? `Quedó de ${cm(m)} cm. Elige 1 cm.` : null; }, bien: "Con margen.",
      },
      {
        id: "hilo", nueva: true, di: "Toca Hilo y traza una flecha de arriba abajo, dentro de la pieza.", nota: "En la tela, esa flecha va paralela al orillo.",
        pista: (f, a) => (nuevos(hilos(f), a.els).some((h) => !buenHilo(f, h)) ? DESHACER : usa(f, "hilo") ?? arrastra(en(elDe(f, "delantero")!, [0, 190]), en(elDe(f, "delantero")!, [0, 400]))),
        listo: (f, a) => nuevos(hilos(f), a.els).length > 0 && nuevos(hilos(f), a.els).every((h) => buenHilo(f, h)),
        error: (f, a) => { const h = nuevos(hilos(f), a.els).find((x) => !buenHilo(f, x)); return !h ? null : !aPlomo(h) ? "Quedó inclinada. Deshaz y trázala derecha." : largo(h) <= 50 ? "Muy cortica. Deshaz y hazla más larga." : "Quedó por fuera de la pieza. Deshaz y trázala adentro."; },
        bien: "Derecha, a plomo.",
      },
      {
        id: "piquetes", nueva: true, di: "Toca Piquete y marca la cadera en los dos costados.", nota: "Al coser, piquete con piquete: así los costados no se corren.",
        imanes: (f) => { const e = elDe(f, "delantero"); return e ? [enCostado(e, 1, 200), enCostado(e, -1, 200)] : []; },
        pista: (f, a) => { const e = elDe(f, "delantero")!, c = cadera(f, a); return c.sobra || (c.i && c.d && !c.ok) ? DESHACER : usa(f, "piquete") ?? toca(enCostado(e, c.i ? 1 : -1, 200)); },
        listo: (f, a) => cadera(f).ok && !cadera(f, a).sobra,
        error: (f, a) => { const c = cadera(f, a); return c.sobra ? "Ese cayó en otro lado. Arrástralo por el borde hasta la cadera, o toca Deshacer." : c.i && c.d && !c.ok ? "Uno quedó más alto que el otro. Arrástralo por el borde, o deshaz el último." : null; },
        bien: "Uno en cada costado, a la misma altura.",
      },
      {
        id: "etiqueta", nueva: true, di: "Toca Etiqueta de pieza y en Pieza escribe Delantero.", nota: "Talla y cantidad se llenan igual.", calma: 700,
        pista: (f) => { const n = f.els.filter(conRenglones).at(-1); return n ? opcion(f, n, "et-Pieza", { escribe: "Delantero" }) : { senala: "etiqueta" }; },
        listo: (f) => f.els.some((e) => e.t === "nota" && /Pieza:\s*delantero/i.test(e.s ?? "")),
        error: (f, a) => (nuevos(f.els, a.els).some((e) => e.t === "nota" && !conRenglones(e)) && !f.els.some(conRenglones) ? "Esa es una nota suelta. La de la pieza sale con el botón Etiqueta de pieza." : null), bien: "Nadie la va a confundir.",
      },
      {
        id: "acomodar", nueva: true, di: "Gírala: toca Girar, o arrastra su asa redonda.", nota: "Para cuando la prenda va acostada. El piquete y el sello se giran igual.",
        pista: (f) => { const n = f.els.filter(conRenglones).at(-1); return n ? opcion(f, n, "girar") : DESHACER; },
        listo: (f) => f.els.some((e) => conRenglones(e) && Math.abs(vuelta(e.a ?? 0)) > 10), bien: "Se lee acostada y viaja con la pieza.",
      },
      {
        id: "pretina", reto: true, di: "Deja la pretina lista para cortar.", nota: "Su hilo va acostado: así no estira en la cintura.",
        arranque: () => ({ els: pretina(-375, 0, false), herr: "mover", encuadre: [-420, -110, 840, 300] }), imanes: (f) => { const e = elDe(f, "pretina"); if (!e) return []; const c = caja({ ...e, m: 0 }), x = (c[0] + c[2]) / 2; return [[x, c[1]], [x, c[3]]]; },
        criterios: [["Margen de 1 cm", (f) => elDe(f, "pretina")?.m === 10], ["Hilo a lo largo", (f) => hilos(f).some(aNivel)], ["Un piquete en la mitad del largo", (f) => alMedio(f).ok]],
        listo: (f) => elDe(f, "pretina")?.m === 10 && hilos(f).some(aNivel) && alMedio(f).ok,
        pista: (f) => { const e = elDe(f, "pretina")!, m = alMedio(f), [x, y] = m.arriba; return (hilos(f).length && !hilos(f).some(aNivel)) || (piquetes(f).length && !m.ok) ? DESHACER : e.m !== 10 ? opcion(f, e, "margen", { elige: ["10", "1,0 cm"] }) : !hilos(f).length ? usa(f, "hilo") ?? arrastra([x - 130, y + 50], [x + 130, y + 50]) : usa(f, "piquete") ?? toca([x, y]); },
        error: (f) => (hilos(f).length && !hilos(f).some(aNivel) ? "En la pretina el hilo va acostado, a lo largo. Deshaz y vuelve a trazarlo." : null),
        bien: "Pretina lista.",
      },
    ],
  },
  {
    id: "revisar", titulo: "Los costados", que: "Sacas la espalda y compruebas que los costados casen.",
    sabes: ["Medir y dejar la medida a la vista", "Duplicar una pieza con todo lo suyo", "Comparar dos costuras antes de cortar"],
    dibujo: () => sinNotas([...lista(), ...comoEspalda(lista(), 640)]),
    pasos: [
      {
        id: "medir", nueva: true, di: "Toca Medir y arrastra de un piquete al otro.", nota: "La medida se queda puesta mientras sigues trabajando.",
        arranque: () => ({ els: lista(), herr: "mover", iman: false, nombre: "Falda evasé", encuadre: E_UNA }), imanes: (f) => { const e = elDe(f, "delantero"); return e ? [enCostado(e, -1, 200), enCostado(e, 1, 200)] : []; },
        pista: (f) => { const e = elDe(f, "delantero")!; return usa(f, "medir") ?? arrastra(enCostado(e, -1, 200), enCostado(e, 1, 200)); },
        listo: (f, a) => nuevos(medidas(f), a.els).some(deCadera),
        error: (f, a) => { const m = nuevos(medidas(f), a.els).at(-1); return !m ? null : m.p.length < 4 ? "Eso mide un lado. Para la cadera, arrastra de piquete a piquete." : `Ahí hay ${cm(largo(m))} cm. Arrastra de piquete a piquete.`; },
        bien: (f) => { const l = Math.round(largo(medidas(f).find(deCadera)!)); return `${cm(l)} cm. Con la espalda igual son ${cm(2 * l)}: ${cm(2 * l - 960)} más que la cadera de 96.`; },
      },
      {
        id: "soltar", nueva: true, di: "Cuando ya no te sirva, toca la medida y luego Quitar.", nota: "Si la dejas y la pieza cambia, ella cambia sola.",
        pista: (f) => { const p = puestasDe(f.els)[0]; if (!p) return {}; if (f.sel === p.id && !MODOS.includes(f.herr)) return { senala: "quitar" }; if (f.herr !== "medir" && f.herr !== "mover") return { senala: "h-mover" }; const t = letrero(p.l, separado(p) / f.vista.k); return toca([t.x, t.y]); },
        listo: (f) => !medidas(f).length, bien: "Mesa limpia.",
      },
      {
        id: "duplicar", nueva: true, nace: true, di: "Saca la espalda: elige el delantero y toca Duplicar.", pista: (f, a) => { const c = copias(f, a); return c.otras || c.n > 1 ? DESHACER : opcion(f, elDe(f, "delantero"), "duplicar"); },
        listo: (f, a) => { const c = copias(f, a); return c.n === 1 && !c.otras; }, error: (f, a) => { const c = copias(f, a); return c.otras ? "Esa no es una copia del delantero. Toca Deshacer." : c.n > 1 ? "Con una copia basta. Toca Deshacer." : null; }, bien: "La copia trae pinzas, hilo y piquetes.",
      },
      {
        id: "apartar", di: "Arrastra la copia hacia la derecha, hasta que no se toquen.", encuadre: () => E_DOS,
        pista: (f) => {
          const p = parDe(f);
          if (!p) return DESHACER;
          const e = p.find((x) => x.id === f.sel) ?? p[1], o = p[0] === e ? p[1] : p[0], antes = elige(f, e) ?? usa(f, "mover");
          if (antes) return antes;
          // Lo justo para que no se toquen, hacia el lado donde haya campo
          const a = caja(e), b = caja(o), m = libre(e, f.els, f.vista.k), va = [b[2] - a[0] + 30, b[0] - a[2] - 30].map((d): P => [m[0] + d, m[1]]);
          return arrastra(m, va.find((q) => seVe(f, q, 24)) ?? va.find((q) => seVe(f, q)) ?? va[0]);
        },
        listo: (f) => { const p = parDe(f); if (!p) return false; const a = caja(p[0]), b = caja(p[1]); return a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]; }, bien: "Separadas.",
      },
      {
        id: "casar", nueva: true, di: "Toca Casar y luego los dos costados que se cosen juntos.", nota: "Los que quedan frente a frente.", pista: pistaCasar,
        listo: (f) => f.bordes.length === 2 && Math.abs(f.bordes[0].l - f.bordes[1].l) < 1.5 && f.bordes.every((b) => b.l > 450) && lejos(medios(f)[0], medios(f)[1]) > 40,
        error: (f) => { if (f.bordes.length < 2) return null; const [x, y] = f.bordes; return x.l < 450 || y.l < 450 ? "Esos son otros bordes. Toca los costados, los que van de arriba abajo." : lejos(medios(f)[0], medios(f)[1]) <= 40 ? "Tocaste dos veces el mismo. Toca el de la otra pieza." : null; },
        bien: (f) => `${cm(f.bordes[0].l)} y ${cm(f.bordes[1].l)}: casan.`,
      },
      cuantoSobra(15.2),
    ],
  },
  {
    id: "tela", titulo: "La tela", que: "Cuántos metros comprar y cuánto cuestan.",
    sabes: ["Leer cuánta tela comprar", "Cambiar ancho y cantidades", "Acomodar las piezas a tu gusto"],
    dibujo: enLaTela,
    pasos: [
      {
        id: "corte", nueva: true, en: "corte", di: "Toca Plano de corte.", nota: "La mesa separa las piezas sola y las acomoda en la tela.",
        arranque: () => ({ els: falda(), herr: "mover", iman: false, nombre: "Falda evasé", encuadre: E_TODO }), pista: () => ({ di: "Leyendo las piezas…" }), listo: (f) => Boolean(f.corte?.n), bien: (f) => `Encontró las ${f.corte?.n ?? 3} piezas.`,
      },
      { id: "ancho", nueva: true, en: "corte", di: "Tu tela tiene 140 cm de ancho: toca 140.", pista: () => ({ senala: "c-140" }), listo: (f) => f.corte?.ancho === 1400, bien: "Las piezas se acomodaron otra vez." },
      { id: "precio", nueva: true, en: "corte", calma: 500, di: "El metro vale $28.000. Escríbelo en Precio del metro.", pista: () => ({ senala: "c-precio", escribe: "28000" }), listo: (f) => f.corte?.precio === 28000, bien: "Ya hace la cuenta sola." },
      {
        id: "leer", en: "corte", di: "¿Cuánta tela compras?", pista: () => ({ senala: "c-compra", di: "Está en el número grande." }), listo: () => false,
        pregunta: (f) => { const c = f.corte; return [{ t: `${metros(c?.largo ?? 0)} m`, di: "Eso es lo justo que ocupan las piezas. Compra lo del número grande: trae 5 % de más." }, { t: `${metros(c?.compra ?? 0)} m`, bien: true }, { t: "1,40 m", di: "Ese es el ancho de la tela, no el largo." }]; },
        bien: "Lo que ocupan las piezas más 5 %, por si acaso.",
      },
      {
        id: "mover", nueva: true, en: "corte", di: "¿Ves un acomodo mejor? Arrastra una pieza.", nota: "Si se pisan, se ponen rojas.",
        pista: (f) => { const p = f.corte?.agarre ?? [200, 200]; return { gesto: { t: "plano", de: p, a: [p[0] + 90, p[1]] } }; }, listo: (f) => Boolean(f.corte?.mano), bien: "Queda donde tú digas.",
      },
      { id: "auto", nueva: true, en: "corte", di: "Toca «Volver al acomodo automático».", pista: () => ({ senala: "c-auto" }), listo: (f) => Boolean(f.corte) && !f.corte!.mano, bien: "Como estaba." },
      { ...telaPara(2, 110), desde: () => ({ els: falda(), herr: "mover", iman: false, nombre: "Falda evasé", encuadre: E_TODO }) },
    ],
  },
  {
    id: "precio", titulo: "El precio", que: "Cuánto cuesta hacerla y en cuánto venderla.",
    sabes: ["Sumar materiales y mano de obra", "Ver el costo de la prenda", "Ponerle precio con tu ganancia"],
    dibujo: conPrecio,
    pasos: [
      { id: "ficha", nueva: true, en: "ficha", di: "Toca Ficha técnica.", nota: "Va con el dibujo: al guardarlo, se guarda.", arranque: () => ({ els: falda(), herr: "mover", iman: false, nombre: "Falda evasé", ficha: null, encuadre: E_TODO }), pista: () => ({}), listo: (f) => Boolean(f.ficha), bien: "Aquí va todo lo de la prenda." },
      {
        id: "tela", nueva: true, en: "ficha", calma: 500, di: "Tela principal: 0,9 metros a 28000.", nota: "Lo que te dio el plano de corte.",
        pista: (f) => casilla(f, { filas: [[0.9, 28000]], mano: 0 }) ?? {}, listo: (f) => f.ficha?.filas[0]?.cuanto === 0.9 && f.ficha.filas[0].precio === 28000, bien: "La tela cuesta $25.200.",
      },
      { id: "hilo", en: "ficha", calma: 500, di: "El hilo cuesta 3500.", pista: (f) => casilla(f, { filas: [[0.9, 28000], [1, 3500]], mano: 0 }) ?? {}, listo: (f) => f.ficha?.filas[1]?.precio === 3500 && f.ficha.filas[1].cuanto === 1, bien: "Van dos materiales." },
      {
        id: "cierre", nueva: true, en: "ficha", calma: 500, di: "Falta el cierre: agrega 1 de 2500.",
        pista: (f) => { const x = f.ficha!.filas[2]; return !x ? { senala: "f-agregar" } : !x.que ? { senala: "f-que-2", escribe: "Cierre" } : x.cuanto !== 1 ? { senala: "f-cuanto-2", escribe: "1" } : { senala: "f-precio-2", escribe: "2500" }; },
        listo: (f) => Boolean(f.ficha?.filas.slice(2).some((x) => x.cuanto === 1 && x.precio === 2500)), bien: (f) => `Materiales: ${pesos(f.ficha!.materiales)}.`,
      },
      { id: "mano", nueva: true, en: "ficha", calma: 700, di: "Tu trabajo también vale: 35000 en Mano de obra.", pista: () => ({ senala: "f-mano", escribe: "35000" }), listo: (f) => f.ficha?.mano === 35000, bien: (f) => `Hacerla cuesta ${pesos(f.ficha!.costo)}.` },
      { ...ganancia(66200, 80, { filas: [[0.9, 28000], [1, 3500], [1, 2500]], mano: 35000 }), desde: () => ({ els: falda(), herr: "mover", iman: false, nombre: "Falda evasé", ficha: CUENTAS, encuadre: E_TODO }) },
    ],
  },
  {
    id: "papel", titulo: "Al papel", que: "La guardas y la imprimes sabiendo que sale de la medida.",
    sabes: ["Guardar en tu taller", "Corregir lo que encoge tu impresora", "Comprobar un molde antes de cortar"],
    dibujo: enHojas,
    pasos: [
      { id: "nombre", nueva: true, calma: 1300, di: "Arriba, ponle nombre: Falda evasé.", arranque: () => ({ els: falda(), herr: "mover", iman: false, nombre: "Práctica", encuadre: E_TODO }), pista: () => ({ senala: "nombre", escribe: "Falda evasé" }), listo: (f) => f.nombre.trim().length > 2 && f.nombre.trim() !== "Práctica", bien: (f) => `Se llama «${f.nombre.trim()}».` },
      { id: "guardar", nueva: true, di: "Toca Guardar.", nota: "Queda en tu taller, en «Lo que has guardado».", pista: () => ({ senala: "guardar" }), listo: (f, a) => hizo(f, a, "guardar"), bien: "Guardada: es tuya." },
      { id: "imprimir", nueva: true, en: "imprime", di: "Toca Exportar y luego «Imprimir a tamaño real».", nota: "Se reparte sola en las hojas que menos gasten.", pista: () => ({ di: "Repartiendo la falda en hojas…" }), listo: (f) => Boolean(f.imprime?.hojas), bien: (f) => `Sale en ${f.imprime?.hojas ?? 0} hojas, con lo que mide cada lado.` },
      {
        id: "prueba", nueva: true, en: "imprime", di: "Haz de cuenta que la hoja de prueba te midió 14,4 y 19,2. Escríbelos y toca Corregir.", nota: "Debían dar 15 y 20: esa impresora encoge, y no avisa.",
        pista: (f) => { const i = f.imprime!; return i.corrige ? { senala: "i-otra", di: "Esos números eran otros. Toca «Anotar otra medida»." } : !casi(i.x, 144, 0.6) ? { senala: "i-x", escribe: "14,4" } : !casi(i.y, 192, 0.6) ? { senala: "i-y", escribe: "19,2" } : { senala: "i-revisar" }; },
        listo: (f) => Boolean(f.imprime?.corrige) && casi(f.imprime!.encoge, 96, 0.6), bien: "Encogía al 96 %. Desde ahora sus moldes salen compensados.",
      },
      { id: "bajar", nueva: true, en: "imprime", di: "Descarga las hojas.", nota: "Se imprime desde el mismo aparato con que hiciste la prueba.", pista: () => ({ senala: "i-bajar" }), listo: (f, a) => hizo(f, a, "exportar"), bien: "El PDF está en tus descargas." },
      {
        id: "comprobar", nueva: true, en: "imprime", calma: 700, di: "Ya pegada, la pretina te midió 75,1 en el papel. Toca su medida en el dibujo y escríbelo.", nota: "Así sabes si quedó a escala antes de cortar tela.",
        pista: (f) => (casi(f.imprime!.marca, 750, 1) ? { senala: "i-mide", escribe: "75,1" } : { senala: "cota-3-750", di: "Toca 75,0 en la pretina, la pieza larga." }),
        listo: (f) => casi(f.imprime?.marca ?? 0, 750, 1) && casi(f.imprime?.mide ?? 0, 751, 3), bien: "Un milímetro en 75 cm: está a escala.",
      },
      {
        id: "cuadro", reto: true, di: "Otro día imprimes y el cuadro de 10 cm te mide 9,5. ¿Qué haces?", nota: "Todo el molde salió en esa misma proporción.", listo: () => false,
        pista: () => ({ di: "9,5 de 10 es 5 % menos. En una cadera de 96, son casi 5 cm." }),
        pregunta: () => [{ t: "Corto así", di: "La falda saldría 5 % más pequeña: la cadera de 96 quedaría en 91." }, { t: "Hago la hoja de prueba", bien: true }, { t: "Subo el margen", di: "El margen no arregla la talla: la pieza seguiría encogida." }],
        bien: "Con lo que mida la prueba, el taller corrige el PDF y 96 vuelve a ser 96.",
      },
    ],
  },
  {
    id: "adentro", extra: true, titulo: "El bolsillo", que: "Una costura de adentro: le pones puntos, la curvas y la dejas a la medida.",
    sabes: ["Unir líneas sueltas en una sola costura", "Poner, mover, curvar y quitar puntos", "Dejar un tramo en su medida exacta"],
    dibujo: () => conBolsa(),
    pasos: [
      {
        id: "unir", nueva: true, di: "Este bolsillo quedó en tres líneas sueltas. Toca una y luego «Unir líneas».", nota: "Unidas se corrigen como una sola costura.",
        arranque: () => ({ els: conBolsa(), herr: "mover", iman: false, nombre: "Falda con bolsillo", encuadre: E_BOLSA }),
        // Si corrió una de las líneas ya no se unen las tres: primero hay que devolverla
        pista: (f) => { const v = bolsas(f), e = v.find((x) => x.id === f.sel) ?? v[0], r = e && sePuedeUnir(e, f.els) ? unir(e, f.els) : null, b = r && laBolsa({ ...f, els: f.els.flatMap((x) => (x.id === e.id ? [r.union] : r.fuera.has(x.id) ? [] : [x])) }); return b && b.c >= 0 ? callada(opcion(f, e, "unir")) : DESHACER; },
        listo: (f) => { const b = laBolsa(f); return Boolean(b) && b!.c >= 0; }, bien: "Una sola costura, de la cintura al costado.",
      },
      {
        id: "agregar", nueva: true, di: "Toca «Editar puntos» y luego la línea de la izquierda: ahí nace un punto.", nota: "La línea no cambia de forma hasta que lo muevas.",
        pista: (f, a) => { const b = laBolsa(f); return !b || b.c < 0 || b.n > (laBolsa(a)?.n ?? 0) ? DESHACER : conPuntos(f, b.e) ?? toca(medioDe({ ...b.e, p: [...b.q.a, ...b.q.b] })); },
        listo: (f, a) => { const b = laBolsa(f); return Boolean(b) && b!.c >= 0 && b!.suyos.length === 1 && b!.n === (laBolsa(a)?.n ?? 0) + 1; },
        error: (f, a) => { const b = laBolsa(f); return b && b.n > (laBolsa(a)?.n ?? 0) && b.suyos.length !== 1 ? "Ese cayó en otra parte. Toca Deshacer y prueba en la línea de la izquierda." : null; }, bien: "Un punto nuevo, listo para mover.",
      },
      {
        id: "mover", nueva: true, di: "Arrástralo un par de centímetros hacia la izquierda.", nota: "Así le cabe la mano al bolsillo.",
        pista: (f) => { const b = laBolsa(f); return !b || b.c < 0 || !b.suyos.length ? DESHACER : conPuntos(f, b.e) ?? arrastra(b.suyos[0].p, [b.q.a[0] - 24, b.suyos[0].p[1]]); },
        listo: (f) => { const b = laBolsa(f); return Boolean(b) && b!.c >= 0 && b!.suyos.some((x) => x.p[0] < b!.q.a[0] - 8); },
        error: (f) => { const b = laBolsa(f); return b?.suyos.some((x) => x.p[0] > b.q.a[0] + 8) ? "Lo llevaste hacia adentro. Arrástralo al otro lado." : !b ? "Se corrió una esquina del bolsillo. Toca Deshacer." : null; }, bien: "Más ancho, pero quebrado.",
      },
      {
        id: "curvar", nueva: true, di: "Ahora toca «En curva»: la línea pasa por ahí sin quebrarse.", nota: "También puedes arrastrar la línea: se curva de una.",
        pista: (f) => { const b = laBolsa(f), i = b?.suyos.find((x) => !x.curvo)?.i ?? -1; return !b || b.c < 0 || i < 0 ? DESHACER : conPuntos(f, b.e) ?? (f.punto === i ? { senala: "pt-curva" } : toca(b.h.nodos[i].p, "Primero toca el punto.")); },
        listo: (f) => { const b = laBolsa(f); return Boolean(b) && b!.c >= 0 && b!.suyos.length > 0 && b!.suyos.every((x) => x.curvo); }, bien: "Sin quiebre.",
      },
      {
        id: "medida", nueva: true, di: "Toca la medida de esa curva y escribe 17.", nota: "Sus puntas se quedan quietas: solo cambia la curva.",
        pista: (f) => { const b = laBolsa(f); return !b || b.c < 0 || b.tramo < 0 ? DESHACER : callada(conMedida(f, b.e, b.tramo, 170)); },
        listo: (f) => { const b = laBolsa(f); return Boolean(b) && b!.c >= 0 && b!.tramo >= 0 && casi(tramosDe(b!.e)[b!.tramo].l, 170, 0.6); },
        error: (f) => (!laBolsa(f) ? "Se corrió una esquina del bolsillo. Toca Deshacer y, en «Crece por», deja «La curva»." : null), bien: "17 cm exactos, y nada más se movió.",
      },
      {
        id: "quitar", nueva: true, di: "Toca el punto del quiebre de la derecha y luego «Quitar punto».", nota: "El fondo queda en una sola curva.",
        pista: (f) => { const b = laBolsa(f); return !b || (b.c < 0 && !quedaCurvo(b)) ? DESHACER : conPuntos(f, b.e) ?? (f.punto === b.c ? { senala: "pt-quitar" } : toca(b.q.c)); },
        listo: (f) => { const b = laBolsa(f); return Boolean(b) && quedaCurvo(b!); },
        error: (f) => (!laBolsa(f) ? "Ese no era: el que sobra es el de la derecha, abajo. Toca Deshacer." : null), bien: "Bolsillo de dos trazos: el costado y el fondo.",
      },
      bocaCurva(170),
    ],
  },
  {
    id: "prenda", extra: true, titulo: "Copiar una prenda", que: "De la foto de una prenda sacas su pieza, a tamaño real.",
    sabes: ["Tomar una foto que se pueda medir", "Corregir el borde con una raya", "Sacar la pieza entera o solo media, para el doblez"],
    dibujo: () => [{ id: "f", t: "foto", c: NEGRO, s: FALDA_FOTO, p: [0, 0, 320, 240] }, { ...pieza("c", CONTORNO), c: "#ffffff", w: 3 }],
    pasos: [
      {
        id: "abrir", nueva: true, en: "copia", di: "Toca «Copiar una prenda».", nota: "Saca el contorno de una prenda que ya existe.",
        arranque: () => ({ els: [], herr: "mover", iman: false, nombre: "Práctica", encuadre: [-60, -40, 720, 680] }), pista: () => ({}), listo: (f) => Boolean(f.copia), bien: "Aquí empieza con una foto.",
      },
      {
        id: "foto", nueva: true, en: "copia", di: "Toca «Usar la foto de práctica».", nota: "Con las tuyas: la prenda extendida, una hoja carta al lado y la cámara justo encima.",
        pista: (f) => copiando(f, {}), listo: (f) => Boolean(f.copia?.lista), bien: "Quitó el piso y, con la hoja, midió la falda.",
      },
      {
        id: "quitar", nueva: true, en: "copia", di: "Se coló una cinta negra. Toca Quitar y ráyala a lo largo.", nota: "No tienes que ser exacta: la raya se va sola hasta el borde.",
        pista: (f) => copiando(f, { limpia: true }), listo: (f) => Boolean(f.copia?.lista) && sinCinta(f), bien: "Quedó solo la falda.",
      },
      {
        id: "parejo", nueva: true, en: "copia", di: "Marca «Emparejar los dos lados».", nota: "En el piso ninguna prenda queda derecha del todo.",
        pista: (f) => copiando(f, { limpia: true, parejo: true }), listo: (f) => sinCinta(f) && Boolean(f.copia?.parejo), bien: "Los dos costados quedaron iguales.",
      },
      {
        id: "cinta", nueva: true, en: "copia", calma: 700, di: "Mediste la de verdad y dio 59 de ancho. Escríbelo en Ancho.", nota: "Si la foto y tu cinta no dicen lo mismo, manda la cinta.",
        pista: (f) => copiando(f, { limpia: true, parejo: true, ancho: 590 }), listo: (f) => sinCinta(f) && casi(f.copia?.ancho ?? 0, 590, 0.6), bien: (f) => `Queda de ${cm(f.copia!.ancho)} × ${cm(f.copia!.alto)}.`,
      },
      {
        id: "poner", nueva: true, en: "copia", di: "Toca «Poner en la mesa».", pista: (f) => copiando(f, { limpia: true, parejo: true, ancho: 590, poner: true }),
        listo: (f) => !f.copia && Boolean(ultima(f)?.k) && casi(dims(ultima(f)!)[0], 590, 14), bien: "Ya es una pieza: se mueve, se curva y se mide como las demás.",
      },
      {
        id: "margen", di: "Salió el contorno ya cosido. Ponle 1 cm de margen.", nota: "Es lo que se te va en la costura al volver a hacerla.",
        pista: (f) => opcion(f, ultima(f), "margen", { elige: ["10", "1,0 cm"] }), listo: (f) => ultima(f)?.m === 10, bien: "Lista para cortar.",
      },
      {
        id: "media", reto: true, copia: true, nace: true, moldea: "varias", di: "Sácala otra vez, pero solo la mitad, para cortar al doblez.", nota: "Con la misma foto de práctica, y otra vez con 1 cm de margen.",
        arranque: () => ({ els: [], herr: "mover", iman: false, nombre: "Práctica", encuadre: [-60, -40, 720, 680] }),
        criterios: [["Sin la cinta negra", (f) => (f.copia ? sinCinta(f) : esMedia(f) || esEntera(f))], ["Solo la mitad", (f) => (f.copia ? f.copia.mitad : esMedia(f))], ["En la mesa, con 1 cm de margen", (f) => !f.copia && esMedia(f) && ultima(f)!.m === 10]],
        listo: (f) => !f.copia && esMedia(f) && ultima(f)!.m === 10,
        pista: (f) => (f.copia ? copiando(f, { limpia: true, mitad: true, poner: true }) : !ultima(f) ? { senala: "copiar" } : esMedia(f) ? opcion(f, ultima(f), "margen", { elige: ["10", "1,0 cm"] }) : { senala: "deshacer", di: "Esa no era. Toca Deshacer y vuelve a sacarla." }),
        error: (f) => (f.copia || !ultima(f) || esMedia(f) ? null : esEntera(f) ? "Quedó entera: faltó marcar «Solo la mitad». Deshaz y vuelve a sacarla." : "Quedó con la cinta o le falta un pedazo. Deshaz y vuelve a sacarla."), bien: "Media falda, lista para cortar al doblez.",
      },
    ],
  },
  {
    id: "base", extra: true, titulo: "Cambiar un molde base", que: "Vuelves editable una falda lápiz y la alargas.",
    sabes: ["Volver piezas un molde base", "Mover una pieza con sus marcas", "Alargarla sin dibujar"],
    dibujo: () => [pieza("e", [[12, 0], [108, -10], [122, 80], [128, 300], [128, 640], [0, 640], [0, 380], [12, 360]]), pieza("d", [[190, 0], [276, -10], [292, 90], [300, 300], [300, 640], [190, 640]]), { id: "f1", t: "linea", c: ROJO, w: 3, g: true, p: [190, 740, 300, 740] }, { id: "f2", t: "linea", c: ROJO, w: 3, g: true, p: [190, 640, 190, 740] }, { id: "f3", t: "linea", c: ROJO, w: 3, g: true, p: [300, 640, 300, 740] }], pasos: [
      {
        id: "editable", nueva: true, nace: true, di: "Toca «Hacer editable el molde».", nota: "Hasta ahora es una imagen: se ve, pero no se cambia.",
        arranque: async () => { const base = (await (await fetch("/taller/tutorial/falda-lapiz.json")).json()) as Molde; return { els: [], base, herr: "mover", iman: false, nombre: "Práctica", encuadre: [-30, -30, base.ancho + 230, base.alto + 60] }; },
        pista: (f) => (f.base ? { senala: "editable" } : { senala: "deshacer", di: "Se fue el molde. Toca Deshacer." }), listo: (f) => !f.base && f.els.some((e) => cerrado(e) && Boolean(e.k)),
        error: (f) => (!f.base && !f.els.some((e) => e.k) ? "Quitaste el molde. Toca Deshacer para que vuelva." : null), bien: "Ya son piezas sueltas.",
      },
      {
        id: "mover", di: "Toca el delantero, a la derecha, y arrástralo hacia afuera.", nota: "Sus pinzas, hilo y rótulos van con él.",
        pista: (f) => { const e = f.els.find((x) => x.id === f.sel && cerrado(x)) ?? cabezas(f).sort((x, y) => caja(y)[2] - caja(x)[2])[0], m = libre(e, f.els, f.vista.k); return elige(f, e) ?? (f.herr !== "mover" ? { senala: "h-mover" } : arrastra(m, aLaVista(f, [m[0] + 130, m[1]]))); },
        listo: (f, a) => piezas(a.els).some((e) => { const x = elDe(f, e.id); return Boolean(x) && lejos([x!.p[0], x!.p[1]], [e.p[0], e.p[1]]) > 10; }), bien: "Todo lo suyo lo siguió.",
      },
      {
        id: "alargar", moldea: "varias", di: (f, a) => `Alarga esa pieza 10 cm: en Alto escribe ${cm(dims(laElegida(f, a))[1] + 100)}.`, nota: "Crece hacia abajo; la cintura queda donde está.",
        pista: (f, a) => { const o = laElegida(f, a); return opcion(f, elDe(f, o.id), "alto", { escribe: cm(dims(o)[1] + 100) }); },
        listo: (f, a) => grupoDe(a.els, laElegida(f, a)).some((o) => { const e = elDe(f, o.id); return cerrado(o) && Boolean(e) && casi(dims(e!)[1], dims(o)[1] + 100, 2); }), bien: "10 cm más de largo.",
      },
      {
        id: "sola", reto: true, quita: true, di: "Deja en la mesa solo la pieza que alargaste.", nota: "Quita las demás.", encuadre: (f) => alrededor(f.els),
        criterios: [["Queda una sola pieza", (f, a) => cabezas(f).length === 1 && cabezas(a).length > 1], ["Es la que alargaste", (f, a) => Boolean(elDe(f, a.sel))]],
        listo: (f, a) => cabezas(f).length === 1 && Boolean(elDe(f, a.sel)),
        pista: (f, a) => { const mia = elDe(f, a.sel); return !mia ? DESHACER : opcion(f, cabezas(f).find((e) => !grupoDe(f.els, e).some((x) => x.id === mia.id)), "quitar"); },
        error: (f, a) => (!elDe(f, a.sel) ? "Se fue la que alargaste. Toca Deshacer." : null), bien: "Lista para trabajarla sola.",
      },
    ],
  },
  {
    id: "foto", extra: true, titulo: "Calcar una foto", que: "Pones una foto a tamaño real y calcas encima.",
    sabes: ["Poner una foto a escala con una regla", "Fijarla para que no se mueva", "Calcar una pieza con sus medidas reales"],
    dibujo: () => [{ id: "f", t: "foto", c: NEGRO, s: "/taller/tutorial/bolsillo.jpg", p: [0, 0, 240, 252] }],
    pasos: [
      {
        id: "linea", nueva: true, escala: true, di: "Toca «Poner a escala» y traza una línea del 0 al 10 de la regla.", nota: "Esta foto es de práctica. Con las tuyas empiezas en «Traer foto».",
        arranque: async () => ({ els: [{ id: "foto", t: "foto", c: NEGRO, s: await comoTexto("/taller/tutorial/bolsillo.jpg"), p: [0, 0, 160, 168] }], sel: "foto", herr: "mover", iman: false, nombre: "Práctica", encuadre: [-12, -12, 184, 192] }),
        imanes: regla, pista: (f) => (f.calib && !casi(f.calib, diezCm(f), 3) ? { senala: "cancelar", di: "Esa línea no va del 0 al 10. Toca Cancelar y vuelve a trazarla." } : conPieza(f, elDe(f, "foto"), "calibrar", "ponerescala") ?? arrastra(regla(f)[0], regla(f)[1])),
        listo: (f) => f.calib !== null && casi(f.calib, diezCm(f), 3), bien: "Esa línea son 10 cm de verdad.",
      },
      {
        id: "diez", nueva: true, escala: true, di: "Abajo escribe 10 y toca «Poner a escala».", pista: (f) => (f.calib ? { senala: "real", escribe: "10" } : conPieza(f, elDe(f, "foto"), "calibrar", "ponerescala") ?? arrastra(regla(f)[0], regla(f)[1])), imanes: regla,
        listo: (f) => casi(elDe(f, "foto")?.p[2] ?? 0, 240, 9), error: (f) => { const w = elDe(f, "foto")?.p[2] ?? 160; return casi(w, 160, 1) || casi(w, 240, 9) ? null : "La foto quedó de otro tamaño. Deshaz y vuelve a ponerla a escala con 10 cm."; }, bien: "La foto ya está a tamaño real.",
      },
      { id: "fijar", nueva: true, di: "Toca Fijar para que no se mueva mientras calcas.", encuadre: deLaFoto, pista: (f) => opcion(f, elDe(f, "foto"), "fijar"), listo: (f) => Boolean(elDe(f, "foto")?.fijo), bien: "Quieta." },
      {
        id: "calcar", reto: true, nace: true, moldea: "varias", di: "Calca el bolsillo con Pieza, esquina por esquina.", nota: "Por el borde de la tela, no por el pespunte.", encuadre: deLaFoto,
        criterios: [["Cinco esquinas", (f) => puntos(ultima(f) ?? pieza("", [])).length === 5], ["15 cm de ancho", (f) => Boolean(ultima(f)) && casi(dims(ultima(f)!)[0], 150, 5)], ["17 cm de alto", (f) => Boolean(ultima(f)) && casi(dims(ultima(f)!)[1], 170, 5)]],
        listo: (f) => { const e = ultima(f); return Boolean(e) && puntos(e!).length === 5 && casi(dims(e!)[0], 150, 5) && casi(dims(e!)[1], 170, 5); },
        // En una foto las esquinas no caen en la cuadrícula: el imán las corre
        pista: (f) => (ultima(f) ? { senala: "deshacer", di: "Las medidas no dan. Deshaz y calca otra vez, más cerca del borde." } : f.iman ? { senala: "iman", di: "Apaga Imán: en una foto, los puntos van donde estén las esquinas." } : marcar(f, ESQUINAS.map((p) => enFoto(f, p)), 14)),
        error: (f) => { const e = ultima(f); if (!e) return null; const [w, h] = dims(e); return `Mide ${cm(w)} × ${cm(h)} cm y tiene ${puntos(e).length} esquinas. El de la foto es de 15 × 17 con cinco.`; },
        bien: (f) => { const [w, h] = dims(ultima(f)!); return `${cm(w)} × ${cm(h)} cm, sacados de una foto.`; },
      },
    ],
  },
  {
    id: "tallas", extra: true, titulo: "Sacar tallas", que: "De una pieza sacas las demás, sin perder la cintura.",
    sabes: ["Crear tallas de una pieza", "Elegir cuánto crece cada una", "Usar el punto fijo"],
    dibujo: () => { const e = conVuelo()[0]; return [e, ...sinNotas(escalar(e, 30, 14, 2, 1, [0.5, 0]))]; },
    pasos: [
      { id: "abrir", nueva: true, di: "Elige el delantero y toca Tallas.", arranque: () => ({ els: lista(), herr: "mover", iman: false, nombre: "Falda evasé", encuadre: [-340, -60, 680, 610] }), pista: (f) => opcion(f, elDe(f, "delantero"), "tallas"), listo: (f) => f.tallas, bien: "Dos más grandes y una más pequeña." },
      { id: "crece", nueva: true, di: "En Ancho por talla elige 2 cm.", nota: "Cada talla suma 4 de contorno, y el delantero es la mitad.", pista: (f) => conTallas(f, elDe(f, "delantero")) ?? { senala: "t-ta", elige: ["20", "2,0 cm"] }, listo: (f) => f.medidas.ta === 20, bien: "2 cm por talla." },
      { id: "fijo", nueva: true, di: "En Punto fijo elige «Arriba, al centro».", nota: "Ese punto no se mueve: todas las cinturas quedan alineadas.", pista: (f) => conTallas(f, elDe(f, "delantero")) ?? { senala: "t-ancla", elige: ["n", "Arriba, al centro"] }, listo: (f) => f.medidas.ancla === "n", bien: "Crecen hacia abajo y hacia los lados." },
      { id: "crear", nueva: true, nace: true, di: "Toca Crear tallas.", pista: (f) => conTallas(f, elDe(f, "delantero")) ?? { senala: "creartallas" }, listo: (f, a) => nuevos(piezas(f.els), a.els).length >= 2, bien: "Las grandes salen en azul y la pequeña en verde." },
      {
        id: "pretina", reto: true, nace: true, di: "Saca una talla más grande de la pretina: 4 cm más larga, del mismo alto.", nota: "La pretina da toda la vuelta: por eso crece 4.",
        arranque: () => ({ els: pretina(-375, 0), herr: "mover", encuadre: [-440, -120, 880, 320] }),
        criterios: [["Una sola talla más grande", (f, a) => { const n = nuevos(piezas(f.els), a.els); return n.length === 1 && dims(n[0])[0] > 751; }], ["4 cm más larga", (f, a) => nuevos(piezas(f.els), a.els).some((e) => casi(dims(e)[0], 790, 1))], ["El mismo alto", (f, a) => { const n = nuevos(piezas(f.els), a.els); return n.length > 0 && n.every((e) => casi(dims(e)[1], 80, 1)); }]],
        listo: (f, a) => { const n = nuevos(piezas(f.els), a.els); return n.length === 1 && casi(dims(n[0])[0], 790, 1) && casi(dims(n[0])[1], 80, 1); },
        pista: (f, a) => {
          if (nuevos(piezas(f.els), a.els).length) return { senala: "deshacer", di: "Esas no eran. Deshaz y cambia los números." };
          const m = f.medidas, c = conTallas(f, elDe(f, "pretina"));
          return c ?? (m.mas !== 1 ? { senala: "t-mas", elige: ["1", "1"] } : m.menos !== 0 ? { senala: "t-menos", elige: ["0", "0"] } : m.ta !== 40 ? { senala: "t-ta", elige: ["40", "4,0 cm"] } : m.tl !== 0 ? { senala: "t-tl", elige: ["0", "0,0 cm"] } : { senala: "creartallas" });
        },
        bien: "79 × 8 cm: crece donde debe.",
      },
    ],
  },
];

/** El recuadro de lo dibujado, con aire alrededor. */
export function alrededor(els: Trazo[]): [number, number, number, number] {
  const c = els.map(caja), x0 = Math.min(...c.map((q) => q[0])), y0 = Math.min(...c.map((q) => q[1])), w = Math.max(...c.map((q) => q[2])) - x0, h = Math.max(...c.map((q) => q[3])) - y0, m = Math.max(20, Math.max(w, h) * 0.06);
  return [x0 - m, y0 - m, w + 2 * m, h + 2 * m];
}
/** La línea de la pieza con la que está trabajando, como estaba al empezar el paso. */
function laElegida(f: Foto, a: Foto): Trazo { const s = elDe(a, f.sel), o = elDe(a, a.sel); return s && cerrado(s) && (!o || grupoDe(a.els, o).some((x) => x.id === s.id)) ? s : o ?? mayor(a.els)!; }
/** Las piezas de la mesa contando cada grupo una vez (los moldes base traen su margen como otro contorno). */
function cabezas(f: Foto): Trazo[] { const g = new Map<string, Trazo>(); for (const e of piezas(f.els)) { const c = grupoDe(f.els, e)[0]; g.set(c.id, c); } return [...g.values()]; }

// ---------- La falda de práctica que se copia: una foto de 1600 × 1200 con una cinta que se asoma ----------
export const FALDA_FOTO = "/taller/tutorial/falda-foto.jpg";
/** Su contorno, para una foto de 320 × 240. */
export const CONTORNO: P[] = [[57.9, 27.8], [89.9, 32.9], [116.9, 35.2], [147.5, 35.6], [174.6, 33.8], [189, 101.6], [200.5, 199.7], [180.3, 204.3], [159.9, 207.2], [139.1, 208.7], [115.1, 208.9], [89.3, 208.1], [64.9, 205.7], [42, 201.6], [23.7, 196.9], [40.1, 96.1], [44.8, 75.3]];
const CINTA: P[] = [[912, 201], [986, 198.5], [1048, 192], [1112, 177]], PARTE = 0.3424;
const sinCinta = (f: Foto) => Boolean(f.copia) && Math.abs(f.copia!.area - PARTE) < 0.0034;
const esMedia = (f: Foto) => { const e = ultima(f); return Boolean(e) && casi(dims(e!)[0], 296, 9) && casi(dims(e!)[1], 586, 16); };
const esEntera = (f: Foto) => { const e = ultima(f); return Boolean(e) && casi(dims(e!)[0], 592, 14) && casi(dims(e!)[1], 586, 16); };
/** Lo que sigue dentro de la pantalla de copiar para llegar a lo pedido, desde donde esté. */
function copiando(f: Foto, quiere: { limpia?: boolean; parejo?: boolean; mitad?: boolean; ancho?: number; poner?: boolean }): Pista {
  const c = f.copia!;
  if (!c.foto) return { senala: "p-practica" };
  if (!c.lista) return { di: "Buscando la hoja y siguiendo el borde…" };
  if (quiere.limpia && !sinCinta(f)) {
    if (c.area < PARTE) return c.retoques ? { senala: "p-deshacer", di: "Se fue un pedazo de la falda. Toca Deshacer." } : { senala: "p-agregar" };
    if (c.herr !== "quitar") return { senala: "p-quitar" };
    return CINTA.every(([x, y]) => { const X = c.vista.x + x * c.vista.k, Y = c.vista.y + y * c.vista.k; return X > 8 && Y > 8 && X < c.tam[0] - 8 && Y < c.tam[1] - 8; }) ? { gesto: { t: "foto", q: CINTA } } : { senala: "p-todo", di: "La cinta quedó fuera de la vista. Toca Ver todo." };
  }
  if (quiere.mitad && !c.mitad) return { senala: "p-mitad" };
  if (quiere.parejo && c.mitad) return { senala: "p-mitad", di: "Esta vez va entera: quita «Solo la mitad»." };
  if (quiere.parejo && !c.parejo) return { senala: "p-parejo" };
  if (quiere.ancho && !casi(c.ancho, quiere.ancho, 0.6)) return { senala: "p-ancho", escribe: cm(quiere.ancho) };
  return quiere.poner ? { senala: "p-poner" } : {};
}

// ---------- La foto de práctica: un bolsillo de 15 × 17 con una regla al lado ----------
const ESQUINAS: P[] = [[45, 20], [195, 20], [195, 160], [120, 190], [45, 160]];
/** El 0 y el 10 de la regla, estén donde estén, y cuánto hay entre los dos al tamaño que tenga la foto. */
function regla(f: Foto): P[] { return [enFoto(f, [20, 209]), enFoto(f, [120, 209])]; }
function diezCm(f: Foto): number { return ((elDe(f, "foto")?.p[2] ?? 240) * 100) / 240; }
function enFoto(f: Foto, [x, y]: P): P { const [x0, y0, w, h] = elDe(f, "foto")?.p ?? [0, 0, 240, 252]; return [x0 + (x * w) / 240, y0 + (y * h) / 252]; }
function deLaFoto(f: Foto): [number, number, number, number] { const [x, y, w, h] = elDe(f, "foto")?.p ?? [0, 0, 240, 252]; return [x - 12, y - 12, w + 24, h + 24]; }
async function comoTexto(url: string): Promise<string> {
  const b = await (await fetch(url)).blob();
  return new Promise((bien, mal) => { const l = new FileReader(); l.onload = () => bien(String(l.result)); l.onerror = mal; l.readAsDataURL(b); });
}

// ---------- Repaso: ejercicios sueltos, mezclados y con números distintos cada vez ----------
type Ejercicio = { id: string; leccion: string; hacer: () => Paso };
const uno = <T,>(v: readonly T[]): T => v[Math.floor(Math.random() * v.length)];
export const EJERCICIOS: Ejercicio[] = [
  { id: "rayon", leccion: "mesa", hacer: () => soloUno(uno(["rojo", "azul", "negro"] as const)) },
  { id: "bolsillo", leccion: "exacta", hacer: () => bolsillo(uno([120, 130, 150, 165]), uno([140, 155, 170, 180]), uno([5, 7, 10, 15])) },
  { id: "media", leccion: "pieza", hacer: () => mediaAEntera(uno([7, 10, 15])) },
  { id: "pinzas", leccion: "forma", hacer: () => dosPinzas(uno([20, 25, 30]), uno([80, 90, 120])) },
  { id: "vuelo", leccion: "forma", hacer: () => masVuelo(uno([50, 80, 150])) },
  { id: "lista", leccion: "coser", hacer: () => dejarLista(uno([7, 10, 15])) },
  { id: "sobra", leccion: "revisar", hacer: () => cuantoSobra(uno([9, 12, 20, 24])) },
  { id: "tela", leccion: "tela", hacer: () => telaSuelta(uno([2, 3]), uno([110, 140, 150] as const)) },
  { id: "cuenta", leccion: "precio", hacer: () => cuenta(uno([1.2, 1.5, 0.8]), uno([19000, 24000, 32000]), uno([30000, 40000, 45000]), uno([60, 80, 100])) },
  { id: "escala", leccion: "papel", hacer: () => escalaMal(uno([94, 95, 96, 104])) },
  { id: "boca", leccion: "adentro", hacer: () => bocaCurva(uno([170, 175, 180])) },
];
/** Tres ejercicios de lo que ya aprendió, empezando por lo que hace más tiempo no practica. */
export function armarRepaso(hechas: Record<string, number>, ejercicios: Record<string, number>): { ids: string[]; leccion: Leccion } {
  const van = EJERCICIOS.filter((e) => hechas[e.leccion]).map((e) => ({ e, t: ejercicios[e.id] ?? 0, r: Math.random() })).sort((a, b) => a.t - b.t || a.r - b.r).slice(0, 3).map((x) => x.e);
  const pasos = van.map((e) => e.hacer());
  return { ids: van.map((e) => e.id), leccion: { id: "repaso", titulo: "Repaso", que: "", sabes: [], dibujo: () => [], pasos } };
}
export const leccionDe = (id: string) => LECCIONES.find((l) => l.id === id);
