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

/** Rótulos que FreeSewing escribe sobre líneas del molde. */
const LINEAS: Record<string, string> = {
  chestLine: "Línea de pecho", waistLine: "Línea de cintura", hipLine: "Línea de cadera", matchHere: "Casar aquí", cutUndercollarSmaller: "Cortar el bajo cuello un poco más pequeño", flatFelledSeamAllowance: "Margen para costura tumbada",
  flbFacingSide: "Lado de la vista", flbLiningSide: "Lado del forro", centerBack: "Centro atrás", centerFront: "Centro adelante", fold: "Doblar aquí", foldHere: "Doblar aquí", jseamStitchLine: "Pespunte de la bragueta",
  leftSide: "Lado izquierdo", rightSide: "Lado derecho", rightLegSeamAllowance: "Margen de costura, pierna derecha", rightLegSeamline: "Costura, pierna derecha", leftLegSeamAllowance: "Margen de costura, pierna izquierda", leftLegSeamline: "Costura, pierna izquierda",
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
      if (/^BO+Bs$/.test(s)) return "><";
      if (s === "FreeSewing.org/patrons/join") return ">freesewing.org<";
      if (s.includes("&#8220;")) return `>${s.replace(/(\d+)&#8220;/g, (_, n: string) => `${(Number(n) * 2.54).toFixed(2).replace(".", ",")} cm`).replace(/ x /g, " × ").replace(/plugin-annotations:(\w+)/g, (_, k: string) => NOTAS[k] ?? k)} <`;
      // El renglón con el nombre y la versión del diseño, antes que las reglas de palabras sueltas: si no, sale medio traducido
      if (/\( ephemeral \)/.test(s)) return `>${nombre}, ${para} <`;
      if (/ v\d+\.\d+\.\d+$/.test(s)) return `>${nombre} <`;
      // Rótulos sobre líneas, a veces repetidos a lo largo: «simon:chestLine     simon:chestLine»
      if (/^((\w+:)?[A-Za-z]+)(\s|&#160;)+(\w+:)?[A-Za-z]+/.test(s) || LINEAS[s.replace(/^\w+:/, "")]) { const r = s.replace(/(\w+:)?([A-Za-z]+)/g, (m, _p, k: string) => (m.startsWith("&#") || /^\d/.test(k) ? m : LINEAS[k] ?? PARTES[k] ?? m)); if (r !== s) return `>${r} <`; }
      if (/^(\w+:)?[A-Za-z]+$/.test(s)) { const es = PARTES[s.replace(/^\w+:/, "")]; return es ? `>${es} <` : todo; }
      if (/^[A-Z][a-z]+day, /.test(s)) return `>${hoy} <`;
      if (s.includes("plugin-annotations:")) return `>${s.replace(/plugin-annotations:(\w+)/g, (_, k: string) => NOTAS[k] ?? k).replace(/,/g, " ").replace(/\s+/g, " ").trim()} <`;
      return todo;
    });
}
