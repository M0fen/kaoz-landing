"use client";

let ctx: AudioContext | null = null;

/** "Trrr" de máquina de coser + un toque metálico. Sin archivos de audio. */
export function sonarPuntada(volumen = 0.5, golpes = 12) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t0 = ctx.currentTime + 0.02;
    const salida = ctx.createGain();
    salida.gain.value = volumen;
    salida.connect(ctx.destination);

    // ruido corto filtrado, golpes a 22 por segundo = la aguja
    const muestras = Math.floor(ctx.sampleRate * 0.02);
    const ruido = ctx.createBuffer(1, muestras, ctx.sampleRate);
    const canal = ruido.getChannelData(0);
    for (let i = 0; i < muestras; i++) canal[i] = (Math.random() * 2 - 1) * (1 - i / muestras);
    for (let n = 0; n < golpes; n++) {
      const src = ctx.createBufferSource();
      src.buffer = ruido;
      const filtro = ctx.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.value = 2400 + (n % 2) * 600;
      filtro.Q.value = 6;
      const g = ctx.createGain();
      g.gain.value = 0.55;
      src.connect(filtro).connect(g).connect(salida);
      src.start(t0 + n / 22);
    }

    // toque de cromo al final
    const tono = ctx.createOscillator();
    const g = ctx.createGain();
    tono.type = "sine";
    tono.frequency.value = 1760;
    const fin = t0 + golpes / 22 + 0.05;
    g.gain.setValueAtTime(0.0001, fin);
    g.gain.exponentialRampToValueAtTime(0.22, fin + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, fin + 0.6);
    tono.connect(g).connect(salida);
    tono.start(fin);
    tono.stop(fin + 0.65);
  } catch {
    /* sin audio */
  }
}
