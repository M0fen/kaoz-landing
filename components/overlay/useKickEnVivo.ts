"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { conectarKick, type EstadoSocket } from "@/lib/kick-socket";
import { socketDisponible } from "@/lib/config";
import { escucharKickOficial, realtimeDisponible } from "@/lib/realtime";
import { partir, type Alerta, type Mensaje, type TipoAlerta } from "@/lib/tipos";

const CLAVE_APOYOS = "doble-eme:apoyos";

type Apoyo = { usuario: string; tipo: TipoAlerta; ts: number };

function guardarApoyo(a: Alerta) {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_APOYOS) ?? "[]") as Apoyo[];
    lista.push({ usuario: a.usuario, tipo: a.tipo, ts: a.ts });
    localStorage.setItem(CLAVE_APOYOS, JSON.stringify(lista.slice(-40)));
  } catch {
    /* sin almacenamiento */
  }
}

/** Seguidores, suscripciones y regalos de las últimas horas (para REMATE). */
export function leerApoyos(horas = 12): Apoyo[] {
  try {
    const limite = Date.now() - horas * 3_600_000;
    const lista = (JSON.parse(localStorage.getItem(CLAVE_APOYOS) ?? "[]") as Apoyo[]).filter((x) => x.ts > limite);
    const unicos = new Map<string, Apoyo>();
    for (const a of lista) unicos.set(a.usuario, a);
    return [...unicos.values()].reverse();
  } catch {
    return [];
  }
}

type Opciones = { demo?: boolean; clave?: string; debug?: boolean; maxMensajes?: number };

export function useKickEnVivo({ demo = false, clave = "", debug = false, maxMensajes = 14 }: Opciones) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [cola, setCola] = useState<Alerta[]>([]);
  const [estado, setEstado] = useState<EstadoSocket>("conectando");
  const vistos = useRef(new Set<string>());

  const agregarMensaje = useCallback(
    (m: Mensaje) => setMensajes((lista) => [...lista, m].slice(-maxMensajes)),
    [maxMensajes],
  );
  const agregarAlerta = useCallback((a: Alerta) => {
    if (vistos.current.has(a.id)) return;
    vistos.current.add(a.id);
    guardarApoyo(a);
    setCola((c) => [...c, a].slice(-20));
  }, []);
  const quitarAlerta = useCallback((id: string) => setCola((c) => c.filter((a) => a.id !== id)), []);

  useEffect(() => {
    if (demo) return iniciarDemo(agregarMensaje, agregarAlerta, setEstado);

    const oficial = Boolean(clave) && realtimeDisponible();
    // Respaldo no oficial: solo si hay llave del socket y no está la API oficial
    const cerrarSocket =
      !oficial && socketDisponible()
        ? conectarKick({
            onMensaje: agregarMensaje,
            onBorrado: (id) => setMensajes((lista) => lista.filter((m) => m.id !== id)),
            onAlerta: agregarAlerta,
            onEstado: setEstado,
            debug,
          })
        : null;

    let activo = true;
    let cerrarOficial: (() => void) | null = null;
    if (oficial) {
      escucharKickOficial(clave, agregarAlerta, agregarMensaje).then((cerrar) => {
        if (activo) cerrarOficial = cerrar;
        else cerrar?.();
      });
    } else if (debug) {
      console.info("[overlay] sin API oficial: agrega ?k=CLAVE y configura Supabase (ver README)");
    }
    return () => {
      activo = false;
      cerrarSocket?.();
      cerrarOficial?.();
    };
  }, [demo, clave, debug, agregarMensaje, agregarAlerta]);

  return { mensajes, cola, quitarAlerta, estado };
}

/* ── Modo demo (?demo=1): mensajes y alertas falsas para ubicar todo en OBS ── */
const USUARIOS = ["la_costurera", "hilo_rojo", "pereira_viva", "patronaje", "M0fen", "kaoz_fan", "tijera_fina", "aguja23"];
const TEXTOS = [
  "qué chimba esa tela 🔥",
  "¿ese patrón lo vas a vender?",
  "llegué tarde, qué me perdí",
  "el corte al bies quedó perfecto",
  "saludos desde Medellín",
  "quiero la chaqueta amarilla de Cromo",
  "¿qué máquina usas?",
  "esa costura en zigzag 👌",
];
const ALERTAS_DEMO: Omit<Alerta, "id" | "ts">[] = [
  { tipo: "seguidor", usuario: "hilo_rojo" },
  { tipo: "suscripcion", usuario: "patronaje", meses: 1 },
  { tipo: "regalo", usuario: "pereira_viva", cantidad: 5 },
  { tipo: "kicks", usuario: "tijera_fina", cantidad: 500, mensaje: "para más tela" },
  { tipo: "renovacion", usuario: "aguja23", meses: 6 },
  { tipo: "host", usuario: "M0fen", cantidad: 23 },
];

function iniciarDemo(
  onMensaje: (m: Mensaje) => void,
  onAlerta: (a: Alerta) => void,
  onEstado: (e: EstadoSocket) => void,
) {
  onEstado("conectado");
  let i = 0;
  let j = 0;
  const colores = ["#e8e8e6", "#ff5c5c", "#c9ccd2", "#9fd7ff", "#ffd166"];
  const m = setInterval(() => {
    const k = i++;
    onMensaje({
      id: `demo-m-${k}`,
      usuario: USUARIOS[k % USUARIOS.length],
      color: colores[k % colores.length],
      insignias: k % 3 === 0 ? ["subscriber"] : [],
      partes: partir(TEXTOS[k % TEXTOS.length]),
      ts: Date.now(),
    });
  }, 1700);
  const a = setInterval(() => {
    const k = j++;
    onAlerta({ ...ALERTAS_DEMO[k % ALERTAS_DEMO.length], id: `demo-a-${k}`, ts: Date.now() });
  }, 9000);
  const primera = setTimeout(() => onAlerta({ ...ALERTAS_DEMO[0], id: "demo-a-inicio", ts: Date.now() }), 1200);
  return () => {
    clearInterval(m);
    clearInterval(a);
    clearTimeout(primera);
  };
}
