// El quitafondos corre en su propio hilo, con un modelo que se baja una sola vez. Aquí solo se le pide y se le espera.
import type { Campo } from "./borde";
import { LADO_MODELO } from "./copiar";
import type { Img } from "./hoja";

let obrero: Worker | null = null, turno = 0;
const esperan = new Map<number, { bien: (d: { campo?: Float32Array }) => void; mal: (e: Error) => void }>();

function pedir(msj: { foto?: Uint8ClampedArray }, ms: number): Promise<{ campo?: Float32Array }> {
  if (!obrero) {
    obrero = new Worker("/taller/prenda/obrero.js", { type: "module" });
    obrero.onmessage = ({ data }) => { const e = esperan.get(data.id); esperan.delete(data.id); if (data.error) e?.mal(new Error(data.error)); else e?.bien(data); };
    // Un navegador viejo puede no abrir el hilo: se suelta para que el siguiente intento empiece limpio
    obrero.onerror = () => { obrero = null; for (const e of esperan.values()) e.mal(new Error("sin hilo")); esperan.clear(); };
  }
  const id = ++turno, o = obrero;
  return new Promise((bien, mal) => {
    const t = setTimeout(() => { esperan.delete(id); mal(new Error("tardó demasiado")); }, ms), fin = <T,>(f: (x: T) => void) => (x: T) => { clearTimeout(t); f(x); };
    esperan.set(id, { bien: fin(bien), mal: fin(mal) });
    o.postMessage({ id, ...msj });
  });
}

/** Va bajando el modelo mientras ella toma la foto. */
export const preparar = () => pedir({}, 120_000).then(() => true, () => false);
export async function mirar(p: Img): Promise<Campo> {
  const { campo } = await pedir({ foto: p.d }, 120_000);
  if (!campo) throw new Error("sin respuesta");
  return { w: LADO_MODELO, h: LADO_MODELO, v: campo };
}
