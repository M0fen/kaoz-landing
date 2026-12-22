// Plano de corte: separa las piezas de un molde, las acomoda en el ancho de la tela y mide cuánta tela se va.
// Trabaja sobre una imagen del molde, así sirve igual para moldes base, piezas dibujadas y trazos a lápiz. Solo corre en el navegador.
import type { Molde } from "./datos";

export const CELDA = 5; // mm
export type PiezaCorte = { id: number; lienzo: HTMLCanvasElement; ancho: number; alto: number; mini: string; area: number; wc: number; hc: number; colMin: Int16Array; colMax: Int16Array; filaMin: Int16Array; filaMax: Int16Array };
export type Opciones = { ancho: number; doblada: boolean; sep: number; direccion: boolean; girar: boolean };
export type Puesto = { pieza: number; u: number; v: number; giro: 0 | 90 | 180 | 270; w: number; h: number };
export type Plan = { puestos: Puesto[]; largo: number; util: number; fuera: number[]; area: number };

const lienzoDe = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

/** Encuentra las piezas sueltas del molde: cada contorno, con lo que tenga adentro, es una pieza. */
export async function detectar(m: Molde): Promise<PiezaCorte[]> {
  const e = Math.min(1, Math.sqrt(5e6 / (m.ancho * m.alto))), W = Math.round(m.ancho * e), H = Math.round(m.alto * e);
  const url = URL.createObjectURL(new Blob([m.svg], { type: "image/svg+xml" }));
  const img = await new Promise<HTMLImageElement>((bien, mal) => { const i = new Image(); i.onload = () => bien(i); i.onerror = mal; i.src = url; }).finally(() => setTimeout(() => URL.revokeObjectURL(url), 2000));
  const todo = lienzoDe(W, H), ctx = todo.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, W, H);
  const px = ctx.getImageData(0, 0, W, H).data, n = W * H;
  // Tinta engordada 2 px: junta las líneas de guiones y las letras, sin pegar piezas vecinas
  const tinta = new Uint8Array(n), tmp = new Uint8Array(n), gorda = new Uint8Array(n), R = 2;
  for (let i = 0; i < n; i++) tinta[i] = px[i * 4 + 3] > 24 ? 1 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let d = -R; d <= R && !v; d++) { const q = x + d; if (q >= 0 && q < W && tinta[y * W + q]) v = 1; } tmp[y * W + x] = v; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let d = -R; d <= R && !v; d++) { const q = y + d; if (q >= 0 && q < H && tmp[q * W + x]) v = 1; } gorda[y * W + x] = v; }
  // Manchas conectadas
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
  // Silueta de cada mancha grande, para saber qué cae adentro de qué
  const lado = (c: number[]) => Math.max(c[2] - c[0], c[3] - c[1]) / e, ids = cajas.map((_, i) => i).slice(1).sort((a, b) => (cajas[b][2] - cajas[b][0]) * (cajas[b][3] - cajas[b][1]) - (cajas[a][2] - cajas[a][0]) * (cajas[a][3] - cajas[a][1]));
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
  const raiz = new Int32Array(cajas.length), grandes: number[] = [];
  for (const id of ids) {
    const c = cajas[id], cx = Math.round((c[0] + c[2]) / 2), cy = Math.round((c[1] + c[3]) / 2);
    let dentro = 0;
    for (const g of grandes) {
      const q = cajas[g];
      if (cx < q[0] || cx > q[2] || cy < q[1] || cy > q[3]) continue;
      const p = perfilDe(g);
      if (p.cmin[cx - q[0]] <= cy && cy <= p.cmax[cx - q[0]] && p.fmin[cy - q[1]] <= cx && cx <= p.fmax[cy - q[1]]) { dentro = raiz[g]; break; }
    }
    raiz[id] = dentro || id;
    if (!dentro && lado(c) >= 20) grandes.push(id); else if (!dentro) raiz[id] = 0; // rayones sueltos de menos de 2 cm no son piezas
    else if (lado(c) >= 30) grandes.push(id);
  }
  const union = new Map<number, number[]>();
  for (let id = 1; id < cajas.length; id++) {
    const r = raiz[id], c = cajas[id];
    if (!r) continue;
    const u = union.get(r);
    if (!u) union.set(r, [...c]); else { u[0] = Math.min(u[0], c[0]); u[1] = Math.min(u[1], c[1]); u[2] = Math.max(u[2], c[2]); u[3] = Math.max(u[3], c[3]); }
  }
  const cp = CELDA * e, piezas: PiezaCorte[] = [];
  // De arriba abajo y de izquierda a derecha, como se leen en el molde
  for (const [r, c] of [...union.entries()].sort((a, b) => Math.round((a[1][1] - b[1][1]) / (80 * e)) || a[1][0] - b[1][0])) {
    const w = c[2] - c[0] + 1, h = c[3] - c[1] + 1, lz = lienzoDe(w, h), x2 = lz.getContext("2d")!, dato = x2.createImageData(w, h);
    const wc = Math.ceil(w / cp), hc = Math.ceil(h / cp), colMin = new Int16Array(wc).fill(32000), colMax = new Int16Array(wc).fill(-1), filaMin = new Int16Array(hc).fill(32000), filaMax = new Int16Array(hc).fill(-1);
    const pmin = new Int32Array(w).fill(1e9), pmax = new Int32Array(w).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (y + c[1]) * W + x + c[0];
      if (raiz[marca[k]] !== r) continue;
      const o = (y * w + x) * 4;
      dato.data[o] = px[k * 4]; dato.data[o + 1] = px[k * 4 + 1]; dato.data[o + 2] = px[k * 4 + 2]; dato.data[o + 3] = px[k * 4 + 3];
      const a = Math.min(wc - 1, Math.floor(x / cp)), b = Math.min(hc - 1, Math.floor(y / cp));
      if (b < colMin[a]) colMin[a] = b; if (b > colMax[a]) colMax[a] = b; if (a < filaMin[b]) filaMin[b] = a; if (a > filaMax[b]) filaMax[b] = a;
      if (y < pmin[x]) pmin[x] = y; if (y > pmax[x]) pmax[x] = y;
    }
    x2.putImageData(dato, 0, 0);
    let area = 0;
    for (let x = 0; x < w; x++) if (pmax[x] >= 0) area += pmax[x] - pmin[x] + 1;
    const k = Math.min(1, 120 / Math.max(w, h)), mn = lienzoDe(w * k, h * k), xm = mn.getContext("2d")!;
    xm.fillStyle = "#fff"; xm.fillRect(0, 0, mn.width, mn.height); xm.drawImage(lz, 0, 0, mn.width, mn.height);
    piezas.push({ id: piezas.length + 1, lienzo: lz, ancho: w / e, alto: h / e, mini: mn.toDataURL("image/png"), area: area / (e * e), wc, hc, colMin, colMax, filaMin, filaMax });
  }
  return piezas;
}

type Cara = { giro: Puesto["giro"]; w: number; h: number; bajo: Int16Array; alto: Int16Array };
/** La pieza vista en uno de sus cuatro giros: por cada columna, dónde empieza y dónde termina. */
function cara(p: PiezaCorte, giro: Puesto["giro"], g: number): Cara {
  const lado = giro === 0 || giro === 180, w = lado ? p.wc : p.hc, h = lado ? p.hc : p.wc, bajo = new Int16Array(w), alto = new Int16Array(w);
  for (let c = 0; c < w; c++) {
    if (giro === 0) { bajo[c] = p.colMin[c]; alto[c] = p.colMax[c]; }
    else if (giro === 180) { bajo[c] = p.hc - 1 - p.colMax[p.wc - 1 - c]; alto[c] = p.hc - 1 - p.colMin[p.wc - 1 - c]; }
    else if (giro === 90) { const r = p.hc - 1 - c; bajo[c] = p.filaMin[r]; alto[c] = p.filaMax[r]; }
    else { bajo[c] = p.wc - 1 - p.filaMax[c]; alto[c] = p.wc - 1 - p.filaMin[c]; }
  }
  // Con separación, la pieza crece g celdas por cada lado
  const W = w + 2 * g, B = new Int16Array(W).fill(32000), A = new Int16Array(W).fill(-1);
  for (let c = 0; c < W; c++) for (let d = -g; d <= g; d++) {
    const o = c - g + d;
    if (o < 0 || o >= w || alto[o] < 0 || alto[o] > 31000 || bajo[o] > 31000) continue;
    if (bajo[o] < B[c]) B[c] = bajo[o];
    if (alto[o] + 2 * g > A[c]) A[c] = alto[o] + 2 * g;
  }
  return { giro, w: W, h: h + 2 * g, bajo: B, alto: A };
}

/** Acomoda las piezas dejándolas caer a lo largo de la tela, encajando sus siluetas. Prueba varios órdenes y deja el más corto. */
export function acomodar(piezas: { p: PiezaCorte; n: number }[], o: Opciones): Plan {
  const util = o.doblada ? o.ancho / 2 : o.ancho, Wc = Math.floor(util / CELDA), g = Math.round(o.sep / CELDA / 2), giros: Puesto["giro"][] = [0, ...(o.direccion ? [] : [180 as const]), ...(o.girar ? (o.direccion ? [90 as const] : [90 as const, 270 as const]) : [])];
  const copias: { p: PiezaCorte; caras: Cara[] }[] = [], fuera: number[] = [];
  let area = 0;
  for (const { p, n } of piezas) {
    const veces = o.doblada ? Math.ceil(n / 2) : n, caras = giros.map((x) => cara(p, x, g)).filter((c) => c.w - 2 * g <= Wc);
    if (veces && !caras.length) { fuera.push(p.id); continue; }
    for (let i = 0; i < veces; i++) { copias.push({ p, caras }); area += p.area; }
  }
  const probar = (orden: typeof copias) => {
    const cielo = new Int32Array(Wc + 2 * g), puestos: Puesto[] = [];
    let largo = 0;
    for (const { p, caras } of orden) {
      let mx = -1, my = 1e9, mf = 1e9, mc = caras[0];
      for (const c of caras) for (let x = -g; x + c.w - g <= Wc; x++) {
        let y = 0;
        for (let k = 0; k < c.w; k++) { if (c.alto[k] < 0) continue; const d = cielo[x + k + g] - c.bajo[k]; if (d > y) y = d; }
        if (y + c.h < mf || (y + c.h === mf && y < my)) { mf = y + c.h; my = y; mx = x; mc = c; }
      }
      for (let k = 0; k < mc.w; k++) if (mc.alto[k] >= 0) cielo[mx + k + g] = my + mc.alto[k] + 1;
      const lado = mc.giro === 0 || mc.giro === 180, w = lado ? p.ancho : p.alto, h = lado ? p.alto : p.ancho, v = (my + g) * CELDA;
      puestos.push({ pieza: p.id, u: Math.max(0, (mx + g) * CELDA), v, giro: mc.giro, w, h });
      if (v + h > largo) largo = v + h;
    }
    return { puestos, largo };
  };
  const ordenes = [
    [...copias].sort((a, b) => b.p.area - a.p.area), [...copias].sort((a, b) => b.p.alto - a.p.alto), [...copias].sort((a, b) => b.p.ancho - a.p.ancho),
    [...copias].sort((a, b) => Math.max(b.p.ancho, b.p.alto) - Math.max(a.p.ancho, a.p.alto)),
  ];
  // Unos cuantos órdenes revueltos (siempre los mismos) por si alguno encaja mejor
  let s = 7;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 12 && copias.length > 2; i++) ordenes.push([...ordenes[0]].map((c, j) => ({ c, k: j + (azar() - 0.5) * 4 })).sort((a, b) => a.k - b.k).map((x) => x.c));
  let mejor = probar(ordenes[0]);
  for (const q of ordenes.slice(1)) { const r = probar(q); if (r.largo < mejor.largo) mejor = r; }
  return { ...mejor, util, fuera, area };
}

/** Dibuja el plano con la tela acostada: el largo corre hacia la derecha. */
export function pintar(c: HTMLCanvasElement, piezas: PiezaCorte[], plan: Plan, o: Opciones, k: number) {
  const L = Math.max(plan.largo, 200), pie = 34, W = plan.util;
  c.width = Math.round(L * k) + 2; c.height = Math.round(W * k) + pie;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#f4f1ea"; x.fillRect(1, 1, plan.largo * k, W * k);
  x.imageSmoothingQuality = "high";
  for (const p of plan.puestos) {
    const pz = piezas.find((q) => q.id === p.pieza)!;
    x.save();
    // (u, v) de la tela pasa a (v, ancho − u) en pantalla: es un giro, no un espejo
    x.translate(1, 1 + W * k); x.rotate(-Math.PI / 2); x.scale(k, k);
    x.translate(p.u + p.w / 2, p.v + p.h / 2); x.rotate((p.giro * Math.PI) / 180);
    x.drawImage(pz.lienzo, -pz.ancho / 2, -pz.alto / 2, pz.ancho, pz.alto);
    x.restore();
  }
  x.font = "600 13px Helvetica, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  for (const p of plan.puestos) {
    const cx = 1 + (p.v + p.h / 2) * k, cy = 1 + (W - p.u - p.w / 2) * k;
    x.fillStyle = "#ee1c25"; x.beginPath(); x.arc(cx, cy, 11, 0, 7); x.fill();
    x.fillStyle = "#fff"; x.fillText(String(p.pieza), cx, cy + 0.5);
  }
  x.strokeStyle = "#111"; x.lineWidth = 1.5; x.strokeRect(1, 1, plan.largo * k, W * k);
  if (o.doblada) { x.setLineDash([8, 5]); x.strokeStyle = "#ee1c25"; x.beginPath(); x.moveTo(1, 1); x.lineTo(1 + plan.largo * k, 1); x.stroke(); x.setLineDash([]); }
  // Regla del largo
  x.fillStyle = "#111"; x.strokeStyle = "#111"; x.lineWidth = 1; x.font = "12px Helvetica, Arial, sans-serif"; x.textBaseline = "top";
  const paso = L * k > 900 ? 100 : 500;
  for (let mm = 0; mm <= plan.largo; mm += 100) {
    const X = 1 + mm * k, largoT = mm % 500 === 0 ? 9 : 5;
    x.beginPath(); x.moveTo(X, W * k + 2); x.lineTo(X, W * k + 2 + largoT); x.stroke();
    if (mm % paso === 0 && mm) { x.textAlign = "center"; x.fillText(mm % 1000 === 0 ? `${mm / 1000} m` : `${mm / 10}`, X, W * k + 14); }
  }
}
