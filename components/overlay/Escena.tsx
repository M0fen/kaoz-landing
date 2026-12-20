"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { KICK, REDES, type EscenaSlug } from "@/lib/config";
import type { Mensaje } from "@/lib/tipos";
import { LogoCromo } from "@/components/marca/Marca";
import { leerApoyos, useKickEnVivo } from "./useKickEnVivo";
import { Alertas, Chat, Cuenta, Tarjeta, type DatosTarjeta, type PiezaPantalla, type Turno } from "./Piezas";

const ALERTA_CENTRO_MESA: CSSProperties = { left: 340, top: 88 };
const retardo = (ms: number) => ({ ["--d" as string]: `${ms}ms` }) as CSSProperties;
const tejido = (ms: number) => ({ ["--retardo" as string]: `calc(var(--base) + ${ms}ms)` }) as CSSProperties;

/** Lo que el overlay lee del panel. */
type Pantalla = { id: string; tipo: "redes" | "encargos" | "horario" | "pieza" | "mensaje"; pieza?: number; texto?: string; hasta: string };
type DatosPanel = { tema: string; pantalla: Pantalla | null; piezas: PiezaPantalla[]; horario: Turno[]; encargos: string };
const VACIO: DatosPanel = { tema: "", pantalla: null, piezas: [], horario: [], encargos: "" };

/** Comandos del chat que muestran una tarjeta en pantalla. */
const COMANDOS: Record<string, DatosTarjeta["tipo"]> = {
  redes: "redes",
  ig: "redes",
  instagram: "redes",
  encargo: "encargos",
  encargos: "encargos",
  medida: "encargos",
  piezas: "pieza",
  pieza: "pieza",
  tienda: "pieza",
  horario: "horario",
};
const comandoDe = (m: Mensaje) => {
  const primera = m.partes[0];
  if (!primera || primera.t !== "texto") return null;
  const r = /^\s*!(\p{L}+)/u.exec(primera.v);
  return r ? (COMANDOS[r[1].toLowerCase()] ?? null) : null;
};

export default function Escena({ escena }: { escena: EscenaSlug }) {
  const p = useSearchParams();
  const demo = p.get("demo") === "1";
  const unaCamara = p.get("camaras") === "1";
  const opciones = {
    clave: p.get("k") ?? "",
    tema: p.get("tema") ?? "",
    chat: p.get("chat"),
    alertas: p.get("alertas") !== "0",
    sonido: p.get("sonido") !== "0",
    minutos: Number(p.get("min") ?? 5) || 5,
    hasta: p.get("hasta") ?? undefined,
  };
  const { mensajes, cola, quitarAlerta, vaciarCola } = useKickEnVivo({
    demo,
    clave: opciones.clave,
    debug: p.get("debug") === "1",
    sb: p.get("sb") ?? "127.0.0.1:8080",
    sbClave: p.get("sbclave") ?? "",
  });

  // OBS avisa cuando la fuente sale o vuelve al aire. Fuera del aire no se dibuja nada (cero carga);
  // al volver, la escena entra de nuevo, medio segundo después para que la transición no la tape.
  const [despierta, setDespierta] = useState(true);
  const [vuelta, setVuelta] = useState(0);
  const [base, setBase] = useState(0);
  useEffect(() => {
    const alCambiar = (e: Event) => {
      const visible = Boolean((e as CustomEvent<{ visible: boolean }>).detail?.visible);
      vaciarCola();
      setDespierta(visible);
      if (visible) {
        setBase(500);
        setVuelta((v) => v + 1);
      }
    };
    window.addEventListener("obsSourceVisibleChanged", alCambiar);
    return () => window.removeEventListener("obsSourceVisibleChanged", alCambiar);
  }, [vaciarCola]);

  // Datos del panel (tema, piezas, tarjeta enviada desde el panel), cada 8 s mientras está al aire
  const [datos, setDatos] = useState<DatosPanel>(VACIO);
  useEffect(() => {
    if (demo || !despierta) return;
    const leer = () =>
      fetch("/api/contenido")
        .then((r) => r.json())
        .then((d: Partial<DatosPanel>) => setDatos({ ...VACIO, ...d }))
        .catch(() => {});
    leer();
    const t = setInterval(leer, 8000);
    return () => clearInterval(t);
  }, [demo, despierta]);
  const piezas = demo ? PIEZAS_DEMO : datos.piezas;
  const tema = opciones.tema || datos.tema;

  // Tarjeta en pantalla: la pide el chat (!redes, !encargo, !piezas, !horario) o el panel
  const [tarjeta, setTarjeta] = useState<{ datos: DatosTarjeta; hasta: number; n: number } | null>(null);
  const usados = useRef(new Map<string, number>());
  const vistos = useRef(new Set<string>());
  const turnoPieza = useRef(0);
  const armar = (tipo: DatosTarjeta["tipo"], extra?: { pieza?: number; texto?: string }): DatosTarjeta | null => {
    if (tipo === "redes") return { tipo };
    if (tipo === "encargos") return { tipo, texto: datos.encargos || "Diseño y confección por encargo." };
    if (tipo === "horario") return datos.horario.length ? { tipo, turnos: datos.horario } : null;
    if (tipo === "mensaje") return extra?.texto ? { tipo, texto: extra.texto } : null;
    const disponibles = piezas.filter((x) => !x.agotada);
    const lista = disponibles.length ? disponibles : piezas;
    if (!lista.length) return null;
    const elegida = extra?.pieza !== undefined ? piezas[extra.pieza] : lista[turnoPieza.current++ % lista.length];
    return elegida ? { tipo: "pieza", pieza: elegida } : null;
  };
  const mostrar = (d: DatosTarjeta | null, ms: number) => {
    if (d) setTarjeta((t) => ({ datos: d, hasta: Date.now() + ms, n: (t?.n ?? 0) + 1 }));
  };

  useEffect(() => {
    const ultimo = mensajes.at(-1);
    if (!ultimo || vistos.current.has(ultimo.id)) return;
    vistos.current.add(ultimo.id);
    const tipo = comandoDe(ultimo);
    if (!tipo || !despierta) return;
    const ahora = Date.now();
    if ((usados.current.get(tipo) ?? 0) > ahora - 30_000) return;
    if (tarjeta && tarjeta.hasta > ahora) return;
    usados.current.set(tipo, ahora);
    mostrar(armar(tipo), 9000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mensajes]);

  useEffect(() => {
    const pedido = datos.pantalla;
    if (!pedido || !despierta || vistos.current.has(pedido.id)) return;
    const resto = Date.parse(pedido.hasta) - Date.now();
    if (!(resto > 1500)) return;
    vistos.current.add(pedido.id);
    mostrar(armar(pedido.tipo, { pieza: pedido.pieza, texto: pedido.texto }), Math.min(resto, 20_000));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos.pantalla, despierta]);

  useEffect(() => {
    if (!tarjeta) return;
    const t = setTimeout(() => setTarjeta(null), Math.max(0, tarjeta.hasta - Date.now()));
    return () => clearTimeout(t);
  }, [tarjeta]);

  const chat = mensajes.filter((m) => !comandoDe(m));
  const enPantalla = tarjeta ? (
    <Tarjeta
      key={tarjeta.n}
      datos={tarjeta.datos}
      style={
        escena === "partida"
          ? { left: 32, top: 96, width: 600 }
          : escena === "taller" || escena === "probador"
            ? { left: 80, top: 560, width: 640 }
            : { left: 900, bottom: 64, width: 640 }
      }
    />
  ) : null;

  const alertas = opciones.alertas ? (
    <Alertas
      cola={cola}
      quitar={quitarAlerta}
      sonido={opciones.sonido}
      style={
        escena === "partida" || escena === "alertas"
          ? { left: 580, top: 40 }
          : escena === "taller" || escena === "probador"
            ? ALERTA_CENTRO_MESA
            : { left: 48, top: 48 }
      }
    />
  ) : null;

  if (escena === "chat") {
    return (
      <div className="chat-suelto">
        <Chat mensajes={chat} max={12} />
      </div>
    );
  }
  if (!despierta) return <main className="lienzo" />;
  if (escena === "alertas") return <main className="lienzo">{alertas}</main>;

  return (
    <main className="lienzo" key={vuelta} style={{ ["--base" as string]: `${base}ms` } as CSSProperties}>
      {escena === "taller" && <Taller tema={tema || "Diseño y confección"} mensajes={chat} unaCamara={unaCamara} />}
      {escena === "probador" && <Probador tema={tema || "Charla"} mensajes={chat} />}
      {escena === "partida" && <Partida tema={tema} mensajes={chat} chat={opciones.chat !== "0"} />}
      {escena === "enhebrando" && (
        <Enhebrando tema={tema} mensajes={chat} chat={opciones.chat !== "0"} minutos={opciones.minutos} hasta={opciones.hasta} />
      )}
      {escena === "cambio-de-hilo" && (
        <CambioDeHilo mensajes={chat} chat={opciones.chat !== "0"} piezas={piezas} horario={datos.horario} encargos={datos.encargos} />
      )}
      {escena === "remate" && <Remate mensajes={chat} chat={opciones.chat === "1"} />}
      {enPantalla}
      {alertas}
    </main>
  );
}

type ConChat = { mensajes: Mensaje[] };

/** Marco de cámara: se cose alrededor de la cámara al entrar; la cámara va justo debajo en OBS. */
function Marco({ x, y, w, h, d = 0 }: { x: number; y: number; w: number; h: number; d?: number }) {
  const m = 6;
  return (
    <svg className="marco" style={{ left: x - m, top: y - m, width: w + m * 2, height: h + m * 2, ...retardo(d) }} viewBox={`0 0 ${w + m * 2} ${h + m * 2}`} aria-hidden>
      <rect className="marco-linea" x={m - 1} y={m - 1} width={w + 2} height={h + 2} pathLength={1} />
      <path className="marco-muesca" d={`M${m + w / 2 - 9} 0 L${m + w / 2} ${m - 1} L${m + w / 2 + 9} 0 M${m + w / 2 - 9} ${h + m * 2} L${m + w / 2} ${h + m + 1} L${m + w / 2 + 9} ${h + m * 2}`} />
    </svg>
  );
}

function Redes({ d = 0 }: { d?: number }) {
  return (
    <div className="redes e-sube" style={retardo(d)}>
      <span>
        Instagram <b>{REDES.instagram.handle}</b>
      </span>
      <span>
        Kick <b>/{KICK.slug}</b>
      </span>
    </div>
  );
}

/* ── Barra inferior de las escenas con cámara ─────────────────── */
function Barra({ escena, tema }: { escena: string; tema: string }) {
  return (
    <div className="barra">
      <div className="barra-izq">
        <div className="barra-fila">
          <span className="pildora e-pop" style={retardo(700)}>
            En vivo
          </span>
          <span className="e-izq" style={retardo(820)}>
            {escena}
          </span>
        </div>
        <div className="gotico barra-tema tejer" key={tema} style={tejido(900)}>
          {tema}
        </div>
        <Redes d={1250} />
      </div>
      <div className="e-corta" style={retardo(1050)}>
        <LogoCromo ancho={170} prioridad />
      </div>
    </div>
  );
}

function PanelChat({ mensajes, top = 332, alto = 700, max = 10, d = 300 }: ConChat & { top?: number; alto?: number; max?: number; d?: number }) {
  return (
    <div className="panel e-der" style={{ left: 1424, top, width: 448, height: alto, ...retardo(d) }}>
      <div className="franja e-corta" style={retardo(d + 250)} />
      <Chat mensajes={mensajes} max={max} />
    </div>
  );
}

function Taller({ tema, mensajes, unaCamara }: ConChat & { tema: string; unaCamara: boolean }) {
  return (
    <>
      <Marco x={48} y={48} w={1344} h={756} />
      {unaCamara ? (
        <PanelChat mensajes={mensajes} top={48} alto={984} max={14} />
      ) : (
        <>
          <Marco x={1424} y={48} w={448} h={252} d={250} />
          <PanelChat mensajes={mensajes} />
        </>
      )}
      <Barra escena="Taller" tema={tema} />
    </>
  );
}

function Probador({ tema, mensajes }: ConChat & { tema: string }) {
  return (
    <>
      <Marco x={48} y={48} w={1344} h={756} />
      <PanelChat mensajes={mensajes} top={48} alto={984} max={14} />
      <Barra escena="Probador" tema={tema} />
    </>
  );
}

function Partida({ tema, mensajes, chat }: ConChat & { tema: string; chat: boolean }) {
  return (
    <>
      <div className="partida-sello e-izq" style={retardo(200)}>
        <span className="pildora">En vivo</span>
        <span>Partida{tema ? `: ${tema}` : ""}</span>
      </div>
      <Marco x={1440} y={780} w={448} h={252} d={100} />
      {chat && (
        <Chat mensajes={mensajes} variante="flotante" vida={45} max={6} style={{ position: "absolute", left: 32, bottom: 32, width: 440, height: 400 }} />
      )}
    </>
  );
}

/* ── Escenas de pausa: fondo de marca que respira, bloque de texto y chat opcional ─ */
function Pausa({ kv, chat, mensajes, children, ancho = 500, top = 300, extra }: ConChat & { kv: "a" | "b"; chat: boolean; children: ReactNode; ancho?: number; top?: number; extra?: ReactNode }) {
  return (
    <>
      <div className="fondo-mueve">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/marca/kv-${kv}.webp`} alt="" className="fondo-kv" />
      </div>
      <div className="fondo-sombra" />
      <div className="bloque" style={{ left: 900, top, width: chat ? ancho : 900 }}>
        {children}
      </div>
      {extra}
      {chat && <PanelChat mensajes={mensajes} top={48} alto={984} max={14} d={600} />}
      <div className="firma-redes">
        <div className="gotico e-sube" style={{ fontSize: 48, ...retardo(900) }}>
          Doble Eme
        </div>
        <Redes d={1050} />
      </div>
    </>
  );
}

function Enhebrando({ tema, mensajes, chat, minutos, hasta }: ConChat & { tema: string; chat: boolean; minutos: number; hasta?: string }) {
  return (
    <Pausa kv="a" chat={chat} mensajes={mensajes} top={290}>
      <div className="bloque-sobre e-izq" style={retardo(150)}>
        Empezamos en
      </div>
      <div className="e-sube" style={retardo(300)}>
        <Cuenta minutos={minutos} hasta={hasta} />
      </div>
      <div className="gotico tejer" style={{ fontSize: 104, marginTop: 18, ...tejido(550) }}>
        Enhebrando
      </div>
      {tema && (
        <div className="bloque-texto e-sube" style={{ marginTop: 22, ...retardo(900) }}>
          Hoy: {tema}
        </div>
      )}
    </Pausa>
  );
}

const PIEZAS_DEMO: PiezaPantalla[] = [
  { nombre: "Chaqueta amarilla", precio: 380000, nota: "Talla M", agotada: false, foto: { src: "/sitio/prenda-chaqueta-amarilla.webp" } },
  { nombre: "Conjunto rojo", precio: 450000, nota: "A la medida", agotada: false, foto: { src: "/sitio/prenda-conjunto-rojo.webp" } },
];

function CambioDeHilo({ mensajes, chat, piezas, horario, encargos }: ConChat & { chat: boolean; piezas: PiezaPantalla[]; horario: Turno[]; encargos: string }) {
  const rueda: DatosTarjeta[] = [
    { tipo: "redes" },
    ...piezas.filter((x) => !x.agotada).slice(0, 4).map((pieza) => ({ tipo: "pieza" as const, pieza })),
    ...(encargos ? [{ tipo: "encargos" as const, texto: encargos }] : []),
    ...(horario.length ? [{ tipo: "horario" as const, turnos: horario }] : []),
  ];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => x + 1), 8000);
    return () => clearInterval(t);
  }, []);
  const actual = rueda[i % rueda.length];
  const ancho = chat ? 500 : 640;
  return (
    <Pausa
      kv="b"
      chat={chat}
      mensajes={mensajes}
      top={250}
      extra={
        <div className="pausa-rueda e-sube" style={{ left: 900, top: 700, width: ancho, ...retardo(1100) }}>
          <div className="hilo-pausa">
            <i key={i} />
          </div>
          <Tarjeta key={i} datos={actual} style={{ position: "relative", width: ancho }} />
        </div>
      }
    >
      <div className="bloque-sobre e-izq" style={retardo(150)}>
        Pausa
      </div>
      <div className="gotico tejer" style={{ fontSize: 132, marginTop: 20, ...tejido(300) }}>
        Cambio
        <br />
        de hilo
      </div>
      <div className="bloque-texto e-sube" style={{ marginTop: 26, ...retardo(800) }}>
        Ya volvemos.
      </div>
    </Pausa>
  );
}

function Remate({ mensajes, chat }: ConChat & { chat: boolean }) {
  const [apoyos, setApoyos] = useState<ReturnType<typeof leerApoyos>>([]);
  useEffect(() => {
    const leer = () => setApoyos(leerApoyos());
    leer();
    const t = setInterval(leer, 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <Pausa kv="a" chat={chat} mensajes={mensajes} top={230}>
      <div className="bloque-sobre e-izq" style={retardo(150)}>
        Fin del directo
      </div>
      <div className="gotico tejer" style={{ fontSize: 176, marginTop: 16, ...tejido(300) }}>
        Remate
      </div>
      <div className="bloque-texto e-sube" style={{ marginTop: 26, ...retardo(800) }}>
        Gracias por estar en el taller.
      </div>
      {apoyos.length > 0 && (
        <div style={{ marginTop: 36 }}>
          <div className="e-sube" style={{ fontSize: 17, color: "var(--color-humo)", ...retardo(1000) }}>
            Hoy cosieron con nosotros
          </div>
          <div className="apoyos">
            {apoyos.slice(0, 10).map((a, i) => (
              <span key={a.usuario} className="e-sube" style={retardo(1150 + i * 120)}>
                {a.usuario}
              </span>
            ))}
          </div>
        </div>
      )}
    </Pausa>
  );
}
