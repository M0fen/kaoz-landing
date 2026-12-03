"use client";

import { useActionState } from "react";
import { entrar } from "./acciones";

export function Entrar() {
  const [estado, accion, enviando] = useActionState(entrar, undefined);
  return (
    <main className="mx-auto flex min-h-[100svh] max-w-md flex-col justify-center px-5 py-16">
      <h1 className="gotica text-7xl">Panel</h1>
      <p className="mt-4 text-humo">Doble Eme</p>
      <form action={accion} className="mt-10">
        <label htmlFor="clave" className="block text-[15px] font-semibold">
          Contraseña
        </label>
        <input
          id="clave"
          name="clave"
          type="password"
          autoComplete="current-password"
          required
          className="campo mt-2"
          aria-describedby={estado?.error ? "error-clave" : undefined}
        />
        {estado?.error && (
          <p id="error-clave" className="mt-3 text-[15px] text-rojo" role="alert">
            {estado.error}
          </p>
        )}
        <button type="submit" disabled={enviando} className="boton-claro mt-6 w-full disabled:opacity-60">
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
