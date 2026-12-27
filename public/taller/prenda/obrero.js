// Quita el fondo de una foto en el propio aparato: carga el modelo una vez y devuelve cuánto es prenda en cada punto.
// Va aparte del resto del sitio para no pesarle a nadie que no lo use, y en su propio hilo para no trabar la pantalla.
let sesion = null;
const LADO = 320, MEDIA = [0.485, 0.456, 0.406], DESVIO = [0.229, 0.224, 0.225];

async function abrir() {
  const ort = await import("./ort.wasm.bundle.min.mjs");
  ort.env.wasm.numThreads = 1;
  // Solo el .wasm va aparte: con una carpeta entera saldría a buscar también el .mjs, que ya viene dentro del paquete
  ort.env.wasm.wasmPaths = { wasm: new URL("./ort-wasm-simd-threaded.wasm", self.location.href).href };
  ort.env.logLevel = "error";
  const r = await fetch(new URL("./u2netp.onnx", self.location.href));
  if (!r.ok) throw new Error("sin modelo");
  const s = await ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ["wasm"], graphOptimizationLevel: "all", logSeverityLevel: 3 });
  return { ort, s };
}

self.onmessage = async ({ data }) => {
  try {
    sesion ??= abrir();
    const { ort, s } = await sesion;
    if (!data.foto) return self.postMessage({ id: data.id, listo: true });
    const d = data.foto, n = LADO * LADO, x = new Float32Array(n * 3);
    let tope = 1;
    for (let i = 0; i < d.length; i += 4) tope = Math.max(tope, d[i], d[i + 1], d[i + 2]);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (d[i * 4 + c] / tope - MEDIA[c]) / DESVIO[c];
    const sal = s.outputNames[0], r = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, LADO, LADO]) }, [sal]), y = Float32Array.from(r[sal].data);
    let a = Infinity, b = -Infinity;
    for (const v of y) { if (v < a) a = v; if (v > b) b = v; }
    for (let i = 0; i < y.length; i++) y[i] = (y[i] - a) / (b - a || 1);
    self.postMessage({ id: data.id, campo: y }, [y.buffer]);
  } catch (e) {
    sesion = null;
    self.postMessage({ id: data.id, error: String(e?.message ?? e) });
  }
};
