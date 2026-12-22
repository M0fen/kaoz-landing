// Genera el catálogo en español de los moldes base (FreeSewing, licencia MIT) y sus miniaturas.
// Uso: node scripts/taller-catalogo.mjs  →  lib/taller/catalogo.json y public/taller/*.svg
import fs from "node:fs";
import { designs as textos } from "@freesewing/i18n";
import * as tallas from "@freesewing/models";

const DISENOS = {
  bella: ["Bella", "Base de corpiño", "Base ajustada con pinzas de busto y de cintura. Punto de partida para blusas y vestidos.", "Bases"],
  noble: ["Noble", "Base de corte princesa", "La base de corpiño con costuras princesa en vez de pinzas.", "Bases"],
  breanna: ["Breanna", "Base de torso con manga", "Base de torso con pinzas movibles y manga montada.", "Bases"],
  titan: ["Titan", "Base de pantalón", "Base de pantalón sin detalles, para sacar cualquier modelo.", "Bases"],
  aaron: ["Aaron", "Esqueleto", "Camiseta sin mangas en tejido de punto.", "Arriba"],
  teagan: ["Teagan", "Camiseta", "Camiseta de corte entallado, cuello redondo o en V.", "Arriba"],
  sven: ["Sven", "Buzo", "Buzo de cuello redondo con puños y pretina en rib.", "Arriba"],
  hugo: ["Hugo", "Hoodie", "Buzo con capota, manga raglán y bolsillo canguro.", "Arriba"],
  simone: ["Simone", "Camisa con busto", "Camisa de botones con ajuste de busto, cuello, puños y almilla.", "Arriba"],
  wahid: ["Wahid", "Chaleco", "Chaleco sastre clásico con bolsillos de vivo.", "Arriba"],
  sandy: ["Sandy", "Falda circular", "Falda de círculo completo o parcial con pretina.", "Abajo"],
  penelope: ["Penelope", "Falda lápiz", "Falda recta ajustada con pinzas y abertura atrás.", "Abajo"],
  charlie: ["Charlie", "Pantalón chino", "Pantalón recto con bolsillos sesgados adelante y de vivo atrás.", "Abajo"],
  paco: ["Paco", "Pantalón de resorte", "Pantalón suelto con pretina y botas de resorte.", "Abajo"],
  waralee: ["Waralee", "Pantalón cruzado", "Pantalón tailandés que se amarra a la cintura.", "Abajo"],
  florent: ["Florent", "Boina plana", "Boina de visera en tres piezas.", "Accesorios"],
};

export const MEDIDAS = {
  highBust: "Contorno sobre el busto", chest: "Contorno de busto o pecho", underbust: "Contorno bajo el busto", waist: "Contorno de cintura", waistBack: "Cintura de espalda, de costado a costado",
  bustSpan: "Separación de busto", neck: "Contorno de cuello", hpsToBust: "Del hombro al busto", hpsToWaistFront: "Talle delantero, del hombro a la cintura", hpsToWaistBack: "Talle de espalda, del hombro a la cintura",
  shoulderToShoulder: "Ancho de espalda, de hombro a hombro", shoulderSlope: "Caída de hombro", biceps: "Contorno de brazo", shoulderToWrist: "Largo de manga, del hombro a la muñeca", waistToArmpit: "De la cintura a la axila",
  wrist: "Contorno de muñeca", bustFront: "Busto delantero, de costado a costado", highBustFront: "Sobre el busto delantero, de costado a costado", waistToHips: "De la cintura a la cadera alta", crossSeam: "Tiro total, de cintura a cintura",
  crossSeamFront: "Tiro delantero", knee: "Contorno de rodilla", seat: "Contorno de cadera", seatBack: "Cadera de espalda, de costado a costado", waistToFloor: "De la cintura al piso", waistToKnee: "De la cintura a la rodilla",
  waistToSeat: "De la cintura a la cadera", waistToUpperLeg: "De la cintura al muslo", hips: "Contorno de cadera alta", head: "Contorno de cabeza", heel: "Contorno de talón y empeine", inseam: "Entrepierna", crotchDepth: "Altura de tiro, sentada",
};

const OPCIONES = {
  "Add the zipper to the back seam": "Cierre en la costura de atrás", "Add the zipper to the side seam": "Cierre en la costura del costado", Always: "Siempre", "Angled  barrel cuff": "Puño sencillo en ángulo", "Angled French cuff": "Puño doble en ángulo",
  "Ankle/Hem elastic width": "Ancho del resorte de la bota", "Armhole dart position": "Posición de la pinza de sisa", "Armhole depth": "Profundidad de sisa", "Armhole drop": "Bajada de sisa", "Armhole princess seam curve point": "Punto de curva del corte princesa en la sisa",
  "Armhole princess seam curve width": "Ancho de curva del corte princesa en la sisa", Automatic: "Automático", Back: "Atrás", "Back Raise": "Subida de atrás", "Back armhole curvature": "Curva de la sisa trasera", "Back armhole pitch depth": "Profundidad del aplomo de sisa trasera",
  "Back armhole shape": "Forma de la sisa trasera", "Back armhole slant": "Inclinación de la sisa trasera", "Back dart height": "Altura de la pinza trasera", "Back darts": "Pinzas traseras", "Back neck cutout": "Escote de espalda", "Back pocket": "Bolsillo trasero",
  "Back pocket depth": "Fondo del bolsillo trasero", "Back pocket facing": "Vista del bolsillo trasero", "Back pocket horizontal placement": "Posición horizontal del bolsillo trasero", "Back pocket vertical placement": "Posición vertical del bolsillo trasero",
  "Back pocket width": "Ancho del bolsillo trasero", "Back pockets": "Bolsillos traseros", "Back scye dart": "Pinza de sisa trasera", "Back vent": "Abertura trasera", "Back vent length": "Largo de la abertura trasera", "Baseball hem": "Ruedo redondeado tipo béisbol",
  "Biceps ease": "Holgura de brazo", Both: "Ambos", "Box pleat": "Prense de caja en la espalda", "Bust dart": "Pinza de busto", "Bust dart angle": "Ángulo de la pinza de busto", "Bust dart curve": "Curva de la pinza de busto", "Bust dart length": "Largo de la pinza de busto",
  "Bust dart minimum fabric": "Tela mínima en la pinza de busto", "Bust darts shaping": "Forma de las pinzas de busto", "Bust span ease": "Holgura en la separación de busto", "Bust-aligned buttons": "Botones alineados con el busto", "Button free length": "Largo sin botones",
  "Button placket style": "Estilo de la perilla de botones", "Button placket width": "Ancho de la perilla de botones", "Buttonhole placket fold width": "Ancho del doblez de la perilla de ojales", "Buttonhole placket style": "Estilo de la perilla de ojales",
  "Buttonhole placket width": "Ancho de la perilla de ojales", Buttons: "Botones", "Center back dart": "Pinza en el centro de la espalda", "Chest ease": "Holgura de busto o pecho", "Circle ratio": "Cuánto círculo", Classic: "Clásica",
  "Classic button placket": "Perilla de botones clásica", "Classic buttonhole placket": "Perilla de ojales clásica", "Collar angle": "Ángulo del cuello", "Collar bend": "Curva del cuello", "Collar ease": "Holgura del cuello", "Collar flare": "Vuelo del cuello",
  "Collar gap": "Separación de las puntas del cuello", "Collar roll": "Caída del cuello", "Collar stand bend": "Curva del pie de cuello", "Collar stand curve": "Redondeo del pie de cuello", "Collar stand width": "Ancho del pie de cuello", "Collar width": "Ancho del cuello",
  Contour: "Contorno de la pretina", "Create a separate waistband": "Pretina aparte", "Crotch drop": "Bajada de tiro", "Cuff button rows": "Filas de botones en el puño", "Cuff drape": "Caída del puño", "Cuff ease": "Holgura del puño", "Cuff length": "Largo del puño",
  "Cuff narrow button": "Botón de ajuste en el puño", "Cuff style": "Estilo del puño", "Curved darts": "Pinzas curvas", "Curved waistband": "Pretina curva", "Dart position": "Posición de la pinza", "Dart position at the armhole": "Pinza en la sisa",
  "Dart position at the shoulder": "Pinza en el hombro", Disabled: "Sin esto", "Draft for high bust": "Trazar con el contorno sobre el busto", "Elasticated cuff": "Bota con resorte", "Even spacing": "Separación pareja", "Extra top button": "Botón extra arriba",
  "Fit the garment to the waist": "Ajustar a la cintura", "Fit the knee": "Ajustar a la rodilla", "Fit the waist": "Ajustar a la cintura", Front: "Adelante", "Front armhole curvature": "Curva de la sisa delantera", "Front armhole pitch depth": "Profundidad del aplomo de sisa delantera",
  "Front pocket": "Bolsillo delantero", "Front pocket depth": "Fondo del bolsillo delantero", "Front pocket facing": "Vista del bolsillo delantero", "Front pocket flap size": "Tamaño de la tapa del bolsillo delantero", "Front pocket slant bend": "Curva del sesgo del bolsillo delantero",
  "Front pocket slant depth": "Alto del sesgo del bolsillo delantero", "Front pocket slant round": "Redondeo del sesgo del bolsillo delantero", "Front pocket slant width": "Ancho del sesgo del bolsillo delantero", "Front pocket style": "Estilo del bolsillo delantero",
  "Front pocket width": "Ancho del bolsillo delantero", "Front pockets": "Bolsillos delanteros", "Front scye dart": "Pinza de sisa delantera", "Full chest ease reduction": "Menos holgura en el busto", Gathering: "Recogido en la espalda", "Head ease": "Holgura de cabeza",
  "Heel ease": "Holgura para pasar el pie", "Hem bonus": "Largo extra del ruedo", "Hem curve": "Curva del ruedo", "Hem radius": "Radio del ruedo", "Hem size": "Ancho del dobladillo", "Hem style": "Estilo del ruedo", "Hem width": "Ancho del dobladillo", "Hips ease": "Holgura de cadera alta",
  "Knee ease": "Holgura de rodilla", "Knit binding width": "Ancho del sesgo en punto", "Knot in the back": "Nudo atrás", "Knot in the front": "Nudo adelante", "Knot in the front and back": "Nudo adelante y atrás", "Leg Size": "Ancho de pierna", "Length bonus": "Largo extra",
  "Long sleeves": "Manga larga", "Neck opening style": "Estilo del cuello", "Neckline curvature": "Curva del escote", "Neckline depth": "Profundidad del escote", "Neckline drop": "Bajada del escote", "Neckline shape": "Forma del escote", "Neckline width": "Ancho del escote",
  Never: "Nunca", "Number of buttons": "Número de botones", "Number of darts": "Número de pinzas", Panels: "Cascos de la boina", "Placement of the knot(s)": "Dónde va el nudo", "Pocket location": "Posición del bolsillo", "Pocket width": "Ancho del bolsillo",
  "Princess Seam Curviness": "Curva del corte princesa", Ribbing: "Con rib", "Ribbing height": "Alto del rib", "Ribbing stretch": "Estiramiento del rib", "Round back": "Espalda redonda", Rounded: "Redondeado", "Rounded French cuff": "Puño doble redondeado",
  "Rounded barrel cuff": "Puño sencillo redondeado", "Seamless button placket": "Perilla de botones sin costura", "Seamless buttonhole placket": "Perilla de ojales sin costura", "Seamless full circle": "Círculo completo sin costura", "Seat ease": "Holgura de cadera",
  "Secondary bust dart": "Segunda pinza de busto", "Secondary bust dart length": "Largo de la segunda pinza de busto", "Separate button placket": "Perilla de botones aparte", "Separate buttonhole placket": "Perilla de ojales aparte", "Short sleeves": "Manga corta",
  "Shoulder dart": "Pinza de hombro", "Shoulder dart curvature": "Curva de la pinza de hombro", "Shoulder dart length": "Largo de la pinza de hombro", "Shoulder dart position": "Posición de la pinza de hombro", "Shoulder dart size": "Tamaño de la pinza de hombro",
  "Shoulder ease": "Holgura de hombro", "Shoulder seam shift: armhole side": "Correr la costura del hombro, lado de la sisa", "Shoulder seam shift: collar side": "Correr la costura del hombro, lado del cuello", "Shoulder to Shoulder ease": "Holgura de hombro a hombro",
  "Shoulder to shoulder ease": "Holgura de hombro a hombro", "Shoulderstrap placement": "Posición del tirante", "Shoulderstrap width": "Ancho del tirante", "Size of the hem": "Ancho del dobladillo", "Slashed hem": "Ruedo con aberturas", Sleeve: "Manga", "Sleeve ease": "Holgura de manga",
  "Sleeve hem length": "Dobladillo de la manga", "Sleeve length": "Largo de manga", "Sleeve length bonus": "Largo extra de manga", "Sleeve placket length": "Largo de la aletilla de manga", "Sleeve placket width": "Ancho de la aletilla de manga", "Sleeve style": "Estilo de manga",
  "Split spacing": "Separación del corte de la almilla", "Split yoke": "Almilla partida", Straight: "Recto", "Straight French cuff": "Puño doble recto", "Straight barrel cuff": "Puño sencillo recto", "Straight hem": "Ruedo recto", "Straight waistband": "Pretina recta",
  Stretch: "Estiramiento de la tela", "Upper dart length": "Largo de la pinza de arriba", "Vertical ease": "Holgura vertical", "Waist Band": "Ancho de la pretina", "Waist Overlap": "Cruce en la cintura", "Waist Raise": "Subida de la cintura", "Waist dart": "Pinza de cintura",
  "Waist dart curve": "Curva de la pinza de cintura", "Waist dart length": "Largo de la pinza de cintura", "Waist dart position": "Posición de la pinza de cintura", "Waist dart size": "Tamaño de la pinza de cintura", "Waist ease": "Holgura de cintura", "Waist height": "Altura de la cintura",
  Waistband: "Pretina", "Waistband Curve": "Curva de la pretina", "Waistband Front pocket": "Bolsillo delantero desde la pretina", "Waistband angle": "Ángulo de la pretina", "Waistband overlap": "Cruce de la pretina", "Waistband position": "Posición de la pretina",
  "Waistband shape": "Forma de la pretina", "Waistband width": "Ancho de la pretina", "Welt height": "Alto del vivo", "Welt style Front pocket": "Bolsillo delantero de vivo", "Yoke height": "Alto de la almilla", "Zipper location": "Posición del cierre", none: "Ninguno", classic: "Clásica",
};
const GRUPOS = { fit: "Ajuste", style: "Estilo", darts: "Pinzas", armhole: "Sisa", construction: "Confección", pockets: "Bolsillos", elastic: "Resorte" };

const titulo = (s) => s[0].toUpperCase() + s.slice(1);
const catalogo = [];
fs.mkdirSync("public/taller", { recursive: true });
fs.mkdirSync("lib/taller", { recursive: true });
for (const [id, [exporta, nombre, nota, grupo]] of Object.entries(DISENOS)) {
  const Diseno = (await import(`@freesewing/${id}`))[exporta], cfg = Diseno.patternConfig, t = textos[id]?.o ?? {};
  const base = Object.fromEntries(Object.entries(cfg.options).filter(([, o]) => typeof o === "object").map(([k, o]) => [k, o.pct !== undefined ? o.pct / 100 : (o.deg ?? o.mm ?? o.count ?? o.bool ?? o.dflt)]));
  const opciones = [];
  for (const [k, o] of Object.entries(cfg.options)) {
    if (typeof o !== "object" || !o.menu) continue;
    let menu = o.menu;
    if (typeof menu === "function") try { menu = menu({ options: base, measurements: tallas.cisFemaleAdult36 }, base); } catch { menu = false; }
    const es = OPCIONES[t[k]?.t];
    if (!menu || !es || /advanced/.test(menu)) continue;
    const g = GRUPOS[String(menu).split(".")[0]] ?? "Estilo";
    if (o.pct !== undefined) opciones.push({ k, es, g, t: "pct", d: o.pct, min: o.min, max: o.max });
    else if (o.deg !== undefined) opciones.push({ k, es, g, t: "deg", d: o.deg, min: o.min, max: o.max });
    else if (o.count !== undefined) opciones.push({ k, es, g, t: "num", d: o.count, min: o.min, max: o.max });
    else if (o.bool !== undefined) opciones.push({ k, es, g, t: "si", d: o.bool });
    else if (o.list) opciones.push({ k, es, g, t: "lista", d: o.dflt, v: o.list.map((v) => [v, OPCIONES[t[`${k}.${v}`]?.t] ?? OPCIONES[v] ?? titulo(String(v))]) });
  }
  const orden = Object.values(GRUPOS);
  opciones.sort((a, b) => orden.indexOf(a.g) - orden.indexOf(b.g));
  catalogo.push({ id, exporta, nombre, nota, grupo, medidas: [...cfg.measurements, ...cfg.optionalMeasurements], opciones });
  // Miniatura: solo contornos, talla 36
  const svg = new Diseno({ measurements: tallas.cisFemaleAdult36, complete: false, sa: 0, margin: 6 }).draft().render();
  const ancho = Number(svg.match(/viewBox="0 0 ([\d.]+)/)[1]);
  const mini = svg.replace(/^<\?xml[^>]*\?>/, "").replace(/<style[\s\S]*?<\/style>/, `<style>path{fill:none;stroke:#ecebe8;stroke-width:${(ancho / 200).toFixed(1)};stroke-linejoin:round}.hidden,.sa,.help,text,use{display:none}</style>`)
    .replace(/<defs>[\s\S]*?<\/defs>/g, "").replace(/\s(width|height)="[\d.]+mm"/g, "").replace(/(\d+\.\d)\d+/g, "$1").replace(/\n\s*/g, " ");
  fs.writeFileSync(`public/taller/${id}.svg`, mini);
  console.log(id, opciones.length, "opciones,", mini.length, "bytes");
}
const partes = {};
for (const id of Object.keys(DISENOS)) Object.assign(partes, textos[id]?.p ?? {});
fs.writeFileSync("lib/taller/catalogo.json", JSON.stringify({ disenos: catalogo, medidas: MEDIDAS, partesEn: partes }));
