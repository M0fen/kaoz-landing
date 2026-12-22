// Traza un molde base a la medida en el navegador. Cada diseño se descarga solo cuando se abre.
import { DISENOS, type Diseno, type Molde } from "./datos";
import { alEspanol } from "./es";

/* eslint-disable @typescript-eslint/no-explicit-any */
const PAQUETES: Record<string, () => Promise<any>> = {
  bella: () => import("@freesewing/bella"), noble: () => import("@freesewing/noble"), breanna: () => import("@freesewing/breanna"), titan: () => import("@freesewing/titan"),
  aaron: () => import("@freesewing/aaron"), teagan: () => import("@freesewing/teagan"), sven: () => import("@freesewing/sven"), hugo: () => import("@freesewing/hugo"),
  simone: () => import("@freesewing/simone"), wahid: () => import("@freesewing/wahid"), sandy: () => import("@freesewing/sandy"), penelope: () => import("@freesewing/penelope"),
  charlie: () => import("@freesewing/charlie"), paco: () => import("@freesewing/paco"), waralee: () => import("@freesewing/waralee"), florent: () => import("@freesewing/florent"),
};

export const disenoDe = (id: string) => DISENOS.find((d) => d.id === id);
export const opcionesBase = (d: Diseno) => Object.fromEntries(d.opciones.map((o) => [o.k, o.d]));

export type Pedido = { medidas: Record<string, number>; opciones: Record<string, number | boolean | string>; sa: number; cotas: boolean; para: string };

export async function trazar(d: Diseno, p: Pedido): Promise<Molde> {
  const [paquete, { pluginTheme }] = await Promise.all([PAQUETES[d.id](), import("@freesewing/plugin-theme")]);
  const options: Record<string, unknown> = {};
  for (const o of d.opciones) {
    const v = p.opciones[o.k] ?? o.d;
    options[o.k] = o.t === "pct" ? Number(v) / 100 : v;
  }
  const patron = new paquete[d.exporta]({ measurements: p.medidas, options, sa: p.sa * 10, paperless: p.cotas, units: "metric", margin: 5 }).use(pluginTheme).draft();
  const errores: unknown[] = patron.store?.logs?.error ?? [];
  const svg: string = patron.render();
  const m = svg.match(/width="([\d.]+)mm" height="([\d.]+)mm"/);
  if (!m || Number(m[1]) < 20) throw new Error(errores.length ? String(errores[0]) : "El molde salió vacío.");
  return { nombre: `${d.nombre}, ${p.para}`, svg: alEspanol(svg, d.nombre, p.para), ancho: Number(m[1]), alto: Number(m[2]) };
}

/** Deja un molde listo para que la mesa de dibujo lo abra como base. */
export function llevarALaMesa(m: Molde) {
  try {
    sessionStorage.setItem("taller:base", JSON.stringify(m));
    return true;
  } catch {
    return false;
  }
}
