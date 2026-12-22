// Fotos en la mesa: se traen del dispositivo, se reducen y se editan en un lienzo. Solo corre en el navegador.
const cargar = (src: string) => new Promise<HTMLImageElement>((bien, mal) => { const i = new Image(); i.onload = () => bien(i); i.onerror = mal; i.src = src; });
const lienzo = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext("2d")!] as const; };
const MAX = 1700, CALIDAD = 0.8;

/** Lee una foto del dispositivo y la deja en un tamaño que se pueda guardar. */
export async function traerFoto(archivo: File): Promise<{ src: string; ancho: number; alto: number }> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = await cargar(url), k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const [c, x] = lienzo(img.naturalWidth * k, img.naturalHeight * k);
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return { src: c.toDataURL("image/jpeg", CALIDAD), ancho: c.width, alto: c.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export type Ajuste = "bn" | "contraste" | "aclarar" | "girar" | "izq" | "der" | "voltear";

/** Aplica un ajuste a la foto. Devuelve la foto nueva y cuánto cambió de proporción (para girar). */
export async function ajustar(src: string, como: Ajuste): Promise<{ src: string; ancho: number; alto: number }> {
  const img = await cargar(src), w = img.naturalWidth, h = img.naturalHeight;
  if (como === "girar" || como === "izq" || como === "der") {
    const a = como === "girar" ? Math.PI / 2 : ((como === "der" ? 1 : -1) * Math.PI) / 180, s = Math.abs(Math.sin(a)), k = Math.abs(Math.cos(a));
    const [c, x] = lienzo(w * k + h * s, w * s + h * k);
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.rotate(a); x.drawImage(img, -w / 2, -h / 2);
    return { src: c.toDataURL("image/jpeg", CALIDAD), ancho: c.width, alto: c.height };
  }
  const [c, x] = lienzo(w, h);
  if (como === "voltear") { x.translate(w, 0); x.scale(-1, 1); }
  x.filter = como === "bn" ? "grayscale(1)" : como === "contraste" ? "contrast(1.45)" : como === "aclarar" ? "brightness(1.18)" : "none";
  x.drawImage(img, 0, 0);
  if (x.filter === undefined || (como !== "voltear" && x.filter === "none")) {
    // Navegadores sin filtros de lienzo: se hace punto por punto
    const d = x.getImageData(0, 0, w, h), q = d.data;
    for (let i = 0; i < q.length; i += 4) for (let j = 0; j < 3; j++) {
      const g = 0.299 * q[i] + 0.587 * q[i + 1] + 0.114 * q[i + 2];
      q[i + j] = como === "bn" ? g : como === "contraste" ? (q[i + j] - 128) * 1.45 + 128 : q[i + j] * 1.18;
    }
    x.putImageData(d, 0, 0);
  }
  return { src: c.toDataURL("image/jpeg", CALIDAD), ancho: w, alto: h };
}

/** Recorta la foto. La caja va en fracciones de 0 a 1. */
export async function recortar(src: string, x0: number, y0: number, x1: number, y1: number) {
  const img = await cargar(src), w = img.naturalWidth, h = img.naturalHeight;
  const [c, x] = lienzo((x1 - x0) * w, (y1 - y0) * h);
  x.drawImage(img, -x0 * w, -y0 * h);
  return c.toDataURL("image/jpeg", CALIDAD);
}

/** Un SVG del sitio (el logo) como imagen PNG, para que viaje dentro del dibujo y del PDF. */
export async function comoDato(ruta: string, ancho: number): Promise<{ src: string; ancho: number; alto: number }> {
  const texto = await (await fetch(ruta)).text(), vb = (texto.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 100 100").split(/[\s,]+/).map(Number);
  const url = URL.createObjectURL(new Blob([texto.replace("<svg ", `<svg width="${vb[2]}" height="${vb[3]}" `)], { type: "image/svg+xml" }));
  try {
    const img = await cargar(url), [c, x] = lienzo(ancho, (ancho * vb[3]) / vb[2]);
    x.drawImage(img, 0, 0, c.width, c.height);
    return { src: c.toDataURL("image/png"), ancho: c.width, alto: c.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Descarga un SVG como imagen PNG. */
export async function bajarPng(svg: string, anchoMm: number, altoMm: number, nombre: string) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = await cargar(url), k = Math.min(6, 4200 / Math.max(anchoMm, altoMm)), [c, x] = lienzo(anchoMm * k, altoMm * k);
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    bajar(await new Promise<Blob>((bien, mal) => c.toBlob((b) => (b ? bien(b) : mal(new Error("sin imagen"))), "image/png")), `${nombre}.png`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function bajar(b: Blob, nombre: string) {
  const a = document.createElement("a"), url = URL.createObjectURL(b);
  a.href = url; a.download = nombre.replace(/[^\p{L}\p{N} ._,-]/gu, "");
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Una foto más liviana: 80 % del tamaño y algo más de compresión. Para que el dibujo quepa al guardar. */
export async function aligerar(src: string): Promise<string> {
  const img = await cargar(src), [c, x] = lienzo(img.naturalWidth * 0.8, img.naturalHeight * 0.8);
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.7);
}
