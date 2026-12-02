export type Parte = { t: "texto"; v: string } | { t: "emote"; id: string; nombre: string; url?: string };

export type Mensaje = {
  id: string;
  usuario: string;
  color?: string;
  insignias: string[];
  partes: Parte[];
  ts: number;
};

export type TipoAlerta = "seguidor" | "suscripcion" | "renovacion" | "regalo" | "kicks" | "host";

export type Alerta = {
  id: string;
  tipo: TipoAlerta;
  usuario: string;
  cantidad?: number;
  meses?: number;
  mensaje?: string;
  ts: number;
};

const RE_EMOTE = /\[emote:(\d+):([^\]]+)\]/g;

/** Separa el texto de Kick en texto y emotes ([emote:ID:NOMBRE]). */
export function partir(contenido: string): Parte[] {
  const partes: Parte[] = [];
  let ultimo = 0;
  for (const m of contenido.matchAll(RE_EMOTE)) {
    const i = m.index ?? 0;
    if (i > ultimo) partes.push({ t: "texto", v: contenido.slice(ultimo, i) });
    partes.push({ t: "emote", id: m[1], nombre: m[2] });
    ultimo = i + m[0].length;
  }
  if (ultimo < contenido.length) partes.push({ t: "texto", v: contenido.slice(ultimo) });
  return partes;
}

/** Texto de cada alerta, con palabras de taller. */
export function textoAlerta(a: Alerta): { titulo: string; linea: string } {
  switch (a.tipo) {
    case "seguidor":
      return { titulo: "Nueva puntada", linea: `${a.usuario} ahora sigue el taller` };
    case "suscripcion":
      return { titulo: "Se unió al taller", linea: `${a.usuario} se suscribió` };
    case "renovacion":
      return { titulo: "Sigue cosiendo", linea: `${a.usuario} · ${a.meses ?? 1} ${a.meses === 1 ? "mes" : "meses"} suscrito` };
    case "regalo":
      return {
        titulo: "Regalo de hilo",
        linea: `${a.usuario} regaló ${a.cantidad ?? 1} ${a.cantidad === 1 ? "suscripción" : "suscripciones"}`,
      };
    case "kicks":
      return { titulo: "KICKs", linea: `${a.usuario} envió ${a.cantidad ?? ""} KICKs`.replace("  ", " ") };
    case "host":
      return { titulo: "Visita al taller", linea: `${a.usuario} llegó con ${a.cantidad ?? 0} personas` };
  }
}
