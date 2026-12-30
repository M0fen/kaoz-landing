// La falda del curso: las mismas piezas que Eme va haciendo en las lecciones, sacadas con el motor real de la mesa.
// Sirven para dejar lista la mesa al empezar cada lección y para revisar lo que ella hizo. Todo en milímetros.
import { letrero } from "../cotas";
import type { Trazo } from "../datos";
import { puestasDe, separado } from "../medir";
import { alTrazo, areaDe, asasDe, bordeEn, caja, cerrado, curvarLado, darVuelo, dentro, desdoblar, distancia, gruposDe, pinza, puntos, type P } from "../trazos";

export const NEGRO = "#111111", ROJO = "#ee1c25";
const r1 = (n: number) => Math.round(n * 10) / 10;
export const pieza = (id: string, q: P[], mas: Partial<Trazo> = {}): Trazo => ({ id, t: "pieza", c: NEGRO, p: q.flat().map(r1), ...mas });
const conId = (els: Trazo[], pre: string) => els.map((e, i) => ({ ...e, id: `${pre}${i}` }));

/** Medio delantero: cintura de 72 (÷ 4, más 3 de pinza), cadera de 96 (÷ 4) y 50 de largo. El doblez va en x = 0. */
export const MEDIO: P[] = [[0, 0], [210, 0], [230, 100], [240, 200], [240, 500], [0, 500]];
export const entero = () => desdoblar(pieza("delantero", MEDIO), [0, 250]);
export const BAJA = 15;
export const curvada = () => { const e = entero(); return curvarLado(e, bordeEn(e, [100, 0]), [0, BAJA]); };
/** Dónde quedó el centro de la cintura (0, 0 en el trazado original): ella puede haber corrido la falda de sitio. El ruedo siempre está a 500 de ahí. */
export const origen = (e: Trazo): P => { const c = caja({ ...e, m: 0 }); return [(c[0] + c[2]) / 2, c[3] - 500]; };
/** Un punto de la cintura a x milímetros del centro. */
export const enCintura = (e: Trazo, x: number): P => alTrazo(e, [origen(e)[0] + x, caja({ ...e, m: 0 })[1] + 5]).p;
/** El punto del costado (lado 1 = derecho, −1 = izquierdo) a cierta altura desde la cintura. */
export function enCostado(e: Trazo, lado: 1 | -1, alto: number): P {
  const q = puntos(e), n = q.length, y = origen(e)[1] + alto;
  let mejor: P = q[0], x = -Infinity;
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n];
    if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue;
    const t = (y - a[1]) / (b[1] - a[1]), px = a[0] + t * (b[0] - a[0]);
    if (px * lado > x) { x = px * lado; mejor = [px, y]; }
  }
  return mejor;
}
export const conPinzas = (): Trazo[] => { const e = curvada(); return [e, ...conId(pinza(e, enCintura(e, -100), 30, 100), "pa"), ...conId(pinza(e, enCintura(e, 100), 30, 100), "pb")]; };
export function conVuelo(): Trazo[] {
  const [e, ...marcas] = conPinzas(), v = darVuelo(e, [0, 500], 100)!;
  return [v.pieza, ...marcas.map((m) => ({ ...m, p: puntos(m).flatMap((q) => v.mapa(q)).map(r1) }))];
}
export const piquete = (id: string, e: Trazo, m: P): Trazo => { const { p, n } = alTrazo(e, m); return { id, t: "linea", f: "piquete", c: NEGRO, p: [p[0] - n[0] * 3, p[1] - n[1] * 3, p[0] + n[0] * 3, p[1] + n[1] * 3].map(r1) }; };
export const hilo = (id: string, a: P, b: P): Trazo => ({ id, t: "linea", f: "hilo", c: NEGRO, p: [...a, ...b] });
export const etiqueta = (id: string, p: P, nombre: string, cortar: string): Trazo => ({ id, t: "nota", c: NEGRO, p, z: 11, s: `DOBLE EME\nFalda evasé\nPieza: ${nombre}\nTalla: 8\nCortar: ${cortar}` });
/** El delantero listo para cortar. */
export function lista(): Trazo[] {
  const [e, ...m] = conVuelo(), p = { ...e, m: 10 };
  return [p, ...m, hilo("hd", [0, 190], [0, 400]), piquete("qd", e, enCostado(e, 1, 200)), piquete("qi", e, enCostado(e, -1, 200)), etiqueta("nd", [28, 250], "Delantero", "1 en tela")];
}
const mover = (els: Trazo[], dx: number, dy: number, pre: string): Trazo[] => els.map((e) => ({ ...e, id: `${pre}${e.id}`, p: e.p.map((v, i) => r1(v + (i % 2 ? dy : dx))) }));
/** El delantero corrido a un lado y vuelto espalda. */
export const comoEspalda = (d: Trazo[], dx: number): Trazo[] => mover(d, dx, 0, "e-").map((e) => (e.t === "nota" ? { ...e, s: (e.s ?? "").replace(/Pieza:.*/, "Pieza: Espalda") } : e));
/** La pretina: 75 × 8 (72 de cintura y 3 de cruce), con su esquina de arriba a la izquierda en (x, y). */
export const pretina = (x: number, y: number, completa = true): Trazo[] => {
  const e = pieza("pretina", [[x, y], [x + 750, y], [x + 750, y + 80], [x, y + 80]], completa ? { m: 10 } : {});
  return completa ? [e, hilo("hp", [x + 250, y + 55], [x + 500, y + 55]), piquete("qp", e, [x + 375, y])] : [e];
};

// ---------- Lo que la guía revisa ----------
export const piezas = (els: Trazo[]) => els.filter((e) => e.t === "pieza");
export const nuevos = (els: Trazo[], antes: Trazo[]) => { const ya = new Set(antes.map((e) => e.id)); return els.filter((e) => !ya.has(e.id)); };
export const dims = (e: Trazo): [number, number] => { const c = caja({ ...e, m: 0 }); return [c[2] - c[0], c[3] - c[1]]; };
export const casi = (v: number, meta: number, tol: number) => Math.abs(v - meta) <= tol;
export const grupoDe = (els: Trazo[], e: Trazo) => gruposDe(els).grupos.find((g) => g.some((x) => x.id === e.id)) ?? [e];
export const mayor = (els: Trazo[]) => piezas(els).sort((a, b) => dims(b)[0] * dims(b)[1] - dims(a)[0] * dims(a)[1])[0] as Trazo | undefined;

/** Cuánto baja la cintura en el centro, medido desde sus dos puntas. */
export function bajaCintura(e: Trazo): number {
  const q = puntos(e), arriba = q.filter((p) => p[1] < caja({ ...e, m: 0 })[1] + 60), x = arriba.map((p) => p[0]), i = Math.min(...x), d = Math.max(...x);
  const punta = Math.min(...arriba.filter((p) => p[0] < i + 1 || p[0] > d - 1).map((p) => p[1])), medio = arriba.filter((p) => Math.abs(p[0] - (i + d) / 2) < (d - i) * 0.2);
  return medio.length ? Math.max(...medio.map((p) => p[1])) - punta : 0;
}
/** El largo del ruedo: el borde de abajo, de esquina a esquina. */
export const ruedo = (e: Trazo) => { const c = caja({ ...e, m: 0 }); return bordeEn(e, [(c[0] + c[2]) / 2, c[3] + 40]).l; };
/** Las pinzas puestas (se cuentan por su eje, que va punteado). */
export const pinzas = (els: Trazo[]) => els.filter((e) => e.t === "linea" && e.g && e.w === 1 && !e.f);
/** Qué tanto se aparta un borde de la recta entre dos esquinas. Positivo si la curva entra en la pieza. */
export function flecha(e: Trazo, a: P, b: P): number {
  const q = puntos(e), n = q.length, cerca = (m: P) => q.reduce((k, p, i) => (Math.hypot(p[0] - m[0], p[1] - m[1]) < Math.hypot(q[k][0] - m[0], q[k][1] - m[1]) ? i : k), 0), ia = cerca(a), ib = cerca(b);
  const tramo = (i: number, j: number) => { const o: P[] = []; for (let k = i; ; k = (k + 1) % n) { o.push(q[k]); if (k === j) return o; } }, lg = (t: P[]) => t.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0), 0), x = tramo(ia, ib), y = tramo(ib, ia), t = lg(x) <= lg(y) ? x : y;
  const A = q[ia], B = q[ib], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, recta = q.filter((p) => !t.slice(1, -1).includes(p));
  let mejor = 0;
  for (const p of t) { const d = ((B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0])) / l; if (Math.abs(d) > Math.abs(mejor)) { mejor = d; } }
  const p = t.find((v) => Math.abs(((B[0] - A[0]) * (v[1] - A[1]) - (B[1] - A[1]) * (v[0] - A[0])) / l - mejor) < 0.01);
  return Math.abs(mejor) < 0.5 || !p ? 0 : dentro(recta, p) ? Math.abs(mejor) : -Math.abs(mejor);
}
/** ¿Los dos lados son iguales? Compara cada punto con su reflejo. */
export function simetrica(e: Trazo, tol = 3): boolean {
  const c = caja({ ...e, m: 0 }), cx = (c[0] + c[2]) / 2;
  return puntos(e).every((p) => distancia({ ...e, m: 0 }, [2 * cx - p[0], p[1]]) <= tol);
}
/**
 * Dónde tocar un elemento (con k píxeles por milímetro) para que se elija y se agarre entero, con lo que haya en la mesa.
 * Sigue las reglas de la mesa: gana la línea que quede a menos de 18 píxeles; si no hay, la pieza más pequeña que tenga el punto adentro
 * (entre iguales, la más vieja). Las fotos van al fondo. Cerca de una punta, en vez de moverse, se estira. El número de una medida puesta también gana.
 * Si ok es falso, lo de encima la tapa del todo y no hay dónde tocarla.
 */
export function dondeTocar(e: Trazo, els: Trazo[], k: number): { p: P; ok: boolean } {
  const c = caja({ ...e, m: 0 }), centro: P = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2], pz = cerrado(e), foto = e.t === "foto", suelto = e.t === "nota" || e.t === "sello", q = suelto ? [] : puntos(e), lugar = els.findIndex((x) => x.id === e.id), area = pz ? areaDe(e) : 0;
  const rejilla: P[] = [], linea: P[] = [];
  if (pz || foto || suelto) for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const p: P = [c[0] + ((c[2] - c[0]) * i) / 14, c[1] + ((c[3] - c[1]) * j) / 14]; if (pz ? dentro(q, p) : !suelto || !distancia(e, p)) rejilla.push(p); }
  if (!foto && !suelto) for (let i = pz ? 0 : 1; i < q.length; i++) for (const t of [0.25, 0.5, 0.75]) { const a = q[(i || q.length) - 1], b = q[i]; linea.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  const otros = els.filter((x) => x.id !== e.id && x.t !== "foto"), asas = asasDe(e, 30 / k), radio = 18 / k, holgado = 40 / k;
  const tapan = els.filter((x, i) => x.id !== e.id && (cerrado(x) ? !x.fijo && (foto || (pz && (areaDe(x) < area || (areaDe(x) === area && i < lugar)))) : foto && x.t === "foto" && i > lugar)).map(puntos);
  const numeros = puestasDe(els).filter((x) => x.id !== e.id).map((x) => letrero(x.l, separado(x) / k)), aNumero = (p: P) => Math.min(Infinity, ...numeros.map((t) => { const r = (-t.giro * Math.PI) / 180, x = p[0] - t.x, y = p[1] - t.y; return Math.hypot(Math.max(0, Math.abs(x * Math.cos(r) - y * Math.sin(r)) - 32 / k), Math.max(0, Math.abs(x * Math.sin(r) + y * Math.cos(r)) - 17 / k)); }));
  const medio = foto || suelto ? centro : q.length > 2 ? q[Math.floor(q.length / 2)] : linea[1] ?? q[0];
  let mejor = pz ? centro : medio, max = -Infinity, ok = false;
  const prueba = (p: P, valor: number, sirve = true) => { if (Number(sirve) * 1e6 + valor > max) { max = Number(sirve) * 1e6 + valor; mejor = p; ok = sirve; } };
  for (const p of pz ? [...rejilla, ...linea] : [medio, ...rejilla, ...linea]) {
    const rival = Math.min(aNumero(p), ...otros.map((x) => distancia(x, p))), punta = Math.min(Infinity, ...asas.map((a) => Math.hypot(a.p[0] - p[0], a.p[1] - p[1])));
    if (pz) {
      const suyo = distancia({ ...e, m: 0 }, p), hondo = Math.min(suyo, rival);
      // Bien adentro, donde no llega ninguna línea; si no cabe, sobre su propio borde
      if (hondo > radio) { if (!tapan.some((t) => dentro(t, p))) prueba(p, 1000 + hondo); }
      else if (suyo < rival) prueba(p, Math.min(rival, holgado) - suyo + Math.min(0, punta - 24 / k));
    } else if (!tapan.some((t) => dentro(t, p))) prueba(p, Math.min(holgado, rival, punta) - Math.hypot(p[0] - medio[0], p[1] - medio[1]) * 0.001, rival > (foto ? radio : 0.01));
  }
  return { p: mejor, ok };
}
export const libre = (e: Trazo, els: Trazo[], k: number): P => dondeTocar(e, els, k).p;
