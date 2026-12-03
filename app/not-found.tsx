import Link from "next/link";

export default function NoEncontrada() {
  return (
    <main className="flex min-h-[100svh] flex-col items-start justify-end px-5 pb-12 md:px-10 md:pb-16">
      <p className="text-humo">Error 404</p>
      <h1 className="gotica mt-4 text-[21vw] leading-[0.8] md:text-[13vw]">Se soltó el hilo</h1>
      <p className="mt-8 max-w-[36ch] text-lg">Esta página no existe o cambió de lugar.</p>
      <Link href="/" className="boton-claro mt-8">
        Volver al inicio
      </Link>
    </main>
  );
}
