// Las demostraciones animadas: escenas cortas dibujadas con el mismo motor de la mesa, no videos.
// Lo que se ve crecer, curvarse o abrirse es la operación de verdad, con sus medidas.
import { enCm } from "../cotas";
import type { Trazo } from "../datos";
import { asasDeMarca, conTamano, deslizar, girarA, medioDe } from "../marcas";
import { agregar, escribir, largoDe, leer, medidaDeTramo, mover, quitar, tramos, unir, volver } from "../puntos";
import { bordeEn, curvarLado, darVuelo, escalar, puntos, transformar, type P } from "../trazos";
import { BAJA, comoEspalda, conPinzas, conVuelo, curvada, enCintura, enCostado, entero, etiqueta, hilo, lista, MEDIO, NEGRO, pieza, piquete, ROJO } from "./falda";
import { CONTORNO, conBolsa, E_BOLSA, FALDA_FOTO } from "./lecciones";
import type { Gesto } from "./tipos";

export type Cuadro = {
  els: Trazo[] | ((t: number) => Trazo[]);
  ms: number;
  gesto?: Gesto;
  /** Puntos numerados y cuántos van puestos. */
  puntos?: P[]; van?: number;
  /** Bordes resaltados y un texto sobre la mesa, con su sitio. */
  bordes?: [P[], string][]; texto?: [string, P] | ((t: number) => [string, P]);
  /** El elemento que enseña sus puntos, y el que enseña sus asas de girar y agrandar. */
  nodos?: string; asas?: string;
  pie?: string;
};
export type Demo = { caja: [number, number, number, number]; cuadros: Cuadro[] };

const r1 = (n: number) => Math.round(n * 10) / 10;
const CAJA: Demo["caja"] = [-340, -60, 680, 620];

/** Medio delantero abriéndose sobre su doblez. */
const abriendo = (t: number): Trazo[] => [pieza("d", [...MEDIO, ...[...MEDIO].slice(1, 5).reverse().map(([x, y]): P => [-x * Math.max(0.001, t), y])])];
const curvando = (t: number): Trazo[] => { const e = entero(); return t < 0.03 ? [e] : [curvarLado(e, bordeEn(e, [100, 0]), [0, BAJA * t])]; };
function volando(t: number): Trazo[] {
  const [e, ...m] = conPinzas();
  if (t < 0.02) return [e, ...m];
  const v = darVuelo(e, [0, 500], 100 * t)!;
  return [v.pieza, ...m.map((x) => ({ ...x, p: puntos(x).flatMap((q) => v.mapa(q)).map(r1) }))];
}
const conMargen = (t: number): Trazo[] => { const [e, ...m] = conVuelo(); return [{ ...e, m: 10 * t }, ...m]; };
const linea = (a: P, b: P, t: number): P[] => [a, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]];
const punteada = (q: P[]): Trazo => ({ id: "x", t: "linea", c: ROJO, g: true, p: q.flat() });
/** Una medida puesta en la cadera: sigue a la falda mientras se le da vuelo. */
const CAD: [P, P] = [enCostado(entero(), -1, 200), enCostado(entero(), 1, 200)];
const cadera = (t: number): [P, P] => { if (t < 0.02) return CAD; const v = darVuelo(conPinzas()[0], [0, 500], 100 * t)!; return [v.mapa(CAD[0]), v.mapa(CAD[1])]; };
const midiendo = (t: number): [string, P] => { const [a, b] = cadera(t); return [`${enCm(Math.hypot(b[0] - a[0], b[1] - a[1]))} cm`, [-62, (a[1] + b[1]) / 2 - 16]]; };
/** La pieza a medio marcar: las líneas entre los puntos que van puestos. */
const marcando = (q: P[], n: number): Trazo[] => (n > 1 ? [{ id: "m", t: "linea", c: NEGRO, p: q.slice(0, n).flat() }] : []);

const L = lista(), E = L[0], CI = enCostado(E, -1, 200), CD = enCostado(E, 1, 200), ALTO = enCostado(E, 1, 120);
const MARCAR: Cuadro[] = MEDIO.map((p, i): Cuadro => ({ els: marcando(MEDIO, i), ms: 620, puntos: MEDIO, van: i, gesto: { t: "toca", p }, pie: "Marcas medio delantero, punto por punto" }));

/** La falda completa, de los puntos a la pieza lista para cortar. */
export const FALDA: Demo = {
  caja: CAJA,
  cuadros: [
    ...MARCAR,
    { els: [pieza("d", MEDIO)], ms: 500, pie: "Marcas medio delantero, punto por punto" },
    { els: [pieza("d", MEDIO)], ms: 1100, gesto: { t: "toca", p: [0, 250] }, pie: "La desdoblas por el centro" },
    { els: abriendo, ms: 800, pie: "La desdoblas por el centro" },
    { els: [entero()], ms: 1500, gesto: { t: "arrastra", de: [0, 0], a: [0, 60] }, pie: "Curvas la cintura" },
    { els: curvando, ms: 700, pie: "Curvas la cintura" },
    { els: [curvada()], ms: 900, gesto: { t: "toca", p: enCintura(curvada(), -100) }, pie: "Pones las pinzas" },
    { els: conPinzas().slice(0, 4), ms: 900, gesto: { t: "toca", p: enCintura(curvada(), 100) }, pie: "Pones las pinzas" },
    { els: conPinzas(), ms: 1100, gesto: { t: "toca", p: [0, 500] }, pie: "Le das vuelo al ruedo" },
    { els: volando, ms: 1000, pie: "Le das vuelo al ruedo" },
    { els: conMargen, ms: 700, pie: "Margen, hilo y piquetes" },
    { els: L.filter((e) => e.t !== "nota"), ms: 2600, pie: "Lista para cortar" },
  ],
};

const TAPA: P[] = [[0, 0], [150, 0], [150, 90], [75, 130], [0, 90]];
const rect = (w: number, h: number): Trazo => pieza("r", [[0, 0], [w, 0], [w, h], [0, h]]);
const RAYA: Trazo = { id: "g", t: "trazo", c: NEGRO, w: 3, p: Array.from({ length: 41 }, (_, i): P => { const t = i / 40; return [40 + t * 220 + Math.cos(t * Math.PI * 6) * 26, 95 + Math.sin(t * Math.PI * 6) * 46]; }).flat() };
const dos = (dx: number): Trazo[] => [...L, ...comoEspalda(L, dx)];
const FOTO = (k: number): Trazo => ({ id: "f", t: "foto", c: NEGRO, s: "/taller/tutorial/bolsillo.jpg", p: [120 - 120 * k, 126 - 126 * k, 240 * k, 252 * k] });
const BOLSILLO: P[] = [[45, 20], [195, 20], [195, 160], [120, 190], [45, 160]];

// Copiar una prenda: la foto de práctica, el borde que se dibuja solo, la cinta que se quita y la pieza que queda
const PRENDA = (o = 1): Trazo => ({ id: "f", t: "foto", c: NEGRO, s: FALDA_FOTO, o, p: [0, 0, 320, 240] }), CON_CINTA: P[] = [...CONTORNO.slice(0, 5), [200, 32], [225.2, 26.4], [222.8, 36], [229.4, 41.6], [206, 46.8], [177.6, 47.2], ...CONTORNO.slice(5)];
const borde = (q: P[], c = "#ffffff"): Trazo => ({ ...pieza("p", q), c, w: 3 }), siguiendo = (t: number): Trazo[] => { const n = 2 + Math.round(t * (CON_CINTA.length - 1)); return [PRENDA(), n > CON_CINTA.length ? borde(CON_CINTA) : { id: "p", t: "linea", c: "#ffffff", w: 3, p: CON_CINTA.slice(0, n).flat() }]; };

export const DEMOS: Record<string, Demo> = {
  deshacer: { caja: [0, 0, 300, 190], cuadros: [{ els: [RAYA], ms: 1700, gesto: { t: "dedos", n: 2, que: "toca" } }, { els: [], ms: 900 }, { els: [], ms: 1700, gesto: { t: "dedos", n: 3, que: "toca" } }, { els: [RAYA], ms: 900 }] },
  acercar: { caja: [0, 0, 300, 190], cuadros: [{ els: [RAYA], ms: 1500, gesto: { t: "dedos", n: 2, que: "abre" } }, { els: (t) => [{ ...RAYA, p: RAYA.p.map((v, i) => (i % 2 ? 95 + (v - 95) * (1 + t * 0.8) : 150 + (v - 150) * (1 + t * 0.8))) }], ms: 700 }, { els: (t) => [{ ...RAYA, p: RAYA.p.map((v, i) => (i % 2 ? 95 + (v - 95) * (1.8 - t * 0.8) : 150 + (v - 150) * (1.8 - t * 0.8))) }], ms: 900 }] },
  exacta: { caja: [-60, -70, 880, 330], cuadros: [{ els: [rect(480, 190)], ms: 900, texto: ["48 × 19 cm", [150, 105]] }, { els: (t) => [rect(480 + 270 * t, 190)], ms: 600, texto: ["Ancho 75", [150, 105]] }, { els: (t) => [rect(750, 190 - 110 * t)], ms: 600, texto: ["Alto 8", [290, 50]] }, { els: [rect(750, 80)], ms: 1500, texto: ["75 × 8 cm", [290, 50]] }] },
  pieza: { caja: [-70, -60, 420, 620], cuadros: [...MARCAR, { els: marcando(MEDIO, 6), ms: 900, puntos: MEDIO, van: 6, gesto: { t: "toca", p: MEDIO[0] } }, { els: [pieza("d", MEDIO)], ms: 1500 }] },
  desdoblar: { caja: CAJA, cuadros: [{ els: [pieza("d", MEDIO)], ms: 1600, gesto: { t: "toca", p: [0, 250] } }, { els: abriendo, ms: 900 }, { els: abriendo(1), ms: 1400 }] },
  curvar: { caja: CAJA, cuadros: [{ els: [entero()], ms: 1700, gesto: { t: "arrastra", de: [0, 0], a: [0, 70] } }, { els: (t) => { const e = entero(); return t < 0.03 ? [e] : [curvarLado(e, bordeEn(e, [100, 0]), [0, 40 * t])]; }, ms: 700 }, { els: () => { const e = entero(); return [curvarLado(e, bordeEn(e, [100, 0]), [0, 40])]; }, ms: 1400 }] },
  pinza: { caja: CAJA, cuadros: [{ els: [curvada()], ms: 1300, gesto: { t: "toca", p: enCintura(curvada(), -100) } }, { els: conPinzas().slice(0, 4), ms: 1300, gesto: { t: "toca", p: enCintura(curvada(), 100) } }, { els: conPinzas(), ms: 1500 }] },
  vuelo: { caja: CAJA, cuadros: [{ els: conPinzas(), ms: 1500, gesto: { t: "toca", p: [0, 500] } }, { els: volando, ms: 1000 }, { els: conVuelo(), ms: 1500 }] },
  margen: { caja: CAJA, cuadros: [{ els: conVuelo(), ms: 900 }, { els: conMargen, ms: 700 }, { els: conMargen(1), ms: 1600, texto: ["Margen de 1 cm", [-105, 270]] }] },
  hilo: { caja: CAJA, cuadros: [{ els: conMargen(1), ms: 1600, gesto: { t: "arrastra", de: [0, 170], a: [0, 410] } }, { els: (t) => [...conMargen(1), hilo("h", [0, 170], [0, 171 + 239 * t])], ms: 500 }, { els: [...conMargen(1), hilo("h", [0, 170], [0, 410])], ms: 1400 }] },
  piquete: { caja: CAJA, cuadros: [{ els: conMargen(1), ms: 1300, gesto: { t: "toca", p: CI } }, { els: [...conMargen(1), { ...piquete("a", E, CI), w: 3 }], ms: 1300, gesto: { t: "toca", p: ALTO } }, { els: [...conMargen(1), { ...piquete("a", E, CI), w: 3 }, { ...piquete("b", E, ALTO), w: 3 }], ms: 1900, gesto: { t: "arrastra", de: ALTO, a: CD } },
    { els: (t) => [...conMargen(1), { ...piquete("a", E, CI), w: 3 }, deslizar({ ...piquete("b", E, ALTO), w: 3 }, [ALTO[0] + (CD[0] - ALTO[0]) * t, ALTO[1] + (CD[1] - ALTO[1]) * t], [E], 1)], ms: 600 }, { els: [...conMargen(1), { ...piquete("a", E, CI), w: 3 }, { ...piquete("b", E, CD), w: 3 }], ms: 1400 }] },
  etiqueta: { caja: CAJA, cuadros: [{ els: conMargen(1), ms: 900 }, { els: [...conMargen(1), { ...etiqueta("n", [-120, 200], "", ""), z: 26, s: "DOBLE EME\nPieza: \nTalla: \nCortar: " }], ms: 1100 }, { els: [...conMargen(1), { ...etiqueta("n", [-120, 200], "", ""), z: 26, s: "DOBLE EME\nPieza: Delantero\nTalla: 8\nCortar: 1 en tela" }], ms: 1500 }] },
  acomodar: (() => {
    const v = conVuelo(), n: Trazo = { ...etiqueta("n", [-130, 250], "", ""), z: 24, s: "Pieza: Delantero\nTalla: 8\nCortar: 1 en tela" }, c = medioDe(n), e = (t: number) => girarA(n, -90 * t), k = 400 / CAJA[2], A = (t: number) => asasDeMarca(e(t), k);
    const arco = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => A(t).giro), q = A(1).tam, lejos = (f: number): P => [c[0] + (q[0] - c[0]) * f, c[1] + (q[1] - c[1]) * f];
    return { caja: CAJA, cuadros: [
      { els: [...v, n], ms: 1000, asas: "n" }, { els: [...v, n], ms: 2500, asas: "n", gesto: { t: "traza", q: arco } }, { els: (t) => [...v, e(t)], ms: 800, asas: "n" },
      { els: [...v, e(1)], ms: 1900, asas: "n", gesto: { t: "arrastra", de: q, a: lejos(1.45) } }, { els: (t) => [...v, conTamano(e(1), 24 * (1 + 0.45 * t))], ms: 600, asas: "n" }, { els: [...v, conTamano(e(1), 24 * 1.45)], ms: 1500 },
    ] };
  })(),
  puntos: (() => {
    // El mismo bolsillo de la lección, con las operaciones de verdad
    const [d, ...sueltas] = conBolsa(), b = unir(sueltas[0], sueltas).union, h = leer(b)!, l = tramos(h).find((t) => !t.curvo)!.p, m: P = [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2], con = agregar(h, m)!, va = (t: number) => mover(con.h, con.j, [m[0] - 24 * t, m[1]]);
    const cu = volver(va(1), con.j, true), i = tramos(cu.h).findIndex((t) => t.p.some((p) => Math.hypot(p[0] - m[0] + 24, p[1] - m[1]) < 0.5)), l0 = largoDe(tramos(cu.h)[i].p), curva = escribir(b, cu.h), larga = (t: number) => medidaDeTramo(curva, i, l0 + (170 - l0) * t, "curva")!;
    const fin = leer(larga(1))!, j = fin.nodos.findIndex((x) => !x.curvo && Math.hypot(x.p[0] - 165, x.p[1] - 240) < 4), sin = escribir(b, quitar(fin, j)), sitio: P = [m[0] + 20, m[1] + 5];
    return { caja: E_BOLSA, cuadros: [
      { els: [d, b], ms: 1500, nodos: b.id, gesto: { t: "toca", p: m } }, { els: [d, escribir(b, con.h)], ms: 1900, nodos: b.id, gesto: { t: "arrastra", de: m, a: [m[0] - 24, m[1]] } }, { els: (t) => [d, escribir(b, va(t))], ms: 450, nodos: b.id },
      { els: [d, escribir(b, va(1))], ms: 700, nodos: b.id, texto: ["En curva", sitio] }, { els: [d, curva], ms: 1000, nodos: b.id, texto: [`${enCm(l0)} cm`, sitio] }, { els: (t) => [d, larga(t)], ms: 600, nodos: b.id, texto: (t) => [`${enCm(l0 + (170 - l0) * t)} cm`, sitio] },
      { els: [d, larga(1)], ms: 1700, nodos: b.id, gesto: { t: "toca", p: fin.nodos[j].p }, texto: ["17,0 cm", sitio] }, { els: [d, sin], ms: 900, nodos: b.id, texto: ["17,0 cm", sitio] }, { els: [d, sin], ms: 1300 },
    ] };
  })(),
  unir: (() => {
    const [d, ...s] = conBolsa(), b = unir(s[0], s).union, medio = (e: Trazo): P => { const q = puntos(e); return q.length > 2 ? q[q.length >> 1] : [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]; };
    return { caja: E_BOLSA, cuadros: [{ els: [d, ...s.map((e, i) => ({ ...e, c: [ROJO, "#1456c4", "#0d8a4f"][i] }))], ms: 1900, gesto: { t: "toca", p: medio(s[0]) } }, { els: [d, b], ms: 1900, nodos: b.id }] };
  })(),
  medir: { caja: CAJA, cuadros: [
    { els: conPinzas(), ms: 1700, gesto: { t: "arrastra", de: CAD[0], a: CAD[1] } }, { els: (t) => [...conPinzas(), punteada(linea(...CAD, t))], ms: 500 }, { els: [...conPinzas(), punteada(CAD)], ms: 1100, texto: midiendo(0) },
    { els: [...conPinzas(), punteada(CAD)], ms: 1400, texto: midiendo(0), gesto: { t: "toca", p: [0, 500] } }, { els: (t) => [...volando(t), punteada(cadera(t))], ms: 1000, texto: midiendo }, { els: [...conVuelo(), punteada(cadera(1))], ms: 1800, texto: midiendo(1) },
  ] },
  casar: {
    caja: [-340, -60, 1300, 620],
    cuadros: [
      { els: dos(640).filter((e) => e.t !== "nota"), ms: 1300, gesto: { t: "toca", p: enCostado(E, 1, 330) } },
      { els: dos(640).filter((e) => e.t !== "nota"), ms: 1300, bordes: [[bordeEn(E, enCostado(E, 1, 330)).p, ROJO]], gesto: { t: "toca", p: [640 - enCostado(E, 1, 330)[0], 330] } },
      { els: dos(640).filter((e) => e.t !== "nota"), ms: 2000, bordes: [[bordeEn(E, enCostado(E, 1, 330)).p, ROJO], [bordeEn(E, enCostado(E, -1, 330)).p.map(([x, y]): P => [x + 640, y]), "#1456c4"]], texto: ["50,3 y 50,3: casan", [130, 545]] },
    ],
  },
  tallas: { caja: [-370, -80, 740, 670], cuadros: [{ els: [conVuelo()[0]], ms: 1000 }, { els: [conVuelo()[0], ...escalar(conVuelo()[0], 24, 10, 1, 0, [0.5, 0]).filter((e) => e.t !== "nota")], ms: 700 }, { els: [conVuelo()[0], ...escalar(conVuelo()[0], 24, 10, 2, 1, [0.5, 0]).filter((e) => e.t !== "nota")], ms: 2000 }] },
  duplicar: { caja: [-340, -60, 1300, 620], cuadros: [{ els: L, ms: 900 }, { els: (t) => dos(640 * t), ms: 900 }, { els: dos(640), ms: 1300 }] },
  girar: { caja: [-60, -70, 270, 270], cuadros: [{ els: [pieza("t", TAPA)], ms: 900 }, { els: (t) => { const a = (t * Math.PI) / 2, c: P = [75, 65]; return [pieza("t", TAPA.map(([x, y]): P => [c[0] + (x - c[0]) * Math.cos(a) - (y - c[1]) * Math.sin(a), c[1] + (x - c[0]) * Math.sin(a) + (y - c[1]) * Math.cos(a)]))]; }, ms: 700 }, { els: [transformar(pieza("t", TAPA), "girar")], ms: 1300 }] },
  prenda: {
    caja: [-8, -8, 336, 256],
    cuadros: [
      { els: [PRENDA()], ms: 900, pie: "Una foto desde arriba, con una hoja carta al lado" }, { els: siguiendo, ms: 1300, pie: "Encuentra el borde y mide con la hoja" },
      { els: [PRENDA(), borde(CON_CINTA)], ms: 2100, gesto: { t: "traza", q: [[182, 40], [203, 39.4], [224, 34]] }, pie: "Lo que sobra se quita con una raya" }, { els: [PRENDA(), borde(CONTORNO)], ms: 900, pie: "Lo que sobra se quita con una raya" },
      { els: (t) => [PRENDA(1 - 0.72 * t), borde(CONTORNO, NEGRO)], ms: 600, pie: "Queda la pieza, a tamaño real" }, { els: [PRENDA(0.28), borde(CONTORNO, NEGRO)], ms: 2000, texto: ["59 × 58,6 cm", [66, 128]], pie: "Queda la pieza, a tamaño real" },
    ],
  },
  foto: {
    caja: [-10, -10, 260, 272],
    cuadros: [
      { els: [FOTO(0.66)], ms: 1900, gesto: { t: "arrastra", de: [54, 180.8], a: [120, 180.8] } },
      { els: [FOTO(0.66), punteada([[54, 180.8], [120, 180.8]])], ms: 900, texto: ["10 cm", [70, 172]] },
      { els: (t) => [FOTO(0.66 + 0.34 * t)], ms: 700 },
      ...BOLSILLO.map((p, i): Cuadro => ({ els: [FOTO(1), ...marcando(BOLSILLO, i).map((e) => ({ ...e, c: ROJO, w: 3 }))], ms: 560, gesto: { t: "toca", p } })),
      { els: [FOTO(1), { ...pieza("b", BOLSILLO), c: ROJO, w: 3 }], ms: 1700 },
    ],
  },
  largo: { caja: [-340, -60, 680, 720], cuadros: [{ els: conMargen(1), ms: 1000 }, { els: (t) => { const v = conVuelo(); return v.map((e, i) => ({ ...e, ...(i ? {} : { m: 10 }), p: e.p.map((n, j) => (j % 2 ? r1(-9 + (n + 9) * (1 + 0.2 * t)) : n)) })); }, ms: 800 }, { els: conVuelo().map((e, i) => ({ ...e, ...(i ? {} : { m: 10 }), p: e.p.map((n, j) => (j % 2 ? r1(-9 + (n + 9) * 1.2) : n)) })), ms: 1500, texto: ["10 cm más largo", [-110, 330]] }] },
  circulo: { caja: [-20, -20, 240, 240], cuadros: [{ els: [{ id: "c", t: "elipse", c: NEGRO, p: [0, 0, 200, 200] }], ms: 1200 }, { els: (t) => [{ id: "c", t: "elipse", c: NEGRO, p: [0, 0, 200, 200], m: 10 * t }], ms: 600 }, { els: [{ id: "c", t: "elipse", c: NEGRO, p: [0, 0, 200, 200], m: 10 }], ms: 1400 }] },
};
