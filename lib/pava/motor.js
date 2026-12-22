// Motor de la pava: una sola geometría para el 3D y para los moldes. Unidades: cm.
// u = longitud de arco sobre la línea de la cabeza, en sentido horario visto desde arriba:
// frente (0) → derecha (C/4) → atrás (C/2) → izquierda (3C/4). X = derecha, Y = frente, Z = arriba.

export const BASE = {
  cabeza: 58,        // contorno de cabeza
  holgura: 1.5,      // lo que se comen el tafilete y las costuras
  ovalo: 0.83,       // ancho / largo de la cabeza
  copaMin: 8.8,      // alto de copa en el lado corto
  copaMax: 10.8,     // alto de copa en el lado largo
  copaDir: 215,      // hacia dónde sube la copa (grados desde el frente, horario)
  conicidad: 8,      // cuánto se cierra la copa hacia arriba (grados)
  alaMin: 5.5,       // ancho del ala donde nace
  alaMax: 13,        // ancho del ala en el filo
  curva: 1.6,        // qué tan tarde crece el ala
  caida: 32,         // inclinación del ala bajo la horizontal (grados)
  corte: 312,        // posición del corte (312 = sien izquierda)
  traslape: 4.5,     // cuánto se monta el ala sobre sí misma en la costura
  avance: 4.5,       // cuánto se adelanta la punta del filo
  sesgoCopa: 4.5,    // cuánto se va hacia atrás el corte al subir por la copa
  paso: 0.7,         // separación entre pespuntes
  borde: 0.5,        // distancia del pespunte de borde al filo
  costura: 1.0,      // margen de costura
};

const rad = g => g * Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0));
export const largo = pts => pts.reduce((s, p, i) => i ? s + dist(p, pts[i - 1]) : 0, 0);

export function construir(opciones = {}) {
  const P = { ...BASE, ...opciones };
  const C = P.cabeza + P.holgura;

  // --- Línea de la cabeza: elipse con perímetro C, tabulada por longitud de arco ---
  const M = 7200;
  const perim = a => { let s = 0, b = a * P.ovalo, px = 0, py = a;
    for (let i = 1; i <= M; i++) { const f = 2 * Math.PI * i / M, x = b * Math.sin(f), y = a * Math.cos(f); s += Math.hypot(x - px, y - py); px = x; py = y; } return s; };
  const a = C / perim(1), b = a * P.ovalo;
  const tab = new Float64Array(M + 1);
  { let px = 0, py = a; for (let i = 1; i <= M; i++) { const f = 2 * Math.PI * i / M, x = b * Math.sin(f), y = a * Math.cos(f); tab[i] = tab[i - 1] + Math.hypot(x - px, y - py); px = x; py = y; } }
  const fiDe = u => { const v = u / C, k = Math.floor(v), s = (v - k) * tab[M]; let lo = 0, hi = M;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tab[m] <= s) lo = m; else hi = m; }
    return 2 * Math.PI * (k + (lo + (s - tab[lo]) / (tab[hi] - tab[lo])) / M); };
  const uDe = grados => { const v = grados / 360, k = Math.floor(v), x = (v - k) * M, i = Math.min(M - 1, Math.floor(x)); return k * C + lerp(tab[i], tab[i + 1], x - i); };
  const linea = u => { const f = fiDe(u), S = Math.sin(f), K = Math.cos(f), g = Math.hypot(a * S, b * K);
    return { c: [b * S, a * K], n: [a * S / g, b * K / g], k: a * b / (g * g * g) }; };

  // --- Desarrollo exacto: la línea de la cabeza, extendida en plano ---
  // Una superficie de pendiente constante se desenrolla sin estirarse; su borde gira k·cos(pendiente).
  const desarrollo = (u0, u1, giro, psi0) => {
    const n = Math.ceil((u1 - u0) / 0.05), h = (u1 - u0) / n, X = [[0, 0]], A = [psi0];
    for (let i = 0; i < n; i++) {
      const u = u0 + i * h, k = (linea(u).k + 4 * linea(u + h / 2).k + linea(u + h).k) / 6 * giro * h;
      const km = (linea(u).k + linea(u + h / 2).k) / 4 * giro * h, p = A[i], pm = p - km, pf = p - k;
      X.push([X[i][0] + h * (Math.cos(p) + 4 * Math.cos(pm) + Math.cos(pf)) / 6, X[i][1] + h * (Math.sin(p) + 4 * Math.sin(pm) + Math.sin(pf)) / 6]);
      A.push(pf);
    }
    return u => { const t = Math.min(n - 1e-9, Math.max(0, (u - u0) / h)), i = Math.floor(t), f = t - i;
      return { x: [lerp(X[i][0], X[i + 1][0], f), lerp(X[i][1], X[i + 1][1], f)], psi: lerp(A[i], A[i + 1], f) }; };
  };

  // --- Ala ---
  const al = rad(P.caida), ca = Math.cos(al), sa = Math.sin(al);
  const uc = uDe(P.corte), ini = uc - P.traslape, fin = uc + C, finOut = fin + P.avance;
  const ancho = u => P.alaMin + (P.alaMax - P.alaMin) * Math.pow(Math.min(1, Math.max(0, (u - ini) / (finOut - ini))), P.curva);
  const wFin = P.alaMax;
  const filoU = v => fin + P.avance * v / wFin;                 // el filo: de la costura a la punta
  const ala3 = (u, v, sube = 0) => { const L = linea(u); return [L.c[0] + v * ca * L.n[0] + sube * sa * L.n[0], L.c[1] + v * ca * L.n[1] + sube * sa * L.n[1], -v * sa + sube * ca]; };
  const dA = desarrollo(ini, finOut + 0.5, ca, Math.PI / 2);
  const ala2 = (u, v) => { const q = dA(u); return [q.x[0] - v * Math.sin(q.psi), q.x[1] + v * Math.cos(q.psi)]; };

  // --- Copa: cuerpo + plato (cortado por un plano inclinado) ---
  const ta = rad(P.conicidad), st = Math.sin(ta), ct = Math.cos(ta);
  const dir = rad(P.copaDir), radio = (a + b) / 2;
  const g = (P.copaMax - P.copaMin) * ct / (2 * radio), gx = g * Math.sin(dir), gy = g * Math.cos(dir);
  const h0 = (P.copaMin + P.copaMax) / 2 * ct;
  const alto = u => { const L = linea(u); return (h0 + gx * L.c[0] + gy * L.c[1]) / (ct + st * (gx * L.n[0] + gy * L.n[1])); };
  const copa3 = (u, v) => { const L = linea(u); return [L.c[0] - v * st * L.n[0], L.c[1] - v * st * L.n[1], v * ct]; };
  const dC = desarrollo(uc - P.sesgoCopa - 0.5, uc + C + 0.5, st, Math.PI);
  const copa2 = (u, v) => { const q = dC(u); return [q.x[0] + v * Math.sin(q.psi), q.x[1] - v * Math.cos(q.psi)]; };
  const nl = Math.hypot(gx, gy, 1), N = [-gx / nl, -gy / nl, 1 / nl], e1l = Math.hypot(1, gx), E1 = [1 / e1l, 0, gx / e1l];
  const E2 = [N[1] * E1[2] - N[2] * E1[1], N[2] * E1[0] - N[0] * E1[2], N[0] * E1[1] - N[1] * E1[0]];
  const plato2 = p => { const q = [p[0], p[1], p[2] - h0]; return [q[0] * E1[0] + q[1] * E1[1] + q[2] * E1[2], q[0] * E2[0] + q[1] * E2[1] + q[2] * E2[2]]; };
  const plato3 = (u, r) => { const p = copa3(u, alto(u)), o = [0, 0, h0]; return [lerp(o[0], p[0], r), lerp(o[1], p[1], r), lerp(o[2], p[2], r)]; };

  // --- Muestreo de bordes ---
  const serie = (u0, u1, paso = 0.1) => { const n = Math.max(1, Math.ceil(Math.abs(u1 - u0) / paso)); return Array.from({ length: n + 1 }, (_, i) => lerp(u0, u1, i / n)); };
  const marcas = [['F', 0], ['D', 90], ['A', 180], ['I', 270]];
  const enRango = (gr, lo, hi) => { const r = []; for (let k = -1; k <= 2; k++) { const u = uDe(gr + 360 * k); if (u >= lo - 1e-6 && u <= hi + 1e-6) r.push(u); } return r; };

  // ALA: contorno sin márgenes, en orden: costura interna → filo → borde externo (de vuelta) → nacimiento
  const alaInt = serie(ini, fin).map(u => ala2(u, 0));
  const alaFilo = serie(0, wFin).map(v => ala2(filoU(v), v));
  const alaExt = serie(finOut, ini).map(u => ala2(u, ancho(u)));
  const alaNace = serie(P.alaMin, 0).map(v => ala2(ini, v));

  // CUERPO: base → corte derecho → borde de arriba (de vuelta) → corte izquierdo
  // El corte de la copa es recto en el molde (geodésica): costura recta contra costura recta.
  const kA = copa2(uc, 0), kB = copa2(uc - P.sesgoCopa, alto(uc - P.sesgoCopa));
  const corteCopa = (vuelta, q) => {
    if (q <= 0) return [uc + vuelta * C, 0]; if (q >= 1) return [uc - P.sesgoCopa + vuelta * C, alto(uc - P.sesgoCopa)];
    const X = [lerp(kA[0], kB[0], q), lerp(kA[1], kB[1], q)];
    const f = u => { const b = copa2(u, 0), d = copa2(u, 1), w = [d[0] - b[0], d[1] - b[1]]; return [(X[0] - b[0]) * w[1] - (X[1] - b[1]) * w[0], (X[0] - b[0]) * w[0] + (X[1] - b[1]) * w[1]]; };
    let lo = uc - P.sesgoCopa - 0.4, hi = uc + 0.4, s = Math.sign(f(lo)[0]);
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)[0]) === s) lo = m; else hi = m; }
    const u = (lo + hi) / 2; return [u + vuelta * C, f(u)[1]];
  };
  const cBase = serie(uc, uc + C).map(u => copa2(u, 0));
  const cFin = serie(0, 1, 0.01).map(q => copa2(...corteCopa(1, q)));
  const cArriba = serie(uc + C - P.sesgoCopa, uc - P.sesgoCopa).map(u => copa2(u, alto(u)));
  const cIni = serie(1, 0, 0.01).map(q => copa2(...corteCopa(0, q)));

  // PLATO
  const pBorde = serie(0, C).map(u => plato2(copa3(u, alto(u))));

  // --- Pespunte del ala: un solo hilo, ida y vuelta, sin cortar ---
  const pesp = []; {
    const b0 = P.borde, uIni = ini + b0, tope = v => filoU(v) - b0;
    const wB = u => ancho(u) - b0;
    const uBorde = v => { let lo = ini, hi = finOut; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (wB(m) < v) lo = m; else hi = m; } return hi; };
    const filas = Math.floor((P.alaMax - b0 - 0.25) / P.paso);
    // Va y vuelve paralelo a la costura; al llegar al borde camina por él hasta la fila siguiente.
    let alFilo = true, k = 1;
    const desdeDe = v => v <= P.alaMin - b0 ? uIni : Math.max(uIni, uBorde(v));
    for (; k <= filas; k++) {
      const v = k * P.paso, desde = desdeDe(v), hasta = tope(v);
      if (hasta - desde < 1) break;
      const fila = serie(desde, hasta, 0.2).map(u => [u, v]);
      if (k > 1) {
        const v0 = v - P.paso;
        if (alFilo) for (const u of serie(desdeDe(v0), desde, 0.2)) pesp.push([u, v0 <= P.alaMin - b0 && u <= uIni + 1e-9 ? lerp(v0, v, 1) : Math.min(v, wB(u))]);
        else for (const w of serie(v0, v, 0.1)) pesp.push([tope(w), w]);
      }
      if (!alFilo) fila.reverse();
      pesp.push(...fila); alFilo = !alFilo;
    }
    // cierra con la vuelta completa del borde: el hilo sale por el filo y termina debajo del traslape
    const vK = (k - 1) * P.paso, wP = P.alaMax - b0;
    const uPunta = tope(wP);
    if (!alFilo) { for (const v of serie(vK, wP, 0.1)) pesp.push([tope(v), v]); for (const u of serie(uPunta, uIni, 0.2)) pesp.push([u, Math.min(wB(u), wP)]); }
    else { for (const u of serie(desdeDe(vK), uPunta, 0.2)) pesp.push([u, Math.min(wB(u), wP)]); }
  }

  const piezas = {
    plato: { nombre: 'Plato', borde: [pBorde.slice(0, -1)], marcas: marcas.map(([l, gr]) => ({ l, p: plato2(copa3(uDe(gr), alto(uDe(gr)))) })).concat([{ l: 'X', p: plato2(copa3(uc - P.sesgoCopa, alto(uc - P.sesgoCopa))) }]) },
    cuerpo: { nombre: 'Cuerpo', borde: [cBase, cFin, cArriba, cIni] },
    ala: { nombre: 'Ala', borde: [alaInt, alaFilo, alaExt, alaNace] },
  };
  return { P, C, a, b, uc, ini, fin, finOut, uDe, linea, ancho, alto, filoU, ala2, ala3, copa2, copa3, plato2, plato3, corteCopa, marcas, enRango, pesp, piezas, wFin,
    medidas: { cabeza: P.cabeza, contorno: C, alaInterna: largo(alaInt), cuerpoBase: largo(cBase), cuerpoArriba: largo(cArriba), platoBorde: largo(pBorde), corteA: largo(cFin), corteB: largo(cIni), pespunte: largo(pesp.map(([u, v]) => ala2(u, v))) } };
}
