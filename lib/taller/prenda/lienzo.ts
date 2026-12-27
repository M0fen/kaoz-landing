// Lo que se ve mientras copia una prenda: la foto con el fondo apagado, el contorno, la hoja y sus esquinas, las medidas y la lupa.
import type { P } from "../trazos";
import { aplicar, type M3 } from "./hoja";

export type Vista = { k: number; x: number; y: number };
export type Escena = {
  foto: HTMLCanvasElement; vista: Vista; dpr: number; ancho: number; alto: number;
  /** En píxeles de la foto. */
  borde: P[] | null; hoja: P[] | null;
  /** La pieza limpia y su recuadro, en milímetros, y cómo se vuelve a la foto. */
  pieza: P[] | null; recuadro: [number, number, number, number] | null; aFoto: M3 | null; eje: boolean; medidas: [string, string] | null;
  raya: { p: P[]; r: number; clase: 1 | 2 } | null; esquina: number; /** Las esquinas que aún no ha llevado a su sitio, si la marca a mano. */ faltan: number[]; lupa: P | null;
};
const ROJO = "#ee1c25", AZUL = "#1456c4", VERDE = "#0d8a4f";

export function pintar(c: CanvasRenderingContext2D, e: Escena) {
  const { vista: v, dpr } = e, en = ([x, y]: P): P => [x * v.k + v.x, y * v.k + v.y], camino = (q: P[], cierra = true) => { c.beginPath(); q.forEach((p, i) => { const [x, y] = en(p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); if (cierra) c.closePath(); };
  const doble = (color: string, w: number) => { c.lineJoin = "round"; c.strokeStyle = "#fff"; c.lineWidth = w + 2.4; c.stroke(); c.strokeStyle = color; c.lineWidth = w; c.stroke(); };
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = "#161616"; c.fillRect(0, 0, e.ancho, e.alto);
  c.imageSmoothingEnabled = v.k < 2.5; c.imageSmoothingQuality = "high";
  c.drawImage(e.foto, v.x, v.y, e.foto.width * v.k, e.foto.height * v.k);
  // La hoja también queda clara: así se ve si sus esquinas cayeron donde son
  if (e.borde) { camino(e.borde); if (e.hoja) { e.hoja.forEach((p, i) => { const [x, y] = en(p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); } c.rect(0, 0, e.ancho, e.alto); c.fillStyle = "rgba(0,0,0,.62)"; c.fill("evenodd"); }
  if (e.pieza && e.aFoto) {
    const m = e.aFoto, z = (p: P) => aplicar(m, p);
    if (e.eje && e.recuadro) { const [, y0, , y1] = e.recuadro; c.setLineDash([7, 6]); camino([z([0, y0 - 14]), z([0, y1 + 14])], false); doble(ROJO, 1.4); c.setLineDash([]); }
    camino(e.pieza.map(z)); doble(ROJO, 2.2);
    if (e.recuadro && e.medidas) {
      // Las dos medidas que ella puede comprobar con la cinta, por fuera de la prenda
      const [x0, y0, x1, y1] = e.recuadro, a = Math.max(x1 - x0, y1 - y0) * 0.045, cota = (p: P, q: P, t: string) => {
        const A = en(z(p)), B = en(z(q)), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n: P = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l];
        c.beginPath(); c.moveTo(...A); c.lineTo(...B); for (const s of [A, B]) { c.moveTo(s[0] + n[0] * 7, s[1] + n[1] * 7); c.lineTo(s[0] - n[0] * 7, s[1] - n[1] * 7); } doble("#fff", 0.6); c.strokeStyle = "#fff"; c.lineWidth = 1.6; c.stroke();
        let g = Math.atan2(B[1] - A[1], B[0] - A[0]); if (g > Math.PI / 2 + 0.01) g -= Math.PI; else if (g <= -Math.PI / 2 + 0.01) g += Math.PI;
        c.save(); c.translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); c.rotate(g); c.font = "700 15px system-ui, sans-serif"; const w = c.measureText(t).width + 14; c.fillStyle = "#fff"; c.fillRect(-w / 2, -12, w, 24); c.fillStyle = "#000"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, 0, 1); c.restore();
      };
      cota([x0, y1 + a], [x1, y1 + a], e.medidas[0]); cota([x0 - a, y1], [x0 - a, y0], e.medidas[1]);
    }
  }
  if (e.hoja) {
    camino(e.hoja); doble(AZUL, 2);
    e.hoja.forEach((p, i) => { const [x, y] = en(p); c.beginPath(); c.arc(x, y, i === e.esquina ? 13 : 9, 0, 7); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 3; c.strokeStyle = e.faltan.includes(i) ? ROJO : AZUL; c.stroke(); });
  }
  if (e.raya && e.raya.p.length) {
    camino(e.raya.p.length > 1 ? e.raya.p : [e.raya.p[0], [e.raya.p[0][0] + 0.01, e.raya.p[0][1]]], false);
    c.globalAlpha = 0.55; c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = e.raya.clase === 1 ? VERDE : ROJO; c.lineWidth = e.raya.r * 2 * v.k; c.stroke(); c.globalAlpha = 1; c.lineCap = "butt";
  }
  if (e.lupa) {
    // El dedo tapa la esquina: la lupa la muestra al lado, tres veces más grande
    const [x, y] = en(e.lupa), R = 66, X = x < R * 2 + 30 ? x + R + 40 : x - R - 40, Y = Math.max(R + 6, Math.min(e.alto - R - 6, y - R - 30)), k = v.k * 3;
    c.save(); c.beginPath(); c.arc(X, Y, R, 0, 7); c.clip(); c.fillStyle = "#161616"; c.fill(); c.imageSmoothingEnabled = false; c.drawImage(e.foto, X - e.lupa[0] * k, Y - e.lupa[1] * k, e.foto.width * k, e.foto.height * k);
    if (e.hoja) { c.beginPath(); e.hoja.forEach((p, i) => { const q: P = [X + (p[0] - e.lupa![0]) * k, Y + (p[1] - e.lupa![1]) * k]; if (i) c.lineTo(...q); else c.moveTo(...q); }); c.closePath(); c.strokeStyle = AZUL; c.lineWidth = 1.5; c.stroke(); }
    c.beginPath(); c.moveTo(X - 12, Y); c.lineTo(X + 12, Y); c.moveTo(X, Y - 12); c.lineTo(X, Y + 12); c.strokeStyle = ROJO; c.lineWidth = 1.5; c.stroke(); c.restore();
    c.beginPath(); c.arc(X, Y, R, 0, 7); c.strokeStyle = "#fff"; c.lineWidth = 3; c.stroke();
  }
}
