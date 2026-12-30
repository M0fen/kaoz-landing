// Cómo se reparte un molde en hojas y cuánto encoge la impresora. Todo en milímetros.
import type { Lado, PiezaMedida } from "./cotas";
import type { Molde } from "./datos";
import type { Puesta } from "./medir";
import type { P } from "./trazos";

/** w y h son la hoja; mx y my, lo que se deja libre a cada lado porque la impresora no llega. Con rollo, el largo sale del molde. */
export type Papel = { id: string; nombre: string; detalle: string; w: number; h: number; mx: number; my: number; rollo?: boolean };
export const PAPELES: Papel[] = [
  { id: "carta", nombre: "Carta", detalle: "21,6 × 27,9 cm", w: 215.9, h: 279.4, mx: 9.95, my: 12.7 },
  { id: "oficio", nombre: "Oficio", detalle: "21,6 × 33 cm", w: 215.9, h: 330.2, mx: 9.95, my: 13.1 },
  { id: "a4", nombre: "A4", detalle: "21 × 29,7 cm", w: 210, h: 297, mx: 10, my: 13.5 },
  { id: "tabloide", nombre: "Tabloide", detalle: "27,9 × 43,2 cm", w: 279.4, h: 431.8, mx: 11.7, my: 13.9 },
];
export const ROLLOS = [610, 900, 1000, 1500];
export const rollo = (ancho: number): Papel => ({ id: `rollo${ancho}`, nombre: `Rollo de ${ancho / 10} cm`, detalle: "", w: ancho, h: 0, mx: 15, my: 24, rollo: true });
export const papelDe = (id: string): Papel => PAPELES.find((p) => p.id === id) ?? (/^rollo\d+$/.test(id) ? rollo(Number(id.slice(5))) : PAPELES[0]);

/** Por cuánto se agranda el dibujo para que en el papel mida lo que debe: 1,04 si la impresora lo encoge al 96 %. */
export type Ajuste = { x: number; y: number; t?: number };
export const SIN_AJUSTE: Ajuste = { x: 1, y: 1 };
export const PRUEBA = { x: 150, y: 200 };

const LLAVE = "doble-eme:impresora";
/** Va en el dispositivo y por papel: cada aparato y cada tamaño de hoja encoge distinto. */
export function ajustesGuardados(): Record<string, Ajuste> {
  try {
    const g = JSON.parse(localStorage.getItem(LLAVE) ?? "{}") as Record<string, Ajuste>;
    return Object.fromEntries(Object.entries(g).filter(([, a]) => [a?.x, a?.y].every((v) => Number.isFinite(v) && v > 0.8 && v < 1.25)));
  } catch { return {}; }
}
export function guardarAjustes(a: Record<string, Ajuste>) { try { localStorage.setItem(LLAVE, JSON.stringify(a)); } catch {} }

export type Veredicto = { tipo: "bien" | "encoge" | "agranda" | "chueca"; ajuste: Ajuste; pct: number };
/** Lo que midieron las dos líneas de la prueba, contra lo que debían medir. previo es la corrección con la que se imprimió esa prueba. */
export function juzgar(mx: number, my: number, previo: Ajuste = SIN_AJUSTE): Veredicto | null {
  const sx = mx / PRUEBA.x, sy = my / PRUEBA.y;
  if (![sx, sy].every((s) => s > 0.82 && s < 1.2)) return null;
  const medio = (sx + sy) / 2, pareja = Math.abs(sx - sy) < 0.006;
  // Medio milímetro en 15 cm es lo que alcanza a ver el ojo en una regla: por debajo de eso no se corrige nada
  if (Math.abs(sx - 1) <= 0.0036 && Math.abs(sy - 1) <= 0.0036) return { tipo: "bien", ajuste: { x: previo.x, y: previo.y }, pct: 100 };
  const ajuste = pareja ? { x: previo.x / medio, y: previo.y / medio } : { x: previo.x / sx, y: previo.y / sy };
  return { tipo: pareja ? (medio < 1 ? "encoge" : "agranda") : "chueca", ajuste, pct: medio * 100 };
}

// ---------- Qué hojas hacen falta ----------
export type Hoja = { n: number; col: number; fila: number; /** El pedazo del dibujo que va en esta hoja. */ x: number; y: number; w: number; h: number };
export type Plan = { papel: Papel; ajuste: Ajuste; hojas: Hoja[]; cols: number; filas: number; /** El dibujo va acostado en la hoja. */ girado: boolean; tw: number; th: number; ox: number; oy: number };

/** Dónde hay tinta, sumada por filas y columnas: así se sabe de una si un recuadro está en blanco. */
export type Huella = { w: number; h: number; k: number; s: Uint32Array };
export async function huella(m: Molde): Promise<Huella> {
  const url = URL.createObjectURL(new Blob([m.svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    await new Promise((bien, mal) => { img.onload = bien; img.onerror = mal; img.src = url; });
    // A medio píxel por milímetro una línea fina todavía deja huella
    const k = Math.min(0.5, 2400 / Math.max(m.ancho, m.alto)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(m.ancho * k)); c.height = Math.max(1, Math.round(m.alto * k));
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height, s = new Uint32Array((w + 1) * (h + 1));
    for (let j = 0; j < h; j++) for (let i = 0, fila = 0; i < w; i++) { fila += d[(j * w + i) * 4 + 3] > 8 ? 1 : 0; s[(j + 1) * (w + 1) + i + 1] = s[j * (w + 1) + i + 1] + fila; }
    return { w, h, k, s };
  } finally { URL.revokeObjectURL(url); }
}
const tinta = (u: Huella, x: number, y: number, w: number, h: number) => {
  const a = Math.min(u.w, Math.max(0, Math.round(x * u.k))), b = Math.min(u.h, Math.max(0, Math.round(y * u.k))), c = Math.min(u.w, Math.max(0, Math.round((x + w) * u.k))), d = Math.min(u.h, Math.max(0, Math.round((y + h) * u.k))), W = u.w + 1;
  return u.s[d * W + c] - u.s[b * W + c] - u.s[d * W + a] + u.s[b * W + a];
};
/** La misma huella con el dibujo acostado: lo de arriba queda a la derecha. */
function acostar(u: Huella): Huella {
  const w = u.h, h = u.w, s = new Uint32Array((w + 1) * (h + 1)), hay = (i: number, j: number) => { const W = u.w + 1, a = j, b = u.h - 1 - i; return u.s[(b + 1) * W + a + 1] - u.s[b * W + a + 1] - u.s[(b + 1) * W + a] + u.s[b * W + a]; };
  for (let j = 0; j < h; j++) for (let i = 0, fila = 0; i < w; i++) { fila += hay(i, j) ? 1 : 0; s[(j + 1) * (w + 1) + i + 1] = s[j * (w + 1) + i + 1] + fila; }
  return { w, h, k: u.k, s };
}

/**
 * Reparte el dibujo en hojas. Prueba correrlo, y acostarlo si así ahorra hojas, y se queda con lo que gasta menos papel;
 * a igual papel, con lo que deja menos líneas partidas entre dos hojas: cada unión es un sitio donde se puede perder un milímetro.
 */
export function repartir(m: { ancho: number; alto: number }, u: Huella, papel: Papel, ajuste: Ajuste = SIN_AJUSTE): Plan {
  let mejor: { nota: number; plan: Plan } | null = null;
  for (const girado of [false, true]) {
    const W = girado ? m.alto : m.ancho, H = girado ? m.ancho : m.alto, v = girado ? acostar(u) : u;
    const tw = (papel.w - 2 * papel.mx) / ajuste.x, th = papel.rollo ? H + 0.01 : (papel.h - 2 * papel.my) / ajuste.y, paso = Math.max(4, tw / 24), pasoY = papel.rollo ? th : Math.max(4, th / 24);
    for (let ox = 0; ox > -tw + 0.5; ox -= paso) {
      const cols = Math.max(1, Math.ceil((W - ox) / tw - 0.004));
      if (ox < 0 && W <= tw) break;
      for (let oy = 0; oy > -th + 0.5; oy -= pasoY) {
        const filas = Math.max(1, Math.ceil((H - oy) / th - 0.004));
        if (oy < 0 && H <= th) break;
        const hojas: Hoja[] = [];
        for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
          const x = ox + c * tw, y = oy + f * th;
          if (tinta(v, x, y, tw, th) > 3) hojas.push({ n: hojas.length + 1, col: c, fila: f, x, y, w: tw, h: th });
        }
        let cruces = 0;
        for (let c = 1; c < cols; c++) cruces += tinta(v, ox + c * tw - 2, -9, 4, H + 18);
        for (let f = 1; f < filas; f++) cruces += tinta(v, -9, oy + f * th - 2, W + 18, 4);
        const nota = hojas.length * 1e5 + cruces + (papel.rollo ? H : 0) + (girado ? 9e4 : 0) + (ox || oy ? 1 : 0);
        if (!mejor || nota < mejor.nota) mejor = { nota, plan: { papel, ajuste, hojas, cols, filas, girado, tw, th, ox, oy } };
      }
    }
  }
  return mejor!.plan;
}

/** El molde y sus medidas como van en el papel. Si gasta menos hojas acostado, los dos dan un cuarto de vuelta y los números se siguen leyendo derechos. */
export function comoVa(m: Molde, piezas: PiezaMedida[], girado: boolean, puestas: Puesta[] = []): { molde: Molde; piezas: PiezaMedida[]; puestas: Puesta[]; origen: P } {
  const cab = m.svg.match(/<svg[^>]*>/)?.[0] ?? "", [ox, oy] = (cab.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0").split(/[\s,]+/).map(Number);
  if (!girado) return { molde: m, piezas, puestas, origen: [ox, oy] };
  const dentro = m.svg.slice(m.svg.indexOf(cab) + cab.length).replace(/<\/svg>\s*$/, ""), va = ([x, y]: P): P => [m.alto - (y - oy), x - ox], dir = ([x, y]: P): P => [-y, x], lado = (l: Lado): Lado => ({ ...l, p: l.p.map(va), c: va(l.c), u: dir(l.u), n: dir(l.n) });
  const raiz = cab.replace(/\swidth="[^"]*"/, ` width="${m.alto}"`).replace(/\sheight="[^"]*"/, ` height="${m.ancho}"`).replace(/viewBox="[^"]*"/, `viewBox="0 0 ${m.alto} ${m.ancho}"`);
  return {
    molde: { ...m, ancho: m.alto, alto: m.ancho, svg: `${raiz}<g transform="translate(${m.alto} 0) rotate(90) translate(${-ox} ${-oy})">${dentro}</g></svg>` },
    piezas: piezas.map((p) => ({ ...p, sitio: va(p.sitio), lados: p.lados.map(lado) })), puestas: puestas.map((p) => ({ ...p, l: lado(p.l) })), origen: [0, 0],
  };
}

/** Las letras con que casa cada par de hojas vecinas. Clave: «col,fila,1» hacia la derecha y «col,fila,0» hacia abajo. */
export function uniones(p: Plan): Map<string, string> {
  const hay = (c: number, f: number) => p.hojas.some((h) => h.col === c && h.fila === f), L = "ABCDEFGHJKLMNPQRSTUVWXYZ", out = new Map<string, string>();
  let i = 0;
  for (const h of p.hojas) for (const [dc, df] of [[1, 0], [0, 1]]) if (hay(h.col + dc, h.fila + df)) { out.set(`${h.col},${h.fila},${dc}`, L[i % 24] + (i >= 24 ? String(Math.floor(i / 24) + 1) : "")); i++; }
  return out;
}
