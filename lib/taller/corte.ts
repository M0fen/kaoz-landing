// Plano de corte: separa las piezas de un molde, las acomoda en el ancho de la tela y mide cuánta tela se va.
// Trabaja sobre una imagen del molde, así sirve igual para moldes base, piezas dibujadas y trazos a lápiz. Solo corre en el navegador.
import type { Molde } from "./datos";

export const CELDA = 5; // mm
export type Giro = 0 | 90 | 180 | 270;
/** sola: todo lo que trae el molde es una única pieza (una pieza cerrada dibujada en la mesa, con lo que tiene adentro). */
export type Fuente = { molde: Molde; sola: boolean };
export type PiezaCorte = {
  id: number; lienzo: HTMLCanvasElement; masc: HTMLCanvasElement; img: HTMLImageElement; fuente: Molde; ox: number; oy: number;
  ancho: number; alto: number; mini: string; area: number; wc: number; hc: number; lado: -1 | 1;
  colMin: Int16Array; colMax: Int16Array; filaMin: Int16Array; filaMax: Int16Array;
};
export type Opciones = { ancho: number; doblada: boolean; sep: number; direccion: boolean; girar: boolean };
export type Puesto = { pieza: number; u: number; v: number; giro: Giro; espejo: boolean; w: number; h: number };
export type Plan = { puestos: Puesto[]; largo: number; util: number; fuera: number[]; area: number };
/** acostada: el hilo de esa pieza viene atravesado en el molde, así que entra girada un cuarto de vuelta. */
export type Pedido = { p: PiezaCorte; n: number; doblez: boolean; acostada?: boolean };

const lienzoDe = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const imagen = (svg: string) => {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  return new Promise<HTMLImageElement>((bien, mal) => { const i = new Image(); i.onload = () => bien(i); i.onerror = mal; i.src = url; });
};

async function deUna(f: Fuente, piezas: PiezaCorte[]) {
  const m = f.molde, e = Math.min(1.25, Math.sqrt(5e6 / (m.ancho * m.alto))), W = Math.round(m.ancho * e), H = Math.round(m.alto * e), n = W * H;
  // Para separar las piezas se lee una copia sin guiones: así el margen de costura es un contorno entero y no hace falta engordar la tinta
  const liso = m.svg.replace(/stroke-dasharray\s*:\s*[^;}"']+/g, "stroke-dasharray:none").replace(/stroke-dasharray="[^"]*"/g, 'stroke-dasharray="none"');
  const [img, imgLisa] = await Promise.all([imagen(m.svg), imagen(liso)]);
  const leer = (i: HTMLImageElement) => { const x = lienzoDe(W, H).getContext("2d", { willReadFrequently: true })!; x.drawImage(i, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; };
  const px = leer(img), lisa = leer(imgLisa), tinta = new Uint8Array(n);
  for (let i = 0; i < n; i++) tinta[i] = lisa[i * 4 + 3] > 20 || px[i * 4 + 3] > 20 ? 1 : 0;
  // Un píxel de más alrededor: junta letras y deja un borde limpio; dos piezas solo se pegan si casi se tocan
  const gorda = new Uint8Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0;
    for (let dy = -1; dy <= 1 && !v; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && X < W && Y >= 0 && Y < H && tinta[Y * W + X]) { v = 1; break; } }
    gorda[y * W + x] = v;
  }
  const marca = new Int32Array(n), cajas: number[][] = [[0, 0, 0, 0]], pila = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (!gorda[i] || marca[i]) continue;
    const id = cajas.length, c = [W, H, 0, 0];
    let alto = 0;
    pila[alto++] = i; marca[i] = id;
    while (alto) {
      const j = pila[--alto], x = j % W, y = (j - x) / W;
      if (x < c[0]) c[0] = x; if (y < c[1]) c[1] = y; if (x > c[2]) c[2] = x; if (y > c[3]) c[3] = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy, k = Y * W + X;
        if (X >= 0 && X < W && Y >= 0 && Y < H && gorda[k] && !marca[k]) { marca[k] = id; pila[alto++] = k; }
      }
    }
    cajas.push(c);
  }
  const raiz = new Int32Array(cajas.length);
  if (f.sola) raiz.fill(1);
  else {
    // Silueta de cada mancha grande, para saber qué cae adentro de qué
    const lado = (c: number[]) => Math.max(c[2] - c[0], c[3] - c[1]) / e, sup = (c: number[]) => (c[2] - c[0]) * (c[3] - c[1]);
    const ids = cajas.map((_, i) => i).slice(1).sort((a, b) => sup(cajas[b]) - sup(cajas[a]));
    const perfil = new Map<number, { cmin: Int32Array; cmax: Int32Array; fmin: Int32Array; fmax: Int32Array }>();
    const perfilDe = (id: number) => {
      let p = perfil.get(id);
      if (p) return p;
      const c = cajas[id], w = c[2] - c[0] + 1, h = c[3] - c[1] + 1;
      p = { cmin: new Int32Array(w).fill(1e9), cmax: new Int32Array(w).fill(-1), fmin: new Int32Array(h).fill(1e9), fmax: new Int32Array(h).fill(-1) };
      for (let y = c[1]; y <= c[3]; y++) for (let x = c[0]; x <= c[2]; x++) if (marca[y * W + x] === id) {
        const a = x - c[0], b = y - c[1];
        if (y < p.cmin[a]) p.cmin[a] = y; if (y > p.cmax[a]) p.cmax[a] = y; if (x < p.fmin[b]) p.fmin[b] = x; if (x > p.fmax[b]) p.fmax[b] = x;
      }
      perfil.set(id, p);
      return p;
    };
    const grandes: number[] = [];
    for (const id of ids) {
      const c = cajas[id], cx = Math.round((c[0] + c[2]) / 2), cy = Math.round((c[1] + c[3]) / 2);
      let dentro = 0;
      for (const g of grandes) {
        const q = cajas[g];
        if (cx < q[0] || cx > q[2] || cy < q[1] || cy > q[3]) continue;
        const p = perfilDe(g);
        if (p.cmin[cx - q[0]] <= cy && cy <= p.cmax[cx - q[0]] && p.fmin[cy - q[1]] <= cx && cx <= p.fmax[cy - q[1]]) { dentro = raiz[g]; break; }
      }
      raiz[id] = dentro || (lado(c) >= 20 ? id : 0); // rayones sueltos de menos de 2 cm no son piezas
      if (raiz[id] && lado(c) >= 30) grandes.push(id);
    }
  }
  const union = new Map<number, number[]>();
  for (let id = 1; id < cajas.length; id++) {
    const r = raiz[id], c = cajas[id];
    if (!r) continue;
    const u = union.get(r);
    if (!u) union.set(r, [...c]); else { u[0] = Math.min(u[0], c[0]); u[1] = Math.min(u[1], c[1]); u[2] = Math.max(u[2], c[2]); u[3] = Math.max(u[3], c[3]); }
  }
  const cp = CELDA * e;
  // De arriba abajo y de izquierda a derecha, como se leen en el molde
  for (const [r, c] of [...union.entries()].sort((a, b) => Math.round((a[1][1] - b[1][1]) / (80 * e)) || a[1][0] - b[1][0])) {
    const w = c[2] - c[0] + 1, h = c[3] - c[1] + 1, lz = lienzoDe(w, h), x2 = lz.getContext("2d")!, dato = x2.createImageData(w, h), mc = lienzoDe(w, h), xm2 = mc.getContext("2d")!, dm = xm2.createImageData(w, h);
    const wc = Math.ceil(w / cp), hc = Math.ceil(h / cp), colMin = new Int16Array(wc).fill(32000), colMax = new Int16Array(wc).fill(-1), filaMin = new Int16Array(hc).fill(32000), filaMax = new Int16Array(hc).fill(-1);
    const pmin = new Int32Array(w).fill(1e9), pmax = new Int32Array(w).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (y + c[1]) * W + x + c[0];
      if (raiz[marca[k]] !== r) continue;
      const o = (y * w + x) * 4;
      dato.data[o] = px[k * 4]; dato.data[o + 1] = px[k * 4 + 1]; dato.data[o + 2] = px[k * 4 + 2]; dato.data[o + 3] = px[k * 4 + 3];
      dm.data[o + 3] = 255;
      const a = Math.min(wc - 1, Math.floor(x / cp)), b = Math.min(hc - 1, Math.floor(y / cp));
      if (b < colMin[a]) colMin[a] = b; if (b > colMax[a]) colMax[a] = b; if (a < filaMin[b]) filaMin[b] = a; if (a > filaMax[b]) filaMax[b] = a;
      if (y < pmin[x]) pmin[x] = y; if (y > pmax[x]) pmax[x] = y;
    }
    x2.putImageData(dato, 0, 0); xm2.putImageData(dm, 0, 0);
    let area = 0, izq = 0, der = 0;
    for (let x = 0; x < w; x++) if (pmax[x] >= 0) area += pmax[x] - pmin[x] + 1;
    for (let b = 0; b < hc; b++) { if (filaMin[b] === 0) izq++; if (filaMax[b] === wc - 1) der++; }
    const k = Math.min(1, 120 / Math.max(w, h)), mn = lienzoDe(w * k, h * k), xm = mn.getContext("2d")!;
    xm.fillStyle = "#fff"; xm.fillRect(0, 0, mn.width, mn.height); xm.drawImage(lz, 0, 0, mn.width, mn.height);
    piezas.push({ id: piezas.length + 1, lienzo: lz, masc: mc, img, fuente: m, ox: c[0] / e, oy: c[1] / e, ancho: w / e, alto: h / e, mini: mn.toDataURL("image/png"), area: area / (e * e), wc, hc, lado: der > izq ? 1 : -1, colMin, colMax, filaMin, filaMax });
  }
}

/** Encuentra las piezas: cada contorno, con lo que tenga adentro, es una pieza. */
export async function detectar(fuentes: Fuente[]): Promise<PiezaCorte[]> {
  const piezas: PiezaCorte[] = [];
  for (const f of fuentes) await deUna(f, piezas);
  return piezas;
}

type Cara = { giro: Giro; espejo: boolean; w: number; h: number; bajo: Int16Array; alto: Int16Array };
/** La pieza en uno de sus giros: por cada columna, dónde empieza y dónde termina. g celdas de aire por cada lado. */
function cara(p: PiezaCorte, giro: Giro, espejo: boolean, g: number): Cara {
  const lado = giro === 0 || giro === 180, w = lado ? p.wc : p.hc, h = lado ? p.hc : p.wc, bajo = new Int16Array(w), alto = new Int16Array(w);
  for (let c = 0; c < w; c++) {
    if (giro === 0) { bajo[c] = p.colMin[c]; alto[c] = p.colMax[c]; }
    else if (giro === 180) { bajo[c] = p.hc - 1 - p.colMax[p.wc - 1 - c]; alto[c] = p.hc - 1 - p.colMin[p.wc - 1 - c]; }
    else if (giro === 90) { const r = p.hc - 1 - c; bajo[c] = p.filaMin[r]; alto[c] = p.filaMax[r]; }
    else { bajo[c] = p.wc - 1 - p.filaMax[c]; alto[c] = p.wc - 1 - p.filaMin[c]; }
  }
  if (espejo) { bajo.reverse(); alto.reverse(); }
  const W = w + 2 * g, B = new Int16Array(W).fill(32000), A = new Int16Array(W).fill(-1);
  for (let c = 0; c < W; c++) for (let d = -g; d <= g; d++) {
    const o = c - g + d;
    if (o < 0 || o >= w || alto[o] < 0 || bajo[o] > 31000) continue;
    if (bajo[o] < B[c]) B[c] = bajo[o];
    if (alto[o] + 2 * g > A[c]) A[c] = alto[o] + 2 * g;
  }
  return { giro, espejo, w: W, h: h + 2 * g, bajo: B, alto: A };
}

/**
 * Acomoda las piezas en la tela: cada una busca el hueco más cercano al inicio donde quepa su silueta, también entre piezas ya puestas.
 * Prueba órdenes distintos durante el tiempo dado y deja el plano más corto.
 */
export function acomodar(pedido: Pedido[], o: Opciones, ms = 450): Plan {
  const util = o.doblada ? o.ancho / 2 : o.ancho, Wc = Math.floor(util / CELDA), g = Math.round(o.sep / CELDA / 2);
  const giros: Giro[] = [0, ...(o.direccion ? [] : [180 as const]), ...(o.girar ? (o.direccion ? [90 as const] : [90 as const, 270 as const]) : [])];
  type Copia = { p: PiezaCorte; caras: Cara[]; doblez: boolean };
  const copias: Copia[] = [], fuera: number[] = [];
  let area = 0;
  for (const { p, n, doblez, acostada } of pedido) {
    const alDoblez = doblez && o.doblada, veces = alDoblez || !o.doblada ? n : Math.ceil(n / 2);
    // Al doblez: el lado recto de la pieza va contra el doblez (el borde de arriba del plano); si hace falta se voltea, que al doblez da igual
    const caras = (alDoblez ? [cara(p, 0, p.lado === -1, g)] : giros.map((x) => cara(p, acostada ? (((x + 90) % 360) as Giro) : x, false, g))).filter((c) => c.w - 2 * g <= Wc);
    if (veces && !caras.length) { fuera.push(p.id); continue; }
    for (let i = 0; i < veces; i++) { copias.push({ p, caras, doblez: alDoblez }); area += p.area; }
  }
  const probar = (orden: Copia[], tope: number) => {
    const cols: number[][] = Array.from({ length: Wc + 2 * g }, () => []), puestos: Puesto[] = [];
    let largo = 0;
    for (const { p, caras, doblez } of orden) {
      let mx = 0, my = 1e9, mf = 1e9, mc = caras[0];
      for (const c of caras) {
        // El doblez queda en u = ancho útil: la pieza al doblez se pega a ese borde
        const x0 = doblez ? Wc - (c.w - g) : -g, x1 = doblez ? x0 : Wc - (c.w - g);
        for (let x = x0; x <= x1; x++) {
          let y = 0, movio = true;
          while (movio && y + c.h < mf) {
            movio = false;
            for (let k = 0; k < c.w; k++) {
              if (c.alto[k] < 0) continue;
              const col = cols[x + k + g];
              for (let i = 0; i < col.length; i += 2) if (col[i] <= y + c.alto[k] && col[i + 1] >= y + c.bajo[k]) { y = col[i + 1] + 1 - c.bajo[k]; movio = true; }
            }
          }
          if (y + c.h < mf || (y + c.h === mf && y < my)) { mf = y + c.h; my = y; mx = x; mc = c; }
        }
      }
      for (let k = 0; k < mc.w; k++) if (mc.alto[k] >= 0) cols[mx + k + g].push(my + mc.bajo[k], my + mc.alto[k]);
      const lado = mc.giro === 0 || mc.giro === 180, w = lado ? p.ancho : p.alto, h = lado ? p.alto : p.ancho, v = (my + g) * CELDA;
      puestos.push({ pieza: p.id, u: doblez ? util - w : Math.min(util - w, Math.max(0, (mx + g) * CELDA)), v, giro: mc.giro, espejo: mc.espejo, w, h });
      if (v + h > largo) largo = v + h;
      if (largo >= tope) return null;
    }
    return { puestos, largo };
  };
  // Las piezas al doblez van primero: tienen un solo borde donde caber
  const con = (f: (a: Copia, b: Copia) => number) => [...copias].sort((a, b) => Number(b.doblez) - Number(a.doblez) || f(a, b));
  const ordenes = [con((a, b) => b.p.area - a.p.area), con((a, b) => b.p.alto - a.p.alto), con((a, b) => b.p.ancho - a.p.ancho), con((a, b) => Math.max(b.p.ancho, b.p.alto) - Math.max(a.p.ancho, a.p.alto))];
  let s = 7;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, fin = performance.now() + ms;
  let mejor = probar(ordenes[0], Infinity)!;
  for (let i = 1; i < 60 && (i < 4 || performance.now() < fin) && copias.length > 1; i++) {
    const q = ordenes[i] ?? ordenes[i % 4].map((c, j) => ({ c, k: j + (azar() - 0.5) * (2 + (i % 5) * 2) - (c.doblez ? 1000 : 0) })).sort((a, b) => a.k - b.k).map((x) => x.c);
    const r = probar(q, mejor.largo);
    if (r) mejor = r;
  }
  return { ...mejor, util, fuera, area };
}

/** Piezas que se pisan entre sí o se salen de la tela, después de moverlas a mano. */
export function choques(puestos: Puesto[], piezas: PiezaCorte[], util: number): Set<number> {
  const malos = new Set<number>(), cs = puestos.map((q) => ({ c: cara(piezas.find((p) => p.id === q.pieza)!, q.giro, q.espejo, 0), x: Math.round(q.u / CELDA), y: Math.round(q.v / CELDA) }));
  puestos.forEach((q, i) => { if (q.u < -1 || q.u + q.w > util + 1 || q.v < -1) malos.add(i); });
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const a = cs[i], b = cs[j];
    if (a.x + a.c.w <= b.x || b.x + b.c.w <= a.x || a.y + a.c.h <= b.y || b.y + b.c.h <= a.y) continue;
    for (let x = Math.max(a.x, b.x); x < Math.min(a.x + a.c.w, b.x + b.c.w); x++) {
      const ka = x - a.x, kb = x - b.x;
      if (a.c.alto[ka] < 0 || b.c.alto[kb] < 0) continue;
      // Se dejan pasar roces de una celda: es el redondeo de los bordes
      if (a.y + a.c.bajo[ka] < b.y + b.c.alto[kb] && b.y + b.c.bajo[kb] < a.y + a.c.alto[ka]) { malos.add(i); malos.add(j); break; }
    }
  }
  return malos;
}

function poner(x: CanvasRenderingContext2D, p: Puesto, img: CanvasImageSource, ancho: number, alto: number) {
  x.translate(p.u + p.w / 2, p.v + p.h / 2);
  if (p.espejo) x.scale(-1, 1);
  x.rotate((p.giro * Math.PI) / 180);
  x.drawImage(img, -ancho / 2, -alto / 2, ancho, alto);
}

/** Dibuja el plano con la tela acostada: el largo corre hacia la derecha. */
export function pintar(c: HTMLCanvasElement, piezas: PiezaCorte[], plan: Plan, o: Opciones, k: number, elegida = -1, malos: Set<number> = new Set()) {
  const L = Math.max(plan.largo, 200), pie = 34, W = plan.util;
  c.width = Math.round(L * k) + 2; c.height = Math.round(W * k) + pie;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#f4f1ea"; x.fillRect(1, 1, plan.largo * k, W * k);
  x.imageSmoothingQuality = "high";
  // (u, v) de la tela pasa a (v, ancho − u) en pantalla: es un giro, no un espejo
  const aTela = () => { x.translate(1, 1 + W * k); x.rotate(-Math.PI / 2); x.scale(k, k); };
  plan.puestos.forEach((p, i) => {
    const pz = piezas.find((q) => q.id === p.pieza)!;
    if (i === elegida || malos.has(i)) { x.save(); aTela(); x.fillStyle = malos.has(i) ? "rgba(238,28,37,.16)" : "rgba(20,86,196,.12)"; x.fillRect(p.u, p.v, p.w, p.h); x.restore(); }
    x.save(); aTela(); poner(x, p, pz.lienzo, pz.ancho, pz.alto); x.restore();
  });
  x.font = "600 13px Helvetica, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  plan.puestos.forEach((p, i) => {
    const cx = 1 + (p.v + p.h / 2) * k, cy = 1 + (W - p.u - p.w / 2) * k;
    x.fillStyle = i === elegida ? "#1456c4" : "#ee1c25"; x.beginPath(); x.arc(cx, cy, 11, 0, 7); x.fill();
    x.fillStyle = "#fff"; x.fillText(String(p.pieza), cx, cy + 0.5);
  });
  x.strokeStyle = "#111"; x.lineWidth = 1.5; x.strokeRect(1, 1, plan.largo * k, W * k);
  if (o.doblada) {
    x.setLineDash([8, 5]); x.strokeStyle = "#ee1c25"; x.lineWidth = 2.5; x.beginPath(); x.moveTo(1, 1.5); x.lineTo(1 + plan.largo * k, 1.5); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#ee1c25"; x.textAlign = "left"; x.textBaseline = "top"; x.font = "600 12px Helvetica, Arial, sans-serif"; x.fillText("DOBLEZ", 8, 6);
  }
  x.fillStyle = "#111"; x.strokeStyle = "#111"; x.lineWidth = 1; x.font = "12px Helvetica, Arial, sans-serif"; x.textBaseline = "top";
  const paso = L * k > 900 ? 100 : 500;
  for (let mm = 0; mm <= plan.largo; mm += 100) {
    const X = 1 + mm * k, largoT = mm % 500 === 0 ? 9 : 5;
    x.beginPath(); x.moveTo(X, W * k + 2); x.lineTo(X, W * k + 2 + largoT); x.stroke();
    if (mm % paso === 0 && mm) { x.textAlign = "center"; x.fillText(mm % 1000 === 0 ? `${mm / 1000} m` : `${mm / 10}`, X, W * k + 14); }
  }
}

/** Qué pieza del plano está bajo un punto de la pantalla, y ese punto en milímetros de tela. */
export function enTela(plan: Plan, k: number, X: number, Y: number) {
  const v = (X - 1) / k, u = plan.util - (Y - 1) / k;
  let cual = -1;
  plan.puestos.forEach((p, i) => { if (u >= p.u && u <= p.u + p.w && v >= p.v && v <= p.v + p.h) cual = i; });
  return { u, v, cual };
}

/** El plano a tamaño real, para imprimir en plotter y cortar encima. Cada pieza se vuelve a dibujar fina desde el molde. */
export async function marcador(piezas: PiezaCorte[], plan: Plan, o: Opciones, nombre: string) {
  // Un PDF no pasa de unos 5 m por hoja: los planos largos salen en varias hojas seguidas
  const { jsPDF } = await import("jspdf"), S = 3, M = 10, W = plan.util, L = plan.largo, HOJA = 4800, hojas = Math.max(1, Math.ceil(L / HOJA));
  const formato = (i: number): [number, number] => [W + 2 * M, Math.min(HOJA, L - i * HOJA) + 2 * M + 8];
  const doc = new jsPDF({ unit: "mm", format: formato(0), orientation: formato(0)[0] > formato(0)[1] ? "l" : "p", compress: true });
  doc.viewerPreferences({ PrintScaling: "None" }, true);
  const finas = new Map<number, HTMLCanvasElement>();
  const fina = (p: PiezaCorte) => {
    let c = finas.get(p.id);
    if (c) return c;
    const s = Math.min(S, Math.sqrt(12e6 / (p.ancho * p.alto)));
    c = lienzoDe(p.ancho * s, p.alto * s);
    const x = c.getContext("2d")!;
    x.drawImage(p.img, -p.ox * s, -p.oy * s, p.fuente.ancho * s, p.fuente.alto * s);
    // Fuera lo que no es de esta pieza (vecinas que se asoman al recuadro)
    x.globalCompositeOperation = "destination-in"; x.drawImage(p.masc, 0, 0, c.width, c.height);
    finas.set(p.id, c);
    return c;
  };
  // Por franjas, para que quepa en la memoria de una tablet
  const franja = Math.max(200, Math.floor(9e6 / (W * S * S)));
  for (let h = 0; h < hojas; h++) {
    const desde = h * HOJA, largoH = Math.min(HOJA, L - desde);
    if (h) doc.addPage(formato(h), formato(h)[0] > formato(h)[1] ? "l" : "p");
    for (let v0 = desde; v0 < desde + largoH; v0 += franja) {
      const alto = Math.min(franja, desde + largoH - v0), c = lienzoDe(W * S, alto * S), x = c.getContext("2d")!;
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
      for (const p of plan.puestos) {
        if (p.v + p.h < v0 || p.v > v0 + alto) continue;
        const pz = piezas.find((q) => q.id === p.pieza)!;
        x.save(); x.scale(S, S); x.translate(0, -v0); poner(x, p, fina(pz), pz.ancho, pz.alto); x.restore();
      }
      doc.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", M, M + v0 - desde, W, alto, undefined, "FAST");
    }
    doc.setDrawColor(0).setLineWidth(0.3).rect(M, M, W, largoH);
    if (o.doblada) { doc.setDrawColor(238, 28, 37).setLineWidth(0.6).setLineDashPattern([4, 3], 0).line(M + W, M, M + W, M + largoH); doc.setLineDashPattern([], 0); doc.setTextColor(238, 28, 37).setFontSize(9).text("DOBLEZ", M + W - 1.5, M + 20, { angle: 90 }); }
    doc.setTextColor(0).setFont("helvetica", "normal").setFontSize(9).text(`Doble Eme · ${nombre} · plano de corte a tamaño real · tela de ${o.ancho / 10} cm${o.doblada ? " doblada" : ""} · ${(L / 1000).toFixed(2).replace(".", ",")} m de largo${hojas > 1 ? ` · hoja ${h + 1} de ${hojas}, van una tras otra` : ""} · imprimir al 100 %`, M, M + largoH + 6);
  }
  doc.save(`Plano de corte ${nombre} tamaño real.pdf`.replace(/[^\p{L}\p{N} ._,-]/gu, ""));
}
