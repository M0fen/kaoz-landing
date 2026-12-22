// Moldes planos de la pava: piezas con margen, acomodo en hojas carta y lista de trazos.
// La misma lista de trazos se pinta en pantalla (SVG) y en el PDF a tamaño real. Unidades: cm.
import type { P2, Pava } from "./motor";

export const HOJA = { ancho: 21.59, alto: 27.94, util: [19.6, 25.4] as P2 };
const [TW, TH] = HOJA.util;

export type Estilo = "corte" | "costura" | "recorte" | "pespunte" | "doblez" | "fina" | "gruesa" | "guia" | "relleno";
export type Trazo =
  | { k: "linea"; pts: P2[]; cerrar?: boolean; e: Estilo }
  | { k: "texto"; p: P2; t: string; tam: number; negrita?: boolean; ang?: number; color?: "rojo" | "gris"; fondo?: boolean };

type Pieza = { id: "plato" | "cuerpo" | "ala"; costura: P2[]; corte: P2[]; trazos: Trazo[] };

const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const mas = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const norma = (a: P2) => Math.hypot(a[0], a[1]);
const uni = (a: P2): P2 => { const l = norma(a) || 1; return [a[0] / l, a[1] / l]; };
const area = (p: P2[]) => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
const giro = (p: P2, ang: number): P2 => { const c = Math.cos(ang), s = Math.sin(ang); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const medio = (pts: P2[]): P2 => pts[Math.floor(pts.length / 2)];

function lazo(bordes: P2[][]): P2[] {
  const out: P2[] = [];
  for (const b of bordes) for (const p of b) if (!out.length || norma(sub(p, out[out.length - 1])) > 1e-5) out.push(p);
  if (out.length > 1 && norma(sub(out[0], out[out.length - 1])) < 1e-5) out.pop();
  return out;
}

/** Contorno paralelo hacia afuera, con esquinas a inglete (recortadas si son muy agudas). */
function margen(l: P2[], d: number, limite = 2.4): P2[] {
  const s = Math.sign(area(l)), n = l.length, out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const b = l[i], e1 = uni(sub(b, l[(i - 1 + n) % n])), e2 = uni(sub(l[(i + 1) % n], b));
    const n1: P2 = [e1[1] * s, -e1[0] * s], n2: P2 = [e2[1] * s, -e2[0] * s];
    const pp = e1[0] * e2[0] + e1[1] * e2[1], cruz = (e1[0] * e2[1] - e1[1] * e2[0]) * s;
    if (pp > 0.9999) { out.push(mas(b, n1, d)); continue; }
    const inglete = Math.sqrt(2 / Math.max(1e-6, 1 + pp));
    if (cruz > 0 && inglete > limite) {
      const t = d * 0.9;
      out.push(mas(mas(b, n1, d), e1, t), mas(mas(b, n2, d), e2, -t));
    } else out.push(mas(b, mas(n1, n2), d / (1 + pp)));
  }
  return out;
}

function haciaAfuera(l: P2[], p: P2): P2 {
  let k = 0, m = Infinity;
  l.forEach((q, i) => { const d = norma(sub(q, p)); if (d < m) { m = d; k = i; } });
  const n = l.length, t = uni(sub(l[(k + 1) % n], l[(k - 1 + n) % n])), s = Math.sign(area(l));
  return [t[1] * s, -t[0] * s];
}

const aro = (p: P2, r: number, e: Estilo): Trazo => ({ k: "linea", e, cerrar: true, pts: Array.from({ length: 48 }, (_, i) => mas(p, [Math.cos((i * Math.PI) / 24), Math.sin((i * Math.PI) / 24)], r)) });

function flecha(a: P2, b: P2): Trazo[] {
  const d = uni(sub(b, a)), n: P2 = [-d[1], d[0]];
  const punta = (p: P2, s: number): Trazo => ({ k: "linea", e: "relleno", cerrar: true, pts: [p, mas(mas(p, d, -0.34 * s), n, 0.12), mas(mas(p, d, -0.34 * s), n, -0.12)] });
  return [{ k: "linea", e: "fina", pts: [a, b] }, punta(b, 1), punta(a, -1)];
}

const piquetes = (l: P2[], ms: { l: string; p: P2 }[], sa: number): Trazo[] =>
  ms.flatMap(({ l: letra, p }): Trazo[] => {
    const d = haciaAfuera(l, p);
    return [
      { k: "linea", e: "gruesa", pts: [mas(p, d, sa * 0.45), mas(p, d, sa)] },
      { k: "linea", e: "fina", pts: [p, mas(p, d, sa * 0.45)] },
      { k: "texto", p: mas(mas(p, d, -0.62), [0, -0.13]), t: letra, tam: 11, negrita: true },
    ];
  });

function rotulo(c: P2, num: number, nombre: string, talla: string, lineas: [string, boolean][]): Trazo[] {
  return [
    { k: "texto", p: mas(c, [0, 0.9]), t: `${num}  ${nombre}`, tam: 20, negrita: true, fondo: true },
    { k: "texto", p: mas(c, [0, 0.25]), t: `${talla}. Margen de 1 cm incluido`, tam: 8, color: "gris", fondo: true },
    ...lineas.map(([t, rojo], i): Trazo => ({ k: "texto", p: mas(c, [0, -0.5 - 0.55 * i]), t, tam: 10, negrita: true, fondo: true, ...(rojo ? { color: "rojo" as const } : {}) })),
  ];
}

/** Las tres piezas, cada una en su propio sistema (hilo de la tela en vertical). */
export function piezas(H: Pava, nombre: string): Pieza[] {
  const { P, C, uc } = H, sa = P.costura, talla = `${nombre}, talla ${String(P.cabeza).replace(".", ",")}`;
  const enC = (gr: number, u0: number) => { let u = H.uDe(gr); while (u < u0 - 1e-6) u += C; while (u > u0 + C + 1e-6) u -= C; return u; };

  // Plato
  const pl = lazo(H.piezas.plato.borde), cp: P2 = [pl.reduce((s, q) => s + q[0], 0) / pl.length, pl.reduce((s, q) => s + q[1], 0) / pl.length];
  const plato: Pieza = {
    id: "plato", costura: pl, corte: margen(pl, sa),
    trazos: [
      ...piquetes(pl, H.piezas.plato.marcas, sa),
      ...rotulo(mas(cp, [0, 4.2]), 1, "Plato", talla, [["1 en dril negro y 1 en forro", false]]),
      ...flecha(mas(cp, [5.4, -2.6]), mas(cp, [5.4, 2.2])),
      { k: "texto", p: mas(cp, [5.15, -0.2]), t: "hilo", tam: 8, ang: 90 },
      { k: "linea", e: "gruesa", cerrar: true, pts: [mas(cp, [-2.5, -7]), mas(cp, [2.5, -7]), mas(cp, [2.5, -2]), mas(cp, [-2.5, -2])] },
      { k: "texto", p: mas(cp, [0, -4.3]), t: "5 cm", tam: 14, negrita: true },
      { k: "texto", p: mas(cp, [0, -4.9]), t: "medir antes de cortar", tam: 7.5 },
    ],
  };

  // Cuerpo: la cuerda de la base queda horizontal
  const [b0, cf, ca, ci] = H.piezas.cuerpo.borde, cuerda = sub(b0[b0.length - 1], b0[0]);
  const ac = Math.PI - Math.atan2(cuerda[1], cuerda[0]), R = (p: P2) => giro(p, ac);
  const cu = lazo([b0, cf, ca, ci]).map(R), mc: { l: string; p: P2 }[] = [];
  for (const [l, gr] of H.marcas) {
    const u = enC(gr, uc);
    mc.push({ l, p: R(H.copa2(u, 0)) });
    const ut = u > uc + C - P.sesgoCopa ? u - C : u;
    mc.push({ l, p: R(H.copa2(ut, H.alto(ut))) });
  }
  const cc = mas(R(medio(b0)), sub(R(medio(ca)), R(medio(b0))), 0.5);
  const alCorte = (g: P2[]): Trazo => {
    const a = R(g[0]), b = R(g[g.length - 1]), d = uni(sub(b, a)), m = mas(a, sub(b, a), 0.5);
    let ang = (Math.atan2(d[1], d[0]) * 180) / Math.PI;
    if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    const n = uni(sub(cc, m)), lado: P2 = Math.abs(n[0] * d[1] - n[1] * d[0]) > 0 ? [-d[1], d[0]] : n;
    const dentro = lado[0] * n[0] + lado[1] * n[1] > 0 ? lado : ([-lado[0], -lado[1]] as P2);
    return { k: "texto", p: mas(m, dentro, 0.45), t: "corte: se une con el otro extremo", tam: 8, ang, color: "rojo" };
  };
  const cuerpo: Pieza = {
    id: "cuerpo", costura: cu, corte: margen(cu, sa),
    trazos: [
      ...piquetes(cu, mc, sa),
      ...rotulo(mas(cc, [3, 0.3]), 2, "Cuerpo", talla, [["1 en dril negro y 1 en forro", false]]),
      ...flecha(mas(cc, [-8, -2.6]), mas(cc, [-8, 2.6])),
      { k: "texto", p: mas(cc, [-8.25, 0]), t: "hilo", tam: 8, ang: 90 },
      alCorte(cf), alCorte(ci),
    ],
  };

  // Ala: el filo queda vertical
  const [ai, af, ae, an] = H.piezas.ala.borde, df = sub(af[af.length - 1], af[0]);
  const aa = Math.PI / 2 - Math.atan2(df[1], df[0]), A = (p: P2) => giro(p, aa), a2 = (u: number, v: number) => A(H.ala2(u, v));
  const al = lazo([ai, af, ae, an]).map(A);
  const ma = [...H.marcas.map(([l, gr]) => ({ l, p: a2(enC(gr, uc), 0) })), { l: "X", p: a2(uc, 0) }];
  const punta = a2(H.finOut, H.wFin), vD = Math.min(3.8, H.wFin * 0.3), uB = H.fin - 6;
  const dz: [P2, P2] = [a2(H.filoU(vD), vD), a2(uB, H.ancho(uB))];
  const bis = uni(mas(uni(sub(a2(H.filoU(H.wFin - 1), H.wFin - 1), punta)), uni(sub(a2(H.finOut - 0.6, H.ancho(H.finOut - 0.6)), punta))));
  const broche = mas(punta, bis, 2.9), sello: P2 = [(dz[0][0] + dz[1][0] + punta[0]) / 3, (dz[0][1] + dz[1][1] + punta[1]) / 3];
  const dd = uni(sub(dz[1], dz[0]));
  let angD = (Math.atan2(dd[1], dd[0]) * 180) / Math.PI;
  if (angD > 90) angD -= 180; if (angD < -90) angD += 180;
  const uR = enC(180, uc), ca2 = a2(uR, H.ancho(uR) / 2), uH = H.fin - 13, ch = a2(uH, H.ancho(uH) / 2);
  const ala: Pieza = {
    id: "ala", costura: al, corte: margen(al, sa),
    trazos: [
      { k: "linea", e: "pespunte", pts: H.pesp.map(([u, v]) => a2(u, v)) },
      { k: "linea", e: "costura", pts: ai.map(A) },
      { k: "linea", e: "recorte", pts: [...af, ...ae.slice(1), ...an.slice(1)].map(A) },
      ...piquetes(al, ma, sa),
      { k: "linea", e: "doblez", pts: dz },
      { k: "texto", p: mas(mas(dz[0], sub(dz[1], dz[0]), 0.5), [dd[1], -dd[0]], 0.42), t: "doblez de la punta, sin planchar", tam: 8, ang: angD, fondo: true },
      aro(broche, 0.75, "fina"),
      { k: "linea", e: "fina", pts: [mas(broche, [-0.75, 0]), mas(broche, [0.75, 0])] },
      { k: "linea", e: "fina", pts: [mas(broche, [0, -0.75]), mas(broche, [0, 0.75])] },
      aro(sello, Math.min(1.9, H.wFin * 0.14), "doblez"),
      { k: "texto", p: mas(sello, [0, -0.1]), t: "sello", tam: 9, negrita: true, fondo: true },
      ...rotulo(ca2, 3, "Ala", talla, [["1 en dril negro, molde boca arriba", false], ["1 en lona roja, molde boca abajo", true]]),
      ...flecha(mas(ch, [0, -2.6]), mas(ch, [0, 2.6])),
      { k: "texto", p: mas(ch, [-0.25, 0]), t: "hilo", tam: 8, ang: 90, fondo: true },
    ],
  };
  // En plato y cuerpo la costura es todo el contorno
  for (const p of [plato, cuerpo]) p.trazos.unshift({ k: "linea", e: "costura", cerrar: true, pts: p.costura });
  for (const p of [plato, cuerpo, ala]) p.trazos.unshift({ k: "linea", e: "corte", cerrar: true, pts: p.corte });
  return [plato, cuerpo, ala];
}

/* ── Acomodo en hojas ─────────────────────────────────────────── */
export type Pliego = { ancho: number; alto: number; cols: number; filas: number; trazos: Trazo[]; contornos: P2[][]; hojas: { col: number; fila: number; n: number }[] };

const HOLGURA = 0.35;
const caja = (pts: P2[]) => pts.reduce((c, p) => [Math.min(c[0], p[0]), Math.min(c[1], p[1]), Math.max(c[2], p[0]), Math.max(c[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
function dentro(l: P2[], p: P2) {
  let d = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > p[1] !== l[j][1] > p[1] && p[0] < ((l[j][0] - l[i][0]) * (p[1] - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) d = !d;
  return d;
}
const ORDENES = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

/** Prueba órdenes y giros y se queda con el acomodo que gasta menos hojas. `libre` = una sola hoja de plotter. */
export function acomodar(ps: Pieza[], libre = false): Pliego {
  type Puesto = { i: number; g: number; x: number; y: number; w: number; h: number; llevar: (p: P2) => P2 };
  let mejor: { nota: number; cols: number; puestos: Puesto[]; alto: number; ancho: number } | null = null;
  for (const cols of libre ? [0] : [3, 4]) {
    const W = libre ? 91 : cols * TW;
    for (const orden of ORDENES) for (let giros = 0; giros < 8; giros++) {
      const puestos: Puesto[] = [];
      let vale = true;
      for (const i of orden) {
        const g = (giros >> i) & 1, r = (p: P2): P2 => (g ? [-p[1], p[0]] : p), c = caja(ps[i].corte.map(r));
        const w = c[2] - c[0] + 2 * HOLGURA, h = c[3] - c[1] + 2 * HOLGURA;
        let sitio: P2 | null = null;
        for (const y of [0, ...puestos.map((q) => q.y + q.h)].sort((a, b) => a - b)) {
          for (const x of [0, ...puestos.map((q) => q.x + q.w)].sort((a, b) => a - b)) {
            if (x + w > W + 1e-6) continue;
            if (puestos.every((q) => x + w <= q.x + 1e-6 || q.x + q.w <= x + 1e-6 || y + h <= q.y + 1e-6 || q.y + q.h <= y + 1e-6)) { sitio = [x, y]; break; }
          }
          if (sitio) break;
        }
        if (!sitio) { vale = false; break; }
        const [x, y] = sitio;
        puestos.push({ i, g, x, y, w, h, llevar: (p) => { const q = r(p); return [q[0] - c[0] + HOLGURA + x, q[1] - c[1] + HOLGURA + y]; } });
      }
      if (!vale) continue;
      const alto = Math.max(...puestos.map((q) => q.y + q.h)), ancho = Math.max(...puestos.map((q) => q.x + q.w));
      let nota = alto * ancho;
      if (!libre) {
        const usadas = new Set<string>();
        for (const q of puestos) {
          const l = ps[q.i].corte.map(q.llevar);
          for (const p of l) usadas.add(`${Math.floor(p[0] / TW)},${Math.floor(p[1] / TH)}`);
          for (let c = 0; c < cols; c++) for (let f = 0; f * TH < alto; f++) if (dentro(l, [(c + 0.5) * TW, (f + 0.5) * TH])) usadas.add(`${c},${f}`);
        }
        nota = usadas.size * 1000 + alto;
      }
      if (!mejor || nota < mejor.nota) mejor = { nota, cols, puestos, alto, ancho };
    }
  }
  if (!mejor) throw new Error("Las piezas no caben en el pliego.");
  const { puestos } = mejor, cols = libre ? 1 : mejor.cols, filas = libre ? 1 : Math.ceil(mejor.alto / TH - 1e-6);
  const ancho = libre ? mejor.ancho + 1 : cols * TW, alto = libre ? mejor.alto + 1 : filas * TH;
  const trazos: Trazo[] = [], contornos: P2[][] = [];
  for (const q of puestos) {
    contornos.push(ps[q.i].corte.map(q.llevar));
    for (const t of ps[q.i].trazos) {
      if (t.k === "linea") trazos.push({ ...t, pts: t.pts.map(q.llevar) });
      else trazos.push({ ...t, p: q.llevar(t.p), ang: (t.ang ?? 0) + (q.g ? 90 : 0) });
    }
  }
  const hojas: Pliego["hojas"] = [];
  if (!libre) {
    for (let f = filas - 1; f >= 0; f--) for (let c = 0; c < cols; c++) {
      const usa = contornos.some((l) => l.some((p) => Math.floor(p[0] / TW) === c && Math.floor(p[1] / TH) === f) || dentro(l, [(c + 0.5) * TW, (f + 0.5) * TH]));
      if (usa) hojas.push({ col: c, fila: f, n: hojas.length + 1 });
    }
    // Letras para casar cada hoja con su vecina
    const hay = (c: number, f: number) => hojas.some((h) => h.col === c && h.fila === f);
    let k = 0;
    for (const h of hojas) for (const [dc, df] of [[1, 0], [0, -1]]) {
      if (!hay(h.col + dc, h.fila + df)) continue;
      const letra = "ABCDEFGHJKLMNPQRSTUVWYZ"[k++ % 23], m: P2 = dc ? [(h.col + 1) * TW, (h.fila + 0.5) * TH] : [(h.col + 0.5) * TW, h.fila * TH];
      for (const s of [-1, 1]) trazos.push({ k: "texto", p: dc ? [m[0] + s * 0.45, m[1] - 0.12] : [m[0], m[1] + s * 0.45 - 0.12], t: letra, tam: 9, negrita: true, color: "gris", fondo: true });
    }
  }
  return { ancho, alto, cols, filas, trazos, contornos, hojas };
}

/* ── La pava como un molde SVG en milímetros, para la mesa de dibujo ── */
const TINTA: Record<Estilo, string> = {
  corte: 'stroke="#111" stroke-width=".5"', costura: 'stroke="#111" stroke-width=".25" stroke-dasharray="2.5 1.5"', recorte: 'stroke="#c4161c" stroke-width=".35" stroke-dasharray="3 1.5"', pespunte: 'stroke="#aaa" stroke-width=".15"',
  doblez: 'stroke="#111" stroke-width=".3" stroke-dasharray=".8 1.4"', fina: 'stroke="#111" stroke-width=".25"', gruesa: 'stroke="#111" stroke-width=".45"', guia: 'stroke="#888" stroke-width=".15"', relleno: 'fill="#111" stroke="none"',
};
export function comoSvg(H: Pava, nombre: string) {
  const pl = acomodar(piezas(H, nombre), true), k = 10, f = (p: P2) => `${(p[0] * k).toFixed(1)} ${((pl.alto - p[1]) * k).toFixed(1)}`;
  const cuerpo = pl.trazos.map((t) => {
    if (t.k === "linea") return `<path d="M${t.pts.map(f).join("L")}${t.cerrar ? "Z" : ""}" ${t.e === "relleno" ? "" : 'fill="none" '}${TINTA[t.e]}/>`;
    const x = t.p[0] * k, y = (pl.alto - t.p[1]) * k;
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${t.ang ? `transform="rotate(${-t.ang} ${x.toFixed(1)} ${y.toFixed(1)})" ` : ""}text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${(t.tam * 0.353).toFixed(2)}" ${t.negrita ? 'font-weight="bold" ' : ""}fill="${t.color === "rojo" ? "#c4161c" : t.color === "gris" ? "#5f5f64" : "#111"}">${t.t.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;
  });
  const ancho = pl.ancho * k, alto = pl.alto * k;
  return { nombre: `Pava ${nombre}`, ancho, alto, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho.toFixed(1)}" height="${alto.toFixed(1)}" viewBox="0 0 ${ancho.toFixed(1)} ${alto.toFixed(1)}">${cuerpo.join("")}</svg>` };
}
