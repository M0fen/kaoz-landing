// Las medidas de cada pieza, lado por lado: se ven en la mesa, salen impresas y se comprueban con la regla. Todo en milímetros.
import type { Trazo } from "./datos";
import { areaDe, caja, cerrado, dentro, distancia, gruposDe, largo, puntos, quiebreEn, type P } from "./trazos";

/** Un lado va de esquina a esquina. c es su punto medio, u la dirección que lleva ahí, n hacia adentro de la pieza y hondo, cuánta pieza hay hacia ese lado. */
export type Lado = { p: P[]; l: number; c: P; u: P; n: P; hondo: number; cerrado?: boolean };
/** ancho y alto son de la línea por donde se cose; corte, los mismos con el margen puesto. sitio: dónde cabe su rótulo. */
export type PiezaMedida = { n: number; id: string; nombre: string; ancho: number; alto: number; corte: [number, number] | null; lados: Lado[]; sitio: P };

export const enCm = (mm: number) => (Math.round(mm) / 10).toFixed(1).replace(".", ",");

/** De c hacia n, a qué distancia vuelve a salir de la pieza. */
function hondo(q: P[], c: P, n: P): number {
  let min = Infinity;
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length], dx = b[0] - a[0], dy = b[1] - a[1], d = n[0] * dy - n[1] * dx;
    if (Math.abs(d) < 1e-9) continue;
    const t = ((a[0] - c[0]) * dy - (a[1] - c[1]) * dx) / d, s = ((a[0] - c[0]) * n[1] - (a[1] - c[1]) * n[0]) / d;
    if (t > 0.6 && s >= 0 && s <= 1 && t < min) min = t;
  }
  return min;
}

/** Los lados de una pieza cerrada, de esquina a esquina, como los separa «Casar». */
export function ladosDe(e: Trazo): Lado[] {
  if (e.t !== "pieza") return [];
  const q = puntos(e), n = q.length;
  if (n < 3) return [];
  const esquinas = q.map((_, i) => i).filter((i) => quiebreEn(q, i) > 28), out: Lado[] = [];
  const lado = (p: P[], vuelta = false) => {
    const pasos = p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1])), l = pasos.reduce((s, x) => s + x, 0);
    if (l < 0.5) return;
    let i = 0, van = 0;
    while (i < pasos.length - 1 && van + pasos[i] < l / 2) van += pasos[i++];
    const a = p[i], b = p[i + 1], d = pasos[i] || 1, t = (l / 2 - van) / d, u: P = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], c: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const adentro: P = dentro(q, [c[0] - u[1] * 0.8, c[1] + u[0] * 0.8]) ? [-u[1], u[0]] : [u[1], -u[0]];
    out.push({ p, l, c, u, n: adentro, hondo: hondo(q, c, adentro), ...(vuelta ? { cerrado: true } : {}) });
  };
  if (!esquinas.length) { lado([...q, q[0]], true); return out; }
  esquinas.forEach((i, j) => {
    const fin = esquinas[(j + 1) % esquinas.length], p: P[] = [q[i]];
    for (let k = i; k % n !== fin || p.length < 2; k++) { p.push(q[(k + 1) % n]); if (p.length > n + 1) break; }
    lado(p);
  });
  return out;
}

/** La línea por donde se cose. Los moldes base traen costura y corte como dos contornos: manda el de adentro. */
function costura(g: Trazo[]): Trazo {
  const a = caja({ ...g[0], m: 0 }), A = areaDe(g[0]);
  const dentroDe = g.slice(1).filter((e) => cerrado(e) && !e.g && areaDe(e) > A * 0.5).filter((e) => { const b = caja({ ...e, m: 0 }); return [b[0] - a[0], b[1] - a[1], a[2] - b[2], a[3] - b[3]].every((d) => d > -0.6 && d < 45); });
  return dentroDe.sort((x, y) => areaDe(y) - areaDe(x))[0] ?? g[0];
}

const RENGLON = /^Pieza: ?(\S.*)$/m;
/** Nombre que ella le puso en la etiqueta, o el rótulo que trae el molde base. */
function nombreDe(g: Trazo[]): string {
  const notas = g.filter((e) => e.t === "nota" && e.s).map((e) => e.s!), suyo = notas.map((s) => s.match(RENGLON)?.[1]).find(Boolean);
  if (suyo) return suyo.trim().slice(0, 28);
  return notas.map((s) => s.split("\n")[0].replace(/^\d+\.? /, "").trim()).find((s) => /^\p{Lu}[\p{L} ,]{2,27}$/u.test(s) && !/^(DOBLE EME|FreeSewing|Nota|Talla|Cortar|Hilo|Al doblez|Centro|Línea|Molde|Casar|El )/i.test(s)) ?? "";
}

/** Un sitio dentro de la pieza donde el rótulo no pise medidas, notas ni, si se puede, líneas; lo más al centro que se pueda. */
function campo(e: Trazo, g: Trazo[], lados: Lado[], w: number, h: number): P {
  const q = puntos(e), c = caja({ ...e, m: 0 }), mx = (c[0] + c[2]) / 2, my = (c[1] + c[3]) / 2, N = 22, sitios: { p: P; d: number }[] = [];
  const otros = g.filter((x) => x.id !== e.id && x.t !== "foto"), notas = otros.filter((x) => x.t === "nota").map(caja), lineas = otros.filter((x) => x.t !== "nota"), letras = lados.map((l) => letrero(l, 14));
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) { const p: P = [c[0] + ((c[2] - c[0]) * i) / N, c[1] + ((c[3] - c[1]) * j) / N]; sitios.push({ p, d: Math.hypot((p[0] - mx) / (c[2] - c[0] || 1), (p[1] - my) / (c[3] - c[1] || 1)) }); }
  sitios.sort((a, b) => a.d - b.d);
  const orilla = (p: P): P[] => [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [0, 0], [-0.5, 0], [0.5, 0]].map(([x, y]) => [p[0] + (x * w) / 2, p[1] + (y * h) / 2]);
  const cabe = ({ p }: { p: P }) => orilla(p).every((m) => dentro(q, m) && !notas.some((b) => m[0] > b[0] - 2 && m[0] < b[2] + 2 && m[1] > b[1] - 2 && m[1] < b[3] + 2)) && !letras.some((t) => Math.abs(t.x - p[0]) < w / 2 + 9 && Math.abs(t.y - p[1]) < h / 2 + 7);
  const van = sitios.filter(cabe), limpio = van.find(({ p }) => orilla(p).every((m) => !lineas.some((x) => distancia(x, m) < h * 0.3)));
  return (limpio ?? van[0] ?? sitios.find(({ p }) => dentro(q, p)))?.p ?? [mx, my];
}

/** Las piezas del dibujo con su número, su nombre y sus medidas. Buscarle sitio al rótulo cuesta: sin él alcanza para medir mientras se arrastra. */
export function medirPiezas(els: Trazo[], conSitio = true): PiezaMedida[] {
  return gruposDe(els).grupos.map((g, i) => {
    const e = costura(g), a = caja({ ...e, m: 0 }), nombre = nombreDe(g), lados = ladosDe(e);
    // El margen de un molde base cortado al doblez viene como línea abierta: también cuenta
    const b = [g[0], ...g.filter((x) => x.g && !cerrado(x) && x.t !== "nota" && x.t !== "foto" && largo(x) > largo(e) * 0.35)].map(caja).reduce((u, c) => [Math.min(u[0], c[0]), Math.min(u[1], c[1]), Math.max(u[2], c[2]), Math.max(u[3], c[3])]);
    const corte: [number, number] | null = b[2] - b[0] - (a[2] - a[0]) > 1 || b[3] - b[1] - (a[3] - a[1]) > 1 ? [b[2] - b[0], b[3] - b[1]] : null;
    return { n: i + 1, id: g[0].id, nombre, ancho: a[2] - a[0], alto: a[3] - a[1], corte, lados, sitio: conSitio ? campo(e, g, lados, Math.min(64, (a[2] - a[0]) * 0.7), Math.min(16, (a[3] - a[1]) * 0.5)) : [0, 0] };
  });
}

/** Los lados que vale la pena rotular: los que dejan leer el número, y si son muchos, los más largos. */
export function rotulables(p: PiezaMedida, minimo: number, cuantos = 14): Lado[] {
  const van = p.lados.filter((l) => l.l >= minimo);
  return van.length <= cuantos ? van : [...van].sort((a, b) => b.l - a.l).slice(0, cuantos);
}

/** Dónde y con qué giro va el número de un lado, separado de su línea. Siempre se lee de izquierda a derecha; si la pieza es tan angosta que chocaría con el de enfrente, va por fuera. */
export function letrero(l: Lado, separa: number): { x: number; y: number; giro: number } {
  if (l.hondo < separa * 3.7) separa = -separa;
  let giro = (Math.atan2(l.u[1], l.u[0]) * 180) / Math.PI;
  if (giro > 90.5) giro -= 180; else if (giro <= -89.5) giro += 180;
  return { x: l.c[0] + l.n[0] * separa, y: l.c[1] + l.n[1] * separa, giro };
}

/** Cuánto se separa de la línea el número en pantalla, en píxeles: en una curva van los puntos para agarrarla, y le hace falta más campo. */
export const separa = (l: Lado) => (l.p.length > 2 ? 21 : 12);
/** ¿Qué medida quedó bajo el dedo? Las mismas que dibuja Cotas sobre la pieza elegida, a k píxeles por milímetro. */
export function medidaBajo(lados: Lado[], m: P, k: number): number {
  const van = rotulables({ n: 0, id: "", nombre: "", ancho: 0, alto: 0, corte: null, lados, sitio: [0, 0] }, 50 / k);
  const cual = van.find((l) => { const t = letrero(l, separa(l) / k), r = (-t.giro * Math.PI) / 180, dx = m[0] - t.x, dy = m[1] - t.y, x = (dx * Math.cos(r) - dy * Math.sin(r)) * k, y = (dx * Math.sin(r) + dy * Math.cos(r)) * k; return Math.abs(x) < 30 && Math.abs(y) < 18; });
  return cual ? lados.indexOf(cual) : -1;
}

export type Crece = "dos" | "ini" | "fin";
const r1 = (n: number) => Math.round(n * 10) / 10;
/**
 * Un lado llevado a su medida exacta. Crece por las dos puntas o por una sola, conserva su curva, y los lados vecinos lo siguen
 * sin perder la suya. Si la pieza es un rectángulo, crece entera: el lado de enfrente también cambia.
 */
export function ladoAMedida(e: Trazo, i: number, largo: number, crece: Crece): Trazo {
  const L = ladosDe(e), n = L.length, l = L[i];
  if (!l || largo < 1) return e;
  if (l.cerrado) { const f = largo / l.l, c = caja({ ...e, m: 0 }), cx = (c[0] + c[2]) / 2, cy = (c[1] + c[3]) / 2; return { ...e, p: e.p.map((v, j) => r1(j % 2 ? cy + (v - cy) * f : cx + (v - cx) * f)) }; }
  const f = largo / l.l, A = l.p[0], B = l.p[l.p.length - 1], ancla: P = crece === "fin" ? A : crece === "ini" ? B : [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], va = (q: P): P => [ancla[0] + (q[0] - ancla[0]) * f, ancla[1] + (q[1] - ancla[1]) * f];
  const recta = (x: Lado) => x.p.length === 2, dir = (x: Lado): P => { const a = x.p[0], b = x.p[x.p.length - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const nuevos = L.map((x) => x.p);
  nuevos[i] = l.p.map(va);
  if (n === 4 && L.every(recta) && L.every((x, j) => { const a = dir(x), b = dir(L[(j + 1) % 4]); return Math.abs(a[0] * b[0] + a[1] * b[1]) < 0.01; })) {
    const [a, b] = nuevos[i], o = L[(i + 2) % 4], da: P = [a[0] - A[0], a[1] - A[1]], db: P = [b[0] - B[0], b[1] - B[1]], c: P = [o.p[0][0] + db[0], o.p[0][1] + db[1]], d: P = [o.p[1][0] + da[0], o.p[1][1] + da[1]];
    nuevos[(i + 1) % 4] = [b, c]; nuevos[(i + 2) % 4] = [c, d]; nuevos[(i + 3) % 4] = [d, a];
  } else {
    // El vecino gira y se estira desde su otra esquina, que no se mueve
    const sigue = (q: P[], fija: P, vieja: P, nueva: P): P[] => { const x = vieja[0] - fija[0], y = vieja[1] - fija[1], X = nueva[0] - fija[0], Y = nueva[1] - fija[1], d = x * x + y * y || 1, a = (X * x + Y * y) / d, b = (Y * x - X * y) / d; return q.map(([u, v]) => [fija[0] + a * (u - fija[0]) - b * (v - fija[1]), fija[1] + b * (u - fija[0]) + a * (v - fija[1])]); };
    const ant = (i - 1 + n) % n, sig = (i + 1) % n, A2 = nuevos[i][0], B2 = nuevos[i][nuevos[i].length - 1];
    if (n > 2) { nuevos[ant] = sigue(nuevos[ant], nuevos[ant][0], A, A2); nuevos[sig] = sigue(nuevos[sig], nuevos[sig][nuevos[sig].length - 1], B, B2); }
    else nuevos[ant] = sigue(nuevos[ant], A, B, B2).map((q, j, t) => (j === 0 ? B2 : j === t.length - 1 ? A2 : q));
  }
  return { ...e, p: nuevos.flatMap((q) => q.slice(0, -1)).flat().map(r1) };
}
/** Por dónde conviene que crezca: si solo una punta está a escuadra, esa es la del doblez o el centro, y se queda quieta. */
export function creceDe(e: Trazo, i: number): Crece {
  const q = puntos(e), L = ladosDe(e), l = L[i];
  if (!l || l.cerrado) return "dos";
  const falta = (p: P) => Math.abs(quiebreEn(q, q.findIndex((x) => x[0] === p[0] && x[1] === p[1])) - 90), a = falta(l.p[0]), b = falta(l.p[l.p.length - 1]);
  // Una cintura con curva llega al centro casi a escuadra, no exacta
  return Math.min(a, b) > 6 || Math.abs(a - b) < 2 ? "dos" : a < b ? "fin" : "ini";
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), f = (n: number) => n.toFixed(1);
/** Las medidas como SVG a escala, para el papel: cada lado con su número y cada pieza con su nombre y su tamaño. */
export function cotasSvg(piezas: PiezaMedida[]): string {
  // El estilo va en cada texto: los moldes base traen su propia hoja de estilos y se lo cambiarían
  const z = 3.6, texto = (x: number, y: number, s: string, t: number, giro = 0, fuerte = false) => `<text x="${f(x)}" y="${f(y)}" style="fill:#1456c4;stroke:none;font-family:Helvetica,Arial,sans-serif;font-size:${t}px;font-weight:${fuerte ? "bold" : "normal"};text-anchor:middle"${giro ? ` transform="rotate(${giro.toFixed(1)} ${f(x)} ${f(y)})"` : ""}>${esc(s)}</text>`;
  return `<g>${piezas.map((p) => {
    const lados = rotulables(p, 13).map((l) => { const t = letrero(l, 4.2), r = (t.giro * Math.PI) / 180; return texto(t.x - Math.sin(r) * z * 0.35, t.y + Math.cos(r) * z * 0.35, l.cerrado ? `Contorno ${enCm(l.l)} cm` : `${enCm(l.l)} cm`, z, t.giro); }).join("");
    // En una pieza muy pequeña el rótulo taparía el dibujo: basta el número
    const chica = Math.min(p.ancho, p.alto) < 34 || p.ancho < 60;
    return `${lados}${texto(p.sitio[0], p.sitio[1] - (chica ? -1.5 : 1.6), chica ? String(p.n) : `${p.n}. ${p.nombre || "Pieza"}`, chica ? 5 : 5.4, 0, true)}${chica ? "" : texto(p.sitio[0], p.sitio[1] + 4.4, `${enCm(p.ancho)} × ${enCm(p.alto)} cm`, 4.2)}`;
  }).join("")}</g>`;
}
