// Material de la colección Cromo y de su noche de lanzamiento (28 de marzo de 2026, Safari Disco Club).

export type Foto = { src: string; w: number; h: number; alt: string };

const f = (nombre: string, w: number, h: number, alt: string): Foto => ({ src: `/cromo/fotos/${nombre}.webp`, w, h, alt });

/** Portada base: tres prendas de Cromo. Desde el panel se cambia por fotos de ella o de otras piezas. */
export const PORTADA: Foto[] = [
  { src: "/sitio/prenda-conjunto-rojo.webp", w: 1066, h: 1600, alt: "Conjunto rojo y blanco de Cromo" },
  { src: "/sitio/prenda-chaqueta-amarilla.webp", w: 1080, h: 1350, alt: "Chaqueta amarilla de Cromo" },
  { src: "/sitio/prenda-pasamontanas.webp", w: 900, h: 1600, alt: "Pasamontañas negro con el logo de Doble Eme" },
];

export const ENCARGO: Foto = {
  src: "/sitio/encargo-calle.webp",
  w: 1200,
  h: 1801,
  alt: "Retrato en blanco y negro en la calle, con un parlante y abrigo largo",
};

export const LOOKS: Foto[] = [
  { src: "/sitio/portada-perfil.webp", w: 1400, h: 2100, alt: "Chaqueta de retazos, de perfil" },
  f("look-camiseta", 787, 1400, "Camiseta negra con el logo de Doble Eme"),
  { src: "/sitio/portada-pose.webp", w: 1400, h: 2100, alt: "Chaqueta de retazos con gorra" },
  f("look-rosa", 576, 1024, "Pasamontañas rosado en la cabina"),
  { src: "/sitio/portada-sentado.webp", w: 1400, h: 2100, alt: "Chaqueta de retazos, sentado" },
];

/** Dos filas en escritorio: las cinco primeras y las seis siguientes. */
export const NOCHE: Foto[] = [
  f("noche-gente", 1800, 1200, "El público frente a la tarima"),
  f("noche-dj", 1120, 1400, "Cabina de DJ en la noche de lanzamiento"),
  f("noche-neon", 787, 1400, "DJ junto al neón"),
  f("noche-pista", 1400, 933, "La pista bajo luces rojas"),
  f("noche-bn", 1120, 1400, "Artista en blanco y negro"),
  f("noche-cabina", 1120, 1400, "Artista en tarima con luz azul"),
  f("noche-crew", 1080, 1350, "El público de Cromo"),
  f("noche-tarima", 576, 1024, "Tarima con pantallas"),
  f("noche-mic", 1120, 1400, "Presentación en vivo"),
  f("noche-deck", 1080, 1350, "DJ en la cabina con fondo de selva"),
  f("noche-bn2", 1120, 1400, "Artista con micrófono en blanco y negro"),
];
export const NOCHE_FILA_1 = 5;

export const CLIPS = [
  { src: "/cromo/clips/taller-jean.mp4", poster: "/cromo/clips/taller-jean.jpg", alt: "Detalle de un jean bordado en el taller" },
  { src: "/cromo/clips/patchwork.mp4", poster: "/cromo/clips/patchwork.jpg", alt: "Pantalón de patchwork de mezclilla" },
  { src: "/cromo/clips/sesion-rojo.mp4", poster: "/cromo/clips/sesion-rojo.jpg", alt: "Sesión de fotos con chaqueta roja" },
  { src: "/cromo/clips/sesion-sofa.mp4", poster: "/cromo/clips/sesion-sofa.jpg", alt: "Sesión de fotos en el sofá rojo" },
  { src: "/cromo/clips/set-verde.mp4", poster: "/cromo/clips/set-verde.jpg", alt: "Set de grabación con luz verde" },
  { src: "/cromo/clips/luz-roja.mp4", poster: "/cromo/clips/luz-roja.jpg", alt: "Retrato con luz roja" },
];

export const ALIADOS = [
  { src: "/cromo/aliados/safari-disco.webp", nombre: "Safari Disco Club" },
  { src: "/cromo/aliados/never-die.webp", nombre: "Never Die" },
  { src: "/cromo/aliados/beat-hall.webp", nombre: "Beat Hall Colectivo" },
];
