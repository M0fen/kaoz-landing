// Español para lo que los moldes base imprimen dentro del dibujo (nombres de pieza y notas de corte).
const PARTES: Record<string, string> = {
  back: "Espalda", frontSideDart: "Delantero", sleeve: "Manga", backInside: "Espalda centro", backOutside: "Espalda costado", front: "Delantero", frontInside: "Delantero centro", frontOutside: "Delantero costado",
  base: "Base", frontBase: "Base delantera", sleevecap: "Copa de manga", armBinding: "Sesgo de sisa", neckBinding: "Sesgo de cuello", cuff: "Puño", waistband: "Pretina", straightWaistband: "Pretina recta", hoodCenter: "Capota centro",
  hoodSide: "Capota lado", pocket: "Bolsillo", pocketFacing: "Vista de bolsillo", buttonholePlacket: "Perilla de ojales", buttonPlacket: "Perilla de botones", collar: "Cuello", collarAndUndercollar: "Cuello y bajo cuello",
  collarStand: "Pie de cuello", frontLeft: "Delantero izquierdo", frontRight: "Delantero derecho", sleevePlacketOverlap: "Aletilla de manga, encima", sleevePlacketUnderlap: "Aletilla de manga, debajo", yoke: "Almilla",
  fbaFront: "Delantero con ajuste de busto", frontFacing: "Vista delantera", frontLining: "Forro delantero", pocketBag: "Fondo de bolsillo", pocketInterfacing: "Entretela de bolsillo", pocketWelt: "Vivo de bolsillo", skirt: "Falda",
  backPocketBag: "Fondo de bolsillo trasero", backPocketBagFacing: "Vista del fondo de bolsillo trasero", backPocketFacing: "Vista de bolsillo trasero", backPocketInterfacing: "Entretela de bolsillo trasero",
  backPocketWelt: "Vivo de bolsillo trasero", beltLoops: "Pasadores", flyExtension: "Extensión de bragueta", flyFacing: "Vista de bragueta", frontPocketBag: "Fondo de bolsillo delantero", frontPocketFacing: "Vista de bolsillo delantero",
  waistbandCurved: "Pretina curva", backPocketWeltInterfacing: "Entretela del vivo trasero", backPocket: "Bolsillo trasero", backFacing: "Vista trasera", cutout: "Recorte", facingBack: "Vista de bolsillo trasero",
  facingFront: "Vista de bolsillo delantero", mini: "Versión mini", pants: "Pantalón", pantsProto: "Pantalón", strapBack: "Tira trasera", strapFront: "Tira delantera", waistbandBack: "Pretina trasera", waistbandFront: "Pretina delantera",
  brimBottom: "Visera de abajo", brimInterfacing: "Entretela de visera", brimTop: "Visera de arriba", side: "Costado", top: "Tapa",
};
const NOTAS: Record<string, string> = {
  cut: "Cortar", mirrored: "en espejo", onFold: "al doblez", onBias: "al sesgo", onFoldAndBias: "al doblez y al sesgo", from: "en", fabric: "tela", lining: "forro", interfacing: "entretela", ribbing: "rib",
  rigidInterfacing: "entretela rígida", canvas: "lona", cutOnFold: "Al doblez", cutOnFoldAndGrainline: "Al doblez y al hilo", grainline: "Hilo de la tela", sewTogether: "Coser juntas", noName: "", noVersion: "",
  theWhiteInsideOfThisBoxShouldMeasure: "El interior blanco de esta caja debe medir", theBlackOutsideOfThisBoxShouldMeasure: "El borde negro de esta caja debe medir", supportFreeSewingBecomeAPatron: "Molde base de FreeSewing, código abierto",
};

/** Traduce los textos del SVG y deja sus medidas sin unidad, para poder usarlo a escala (1 unidad = 1 mm). */
export function alEspanol(svg: string, nombre: string, para: string) {
  const hoy = new Date().toLocaleDateString("es-CO", { dateStyle: "long" });
  return svg
    .replace(/^<\?xml[^>]*\?>/, "")
    .replace(/(<svg[^>]*?) width="([\d.]+)mm" height="([\d.]+)mm"/, '$1 width="$2" height="$3"')
    .replace(/<use[^>]*href="#logo"[^>]*>(<\/use>)?/g, "")
    .replace(/font-family:[^;}]+/g, "font-family: Helvetica, Arial, sans-serif")
    .replace(/>([^<>]+)</g, (todo, t: string) => {
      const s = t.trim();
      if (!s) return todo;
      if (/^(\w+:)?[A-Za-z]+$/.test(s)) { const es = PARTES[s.replace(/^\w+:/, "")]; return es ? `>${es} <` : todo; }
      if (/^[A-Z][a-z]+day, /.test(s)) return `>${hoy} <`;
      if (/\( ephemeral \)/.test(s)) return `>${nombre}, ${para} <`;
      if (/ v\d+\.\d+\.\d+$/.test(s)) return `>${nombre} <`;
      if (s.includes("plugin-annotations:")) return `>${s.replace(/plugin-annotations:(\w+)/g, (_, k: string) => NOTAS[k] ?? k).replace(/,/g, " ").replace(/\s+/g, " ").trim()} <`;
      return todo;
    });
}
