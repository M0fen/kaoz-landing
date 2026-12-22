"use client";

import { useEffect, useRef } from "react";
import type * as TRES from "three";
import type { Pava } from "@/lib/pava/motor";

type Escena = { poner: (h: Pava) => void; cerrar: () => void };

const suave = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

async function montar(caja: HTMLDivElement): Promise<Escena> {
  const T = await import("three");
  const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
  const lienzo = new T.WebGLRenderer({ antialias: true });
  lienzo.setPixelRatio(Math.min(2, window.devicePixelRatio));
  lienzo.setClearColor(0xa9a9a8);
  caja.appendChild(lienzo.domElement);
  const escena = new T.Scene(), camara = new T.PerspectiveCamera(32, 1, 1, 500);
  camara.up.set(0, 0, 1);
  camara.position.set(-52, 66, 14);
  const control = new OrbitControls(camara, lienzo.domElement);
  control.target.set(0, 0, -3);
  control.enablePan = false;
  control.minDistance = 45;
  control.maxDistance = 150;
  control.enableDamping = true;
  escena.add(new T.HemisphereLight(0xffffff, 0x77777a, 1.5));
  const sol = new T.DirectionalLight(0xffffff, 2.2);
  sol.position.set(-40, 60, 80);
  const contra = new T.DirectionalLight(0xffffff, 1.1);
  contra.position.set(50, -40, 30);
  escena.add(sol, contra);

  // Maniquí
  const yeso = new T.MeshStandardMaterial({ color: 0xd2d1cd, roughness: 0.75 });
  const maniqui = new T.Group();
  const bola = (rx: number, ry: number, rz: number, x: number, y: number, z: number) => { const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), yeso); m.scale.set(rx, ry, rz); m.position.set(x, y, z); maniqui.add(m); return m; };
  const craneo = bola(7.6, 9.3, 9.2, 0, -0.3, -1.4);
  bola(6.2, 6.6, 8.2, 0, 2.4, -8.4);
  bola(1.1, 1.5, 2.2, 0, 9.4, -7.2);
  const cuello = new T.Mesh(new T.CylinderGeometry(5.3, 6, 18, 40), yeso);
  cuello.rotation.x = Math.PI / 2;
  cuello.position.set(0, -2.6, -19);
  maniqui.add(cuello);
  escena.add(maniqui);

  const dril = new T.MeshStandardMaterial({ color: 0x1b1b1e, roughness: 0.82, side: T.DoubleSide });
  const arriba = new T.MeshStandardMaterial({ color: 0x1b1b1e, roughness: 0.82, side: T.FrontSide });
  const lona = new T.MeshStandardMaterial({ color: 0xb3141a, roughness: 0.85, side: T.BackSide });
  const hilo = new T.LineBasicMaterial({ color: 0x55555a }), rojo = new T.LineBasicMaterial({ color: 0xd0181f });
  const pava = new T.Group();
  escena.add(pava);

  const malla = (nt: number, nr: number, f: (i: number, j: number) => number[]) => {
    const pos = new Float32Array((nt + 1) * (nr + 1) * 3), idx: number[] = [];
    for (let i = 0; i <= nt; i++) for (let j = 0; j <= nr; j++) pos.set(f(i, j), (i * (nr + 1) + j) * 3);
    for (let i = 0; i < nt; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j, b = a + nr + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const linea = (pts: number[][], m: TRES.LineBasicMaterial) => new T.Line(new T.BufferGeometry().setFromPoints(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), m);

  const poner = (H: Pava) => {
    for (const o of [...pava.children]) { pava.remove(o); (o as TRES.Mesh).geometry?.dispose(); }
    const { P } = H, sube = (u: number) => 0.34 * suave((u - (H.fin - P.traslape - 7)) / 6.5);
    const sa = Math.sin((P.caida * Math.PI) / 180), ca = Math.cos((P.caida * Math.PI) / 180);
    const NT = 220, NR = 26;
    const gAla = malla(NT, NR, (i, j) => {
      const t = i / NT, r = j / NR;
      let u = H.ini + t * (H.fin - H.ini), v = 0;
      for (let k = 0; k < 8; k++) { v = r * H.ancho(u); u = H.ini + t * (H.fin - H.ini + (P.avance * v) / H.wFin); }
      return H.ala3(u, v, sube(u));
    });
    // La cara de arriba es la que mira hacia +Z
    const n = gAla.getAttribute("normal");
    if (n.getZ(Math.floor(n.count / 3)) < 0) gAla.setIndex([...(gAla.getIndex()!.array as Uint32Array)].reverse());
    gAla.computeVertexNormals();
    pava.add(new T.Mesh(gAla, arriba), new T.Mesh(gAla, lona));
    const NC = 160, NV = 10;
    pava.add(new T.Mesh(malla(NC, NV, (i, j) => { const q = j / NV, u = H.uc - P.sesgoCopa * q + (H.C * i) / NC; return H.copa3(u, q * H.alto(u)); }), dril));
    pava.add(new T.Mesh(malla(NC, 6, (i, j) => H.plato3(H.uc + (H.C * i) / NC, j / 6)), dril));
    const alza = (u: number, v: number, d: number) => { const p = H.ala3(u, v, sube(u)), nn = H.linea(u).n; return [p[0] + sa * nn[0] * d, p[1] + sa * nn[1] * d, p[2] + ca * d]; };
    pava.add(linea(H.pesp.map(([u, v]) => alza(u, v, 0.06)), hilo));
    const filo: number[][] = [];
    for (let v = 0; v <= H.wFin + 1e-6; v += H.wFin / 30) filo.push(alza(H.filoU(v), v, 0.05));
    for (let u = H.finOut; u >= H.ini; u -= 0.5) filo.push(alza(u, H.ancho(u), 0.05));
    pava.add(linea(filo, rojo));
    const corte: number[][] = [];
    for (let q = 0; q <= 1.001; q += 0.05) { const u = H.uc - P.sesgoCopa * q, p = H.copa3(u, q * H.alto(u)), nn = H.linea(u).n; corte.push([p[0] + nn[0] * 0.06, p[1] + nn[1] * 0.06, p[2]]); }
    pava.add(linea(corte, hilo));
    craneo.scale.set(H.b - 0.45, H.a - 0.45, 9.2);
  };

  const medir = () => { const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return; lienzo.setSize(w, h); camara.aspect = w / h; camara.updateProjectionMatrix(); };
  const ojo = new ResizeObserver(medir);
  ojo.observe(caja);
  medir();
  let vivo = true;
  const cuadro = () => { if (!vivo) return; control.update(); lienzo.render(escena, camara); requestAnimationFrame(cuadro); };
  cuadro();
  return { poner, cerrar: () => { vivo = false; ojo.disconnect(); control.dispose(); lienzo.dispose(); lienzo.domElement.remove(); } };
}

export function Vista3D({ pava }: { pava: Pava }) {
  const caja = useRef<HTMLDivElement>(null), escena = useRef<Escena | null>(null), ultima = useRef(pava);
  useEffect(() => {
    let fuera = false;
    montar(caja.current!).then((e) => { if (fuera) return e.cerrar(); escena.current = e; e.poner(ultima.current); }).catch(() => {});
    return () => { fuera = true; escena.current?.cerrar(); escena.current = null; };
  }, []);
  useEffect(() => { ultima.current = pava; escena.current?.poner(pava); }, [pava]);
  return <div ref={caja} className="aspect-[16/11] w-full lg:aspect-[4/3] touch-none overflow-hidden bg-[#a9a9a8]" role="img" aria-label="Vista 3D de la pava. Se gira arrastrando." />;
}
