// Vuelve editable un molde cargado: cada línea del SVG pasa a ser una pieza o un trazo de la mesa, en milímetros. Solo corre en el navegador.
import type { Molde, Trazo } from "./datos";
import { simplificar, type P } from "./trazos";

const hex = (c: string) => { const m = c.match(/\d+(\.\d+)?/g); if (!m || m.length < 3) return "#111111"; const [r, g, b] = m.map(Number); return r > 235 && g > 235 && b > 235 ? "#111111" : `#${[r, g, b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`; };

export function vectorizar(m: Molde): Trazo[] {
  const caja = document.createElement("div");
  // Fuera de la vista pero con medidas: sin eso el navegador no calcula las líneas
  caja.style.cssText = "position:fixed;left:-99999px;top:0;width:1000px;height:1000px;overflow:hidden;pointer-events:none";
  caja.innerHTML = m.svg;
  document.body.appendChild(caja);
  const out: Trazo[] = [], r1 = (n: number) => Math.round(n * 10) / 10;
  let n = 0;
  const id = () => `${Date.now()}v${n++}`, sello = Date.now().toString(36), pilas = new Map<Element, string>();
  // Lo que FreeSewing dibuja dentro de una misma pieza queda agrupado: contorno, margen, marcas y rótulos
  const grupoDe = (el: Element) => { const g = el.closest("g[id^='fs-stack']"); if (!g) return {}; if (!pilas.has(g)) pilas.set(g, `m${sello}-${pilas.size}`); return { k: pilas.get(g)! }; };
  try {
    const svg = caja.querySelector("svg");
    if (!svg) return [];
    const vb = svg.viewBox.baseVal, raiz = svg.getScreenCTM()?.inverse();
    if (!raiz) return [];
    const aMesa = (el: SVGGraphicsElement) => { const t = raiz.multiply(el.getScreenCTM()!); return (x: number, y: number): P => [t.a * x + t.c * y + t.e - vb.x, t.b * x + t.d * y + t.f - vb.y]; };
    const formas = [...svg.querySelectorAll<SVGGeometryElement>("path, line, polyline, polygon, rect, circle, ellipse")].filter((e) => !e.closest("defs, pattern, marker, clipPath, mask, symbol"));
    for (const el of formas) {
      if (out.length > 1800) break;
      const st = getComputedStyle(el);
      if (st.display === "none" || st.stroke === "none" || Number(st.strokeOpacity) === 0 || Number(st.opacity) === 0) continue;
      // Un path puede traer varios tramos sueltos: cada uno se mide aparte
      const d = el.tagName === "path" ? el.getAttribute("d") ?? "" : "", tramos = d ? d.split(/(?=M)/).filter((x) => x.trim().length > 1) : [""];
      for (const tramo of tramos) {
        let g: SVGGeometryElement = el, temp: SVGGeometryElement | null = null;
        if (tramos.length > 1) { temp = el.cloneNode(false) as SVGGeometryElement; temp.setAttribute("d", tramo); el.parentNode!.appendChild(temp); g = temp; }
        try {
          const L = g.getTotalLength();
          if (!(L > 3)) continue;
          const t = aMesa(g), k = Math.min(700, Math.max(2, Math.ceil(L / 2))), crudo: P[] = [];
          for (let i = 0; i <= k; i++) { const p = g.getPointAtLength((L * i) / k); crudo.push(t(p.x, p.y)); }
          const cerrada = el.tagName !== "path" ? ["polygon", "rect", "circle", "ellipse"].includes(el.tagName) : /z\s*$/i.test(tramo || d) || Math.hypot(crudo[0][0] - crudo[k][0], crudo[0][1] - crudo[k][1]) < 0.4;
          let q = simplificar(crudo, 0.12);
          if (cerrada && q.length > 3 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) < 0.4) q = q.slice(0, -1);
          if (q.length < 2 || (cerrada && q.length < 3)) continue;
          const guion = st.strokeDasharray !== "none" && st.strokeDasharray !== "", fino = parseFloat(st.strokeWidth) < 0.45;
          out.push({ id: id(), t: cerrada ? "pieza" : q.length === 2 ? "linea" : "trazo", p: q.flat().map(r1), c: hex(st.stroke), ...(guion ? { g: true } : {}), ...(fino ? { w: 1 } : {}), ...grupoDe(el) });
        } catch { /* una forma que el navegador no pudo medir se deja pasar */ } finally { temp?.remove(); }
      }
    }
    // Rótulos sueltos (nombres de pieza, indicaciones de corte); los que van escritos sobre una línea no
    let notas = 0;
    for (const tx of svg.querySelectorAll<SVGTextElement>("text")) {
      if (notas >= 80 || tx.closest("defs") || tx.querySelector("textPath")) continue;
      const lineas = (tx.querySelector("tspan") ? [...tx.querySelectorAll("tspan")].map((s) => s.textContent ?? "") : [tx.textContent ?? ""]).map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
      const texto = lineas.join("\n").slice(0, 290);
      if (!/\p{L}{2}/u.test(texto)) continue;
      try { const b = tx.getBBox(), p = aMesa(tx)(b.x, b.y + Math.min(b.height, 6)); out.push({ id: id(), t: "nota", p: p.map(r1), c: hex(getComputedStyle(tx).fill), s: texto, ...grupoDe(tx) }); notas++; } catch {}
    }
  } finally {
    caja.remove();
  }
  return out;
}
