"use client";

import { useState } from "react";
import { REDES } from "@/lib/config";

const PRENDAS = ["Chaqueta", "Pantalón", "Camiseta", "Conjunto", "Pasamontañas", "Otra prenda"];

/** Formulario de encargo: arma el mensaje y abre WhatsApp. No guarda nada en la página. */
export function FormularioEncargo({ saludo }: { saludo: string }) {
  const [prenda, setPrenda] = useState(PRENDAS[0]);
  const [idea, setIdea] = useState("");
  const [fecha, setFecha] = useState("");
  const [nombre, setNombre] = useState("");

  const mensaje = [
    saludo,
    "",
    `Prenda: ${prenda}`,
    idea.trim() ? `Idea: ${idea.trim()}` : null,
    fecha.trim() ? `Para cuándo: ${fecha.trim()}` : null,
    nombre.trim() ? `Soy ${nombre.trim()}.` : null,
  ]
    .filter((l): l is string => l !== null)
    .join("\n");

  return (
    <form
      className="mt-10 max-w-xl space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        window.open(REDES.whatsapp.url(mensaje), "_blank", "noopener,noreferrer");
      }}
    >
      <div>
        <label htmlFor="enc-prenda" className="block text-[15px] font-semibold">
          Qué prenda quieres
        </label>
        <select id="enc-prenda" className="campo mt-2" value={prenda} onChange={(e) => setPrenda(e.target.value)}>
          {PRENDAS.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="enc-idea" className="block text-[15px] font-semibold">
          Cuéntame la idea
        </label>
        <textarea
          id="enc-idea"
          className="campo mt-2"
          rows={3}
          maxLength={500}
          required
          placeholder="Colores, telas, referencias, tu talla"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="enc-fecha" className="block text-[15px] font-semibold">
            Para cuándo la necesitas
          </label>
          <input id="enc-fecha" className="campo mt-2" maxLength={60} placeholder="Opcional" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </div>
        <div>
          <label htmlFor="enc-nombre" className="block text-[15px] font-semibold">
            Tu nombre
          </label>
          <input id="enc-nombre" className="campo mt-2" maxLength={60} autoComplete="given-name" placeholder="Opcional" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>
      </div>
      <button type="submit" className="boton-claro cursor-pointer">
        Enviar por WhatsApp
      </button>
      <p className="text-sm text-humo">Se abre WhatsApp con tu mensaje listo. Tú lo envías.</p>
    </form>
  );
}
