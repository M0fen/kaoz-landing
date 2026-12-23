import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { sesionValida } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tutorial del taller" };

type Paso = { id: string; titulo: string; foto?: [string, string]; entrada?: string; pasos: string[]; ojo?: string };

const PASOS: Paso[] = [
  {
    id: "entrar", titulo: "Entrar y dejarlo a la mano", foto: ["inicio", "La portada del taller, con la mesa, las medidas, la pava y los moldes base."],
    entrada: "Todo vive en tu página: no hay nada que instalar.",
    pasos: [
      "Abre el enlace del taller en la tablet o en el computador.",
      "En la tablet, abre el menú del navegador y toca «Agregar a pantalla de inicio». Queda como una app más.",
      "En la portada tienes tres puertas rojas (Mesa de dibujo, Medidas y Pava Desfase), y debajo los moldes base y lo que vayas guardando.",
    ],
  },
  {
    id: "medidas", titulo: "Guardar las medidas de una persona", foto: ["medidas", "Cada persona parte de una talla estándar; solo escribes lo que mediste."],
    pasos: [
      "Entra a «Medidas», escribe el nombre y elige la talla que más se le parece.",
      "Toca «Tomar medidas» y llena solo las que mediste con la cinta. Las que dejes en blanco usan la de esa talla.",
      "Guarda. Esa persona aparece después en cualquier molde base, en «Para quién».",
    ],
  },
  {
    id: "molde", titulo: "Sacar un molde base a la medida", foto: ["molde", "El molde se vuelve a trazar cada vez que cambias una opción."],
    entrada: "Hay 16 moldes: bases de corpiño y pantalón, camisas, buzos, faldas, pantalones y una boina.",
    pasos: [
      "En la portada, toca el molde que necesitas.",
      "En «Para quién» elige una talla o una persona guardada.",
      "Ajusta el margen de costura y las opciones de ajuste y estilo (holguras, largo, tipo de puño, ruedo). El dibujo cambia al instante.",
      "«Descargar en hojas carta» lo saca listo para imprimir en casa; «Para plotter» lo saca en un solo pliego.",
      "«Dibujar encima» lo lleva a la mesa para cambiarlo. «Guardar» lo deja en tu taller con sus opciones.",
    ],
  },
  {
    id: "mesa", titulo: "Moverte por la mesa",
    entrada: "La mesa está a tamaño real: la cuadrícula fina es de 1 cm y la gruesa de 5 cm.",
    pasos: [
      "Con dos dedos mueves y acercas la mesa. Si usas lápiz, tus dedos solo mueven la mesa: la palma no raya.",
      "Un toque corto con dos dedos deshace; con tres dedos, rehace. Arriba también están «Deshacer» y «Rehacer».",
      "«Ver todo» encuadra lo que hay dibujado. «Mano» sirve para arrastrar la mesa con un solo dedo.",
      "La línea de abajo siempre te dice qué hace la herramienta que tienes o cuánto mide lo que elegiste.",
      "Con teclado: Ctrl+Z deshace, Ctrl+Mayús+Z rehace, Supr quita lo elegido y Ctrl+S guarda.",
    ],
  },
  {
    id: "editable", titulo: "Cambiar un molde base", foto: ["editable", "La manga elegida: abajo aparece todo lo que se le puede hacer."],
    pasos: [
      "Con el molde en la mesa, toca «Hacer editable el molde». Cada pieza queda suelta, con su margen y sus marcas.",
      "Toca «Mover» y luego el borde de una pieza. Arrástrala y todo lo suyo va con ella.",
      "Abajo aparecen sus opciones: medidas exactas de ancho y alto, curvar un lado, pinzas, vuelo, tallas, espejo, girar, duplicar y quitar.",
      "Para afinar la forma, arrastra los puntos rojos de la pieza.",
      "Si te arrepientes, «Deshacer» devuelve el molde a como estaba.",
    ],
    ojo: "Si solo quieres rayar encima del molde sin tocarlo, no lo hagas editable: dibuja con el lápiz y usa «Molde tenue» para verlo más suave.",
  },
  {
    id: "pieza", titulo: "Hacer una pieza desde cero", foto: ["pieza", "Una falda: media pieza desdoblada, con dos pinzas, vuelo en el ruedo, hilo y margen de 1 cm."],
    pasos: [
      "Toca «Pieza» y ve tocando esquina por esquina. Cierra tocando el primer punto o con «Cerrar pieza». Para un cuadro exacto usa «Rectángulo» y escribe su ancho y alto.",
      "Activa «Imán» si quieres que los puntos caigan en la cuadrícula de medio centímetro o en extremos ya dibujados.",
      "«Curvar lado»: arrastra un lado hasta donde debe pasar la curva (sisa, escote, cadera).",
      "«Desdoblar»: dibuja solo media pieza, toca el lado del doblez y queda entera.",
      "«Pinza»: elige ancho y largo y toca el borde donde va.",
      "«Dar vuelo»: elige cuánto crece el ruedo y tócalo. El borde de enfrente queda igual.",
      "«Margen de costura»: elige el ancho y sale la línea punteada alrededor.",
      "Remata con «Hilo» (la flecha del hilo de la tela), «Piquete» (toca un borde), «Etiqueta de pieza» y, si quieres, el «Sello MM».",
    ],
    ojo: "Un círculo o un contorno hecho a lápiz se vuelve pieza con «Convertir en pieza». Sin eso no admite pinzas, vuelo ni desdoblar.",
  },
  {
    id: "foto", titulo: "Calcar una foto a tamaño real",
    entrada: "Sirve para copiar una prenda, un molde viejo en papel o un boceto.",
    pasos: [
      "Pon la prenda bien plana, con una cinta métrica o una regla al lado, y tómale la foto desde arriba, derecha.",
      "En la mesa toca «Traer foto» y elige la foto.",
      "Toca «Poner a escala», traza una línea sobre algo que sepas cuánto mide (10 cm de la regla, por ejemplo) y escribe esos centímetros.",
      "Si hace falta, recórtala, enderézala o bájale la transparencia. Después toca «Fijar» para que no se mueva.",
      "Calca encima con «Pieza» o con el lápiz.",
    ],
    ojo: "Entre más de frente esté tomada la foto, más exacto queda el calco. Una foto inclinada deforma las medidas.",
  },
  {
    id: "revisar", titulo: "Revisar antes de cortar",
    pasos: [
      "«Medir»: arrastra entre dos puntos y lee la distancia abajo, sin dibujar nada.",
      "«Casar»: toca los dos bordes que se van a coser juntos. Te dice cuánto mide cada uno y cuánto hay que embeber si no son iguales.",
      "«Tallas»: en una pieza elegida, escoge cuántas tallas más grandes y más pequeñas, cuánto crece cada una y qué punto queda fijo. Salen punteadas alrededor.",
    ],
  },
  {
    id: "biblioteca", titulo: "Tu biblioteca de piezas",
    pasos: [
      "Elige una pieza que uses seguido (un cuello, un bolsillo, un puño) y toca «A mi biblioteca». Ponle nombre.",
      "En cualquier otro dibujo, toca «Mi biblioteca» y luego el nombre: la pieza aparece en el centro, con sus marcas.",
    ],
  },
  {
    id: "corte", titulo: "Saber cuánta tela comprar", foto: ["corte", "El plano acomoda las piezas y calcula los metros y el costo."],
    pasos: [
      "Toca «Plano de corte». La mesa separa las piezas sola.",
      "Escribe el ancho de la tela y marca si va doblada, si tiene dirección (pelo o estampado de un solo sentido) y cuánta separación quieres.",
      "Pon cuántas necesitas de cada pieza. Marca «va al doblez» en las medias piezas y «hilo atravesado» en las que vengan giradas.",
      "Arriba lees cuánta tela comprar, ya con 5 % de más. Si escribes el precio del metro, también el costo.",
      "Si ves un acomodo mejor, arrastra, gira o voltea las piezas a tu gusto. Las que se pisan se ponen rojas.",
      "«PDF del plano» sirve para llevarlo al cortar; «Tamaño real (plotter)» lo imprime 1:1 para cortar encima.",
    ],
    ojo: "El acomodo automático es bueno, pero un ojo con experiencia puede ahorrar un poco más. Úsalo para comprar, no como límite.",
  },
  {
    id: "ficha", titulo: "La ficha técnica y el precio", foto: ["ficha", "Materiales, mano de obra y ganancia: la ficha saca el costo y el precio."],
    pasos: [
      "Toca «Ficha técnica». Llena referencia, talla, descripción y los pasos de confección.",
      "En materiales pon cada insumo con su cantidad y su precio. Agrega los que necesites.",
      "Escribe la mano de obra, otros costos y el porcentaje de ganancia. Abajo ves el costo de la prenda y el precio sugerido.",
      "Puedes poner una foto de la prenda. El dibujo del molde entra solo.",
      "«Descargar PDF» saca la ficha con tu logo. La ficha se guarda junto con el dibujo.",
    ],
  },
  {
    id: "guardar", titulo: "Guardar, imprimir y compartir", foto: ["exportar", "Las cuatro formas de sacar tu trabajo."],
    pasos: [
      "Ponle nombre arriba y toca «Guardar». El botón dice «Guardado» cuando no hay nada pendiente. Lo guardado aparece en la portada, desde cualquier dispositivo.",
      "«Exportar» → «PDF en hojas carta»: imprime al 100 %, sin «ajustar a la página». Mide el cuadro de prueba de la primera hoja: debe dar 5 cm.",
      "Recorta cada hoja por el marco y pégala con su vecina casando las letras del borde. La primera hoja trae el mapa.",
      "«PDF para plotter» sale en un solo pliego. «Imagen PNG» sirve para mandar por WhatsApp. «Vector SVG» abre a escala en Illustrator.",
    ],
  },
  {
    id: "rescate", titulo: "Si algo sale mal",
    pasos: [
      "Casi todo se arregla con «Deshacer», incluso «Limpiar mesa» y «Quitar molde».",
      "Si cierras sin guardar, al volver a entrar desde el mismo dispositivo la mesa te ofrece recuperar el trabajo.",
      "Si un dibujo con muchas fotos pesa demasiado, la mesa aligera las fotos sola al guardar.",
      "Si algo no aparece donde lo esperas, toca «Ver todo».",
      "El botón «Ayuda» de la mesa tiene un resumen de todas las herramientas.",
    ],
  },
];

export default async function PaginaTutorial() {
  if (!(await sesionValida())) redirect("/admin");
  return (
    <main className="mx-auto max-w-4xl px-5 pb-28 pt-10 md:pt-16">
      <Link href="/admin/taller" className="enlace inline-flex min-h-11 items-center text-[15px] font-medium">Volver al taller</Link>
      <Image src="/marca/mark-blanco.svg" alt="Doble Eme" width={88} height={60} unoptimized className="mt-6" />
      <h1 className="gotica mt-4 text-6xl md:text-7xl">Tutorial del taller</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-tiza/85">Eme, esto es todo lo que hace tu taller, en el orden en que lo vas a usar: de las medidas al molde, del molde a la tela y de la tela al precio.</p>

      <nav aria-label="Contenido" className="mt-8 border-y border-tiza/20 py-5">
        <ol className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          {PASOS.map((p, i) => (
            <li key={p.id}><a href={`#${p.id}`} className="enlace inline-flex min-h-11 items-center text-[16px]"><span className="mr-3 w-6 text-right font-semibold text-rojo">{i + 1}</span>{p.titulo}</a></li>
          ))}
        </ol>
      </nav>

      {PASOS.map((p, i) => (
        <section key={p.id} id={p.id} className="scroll-mt-6 border-b border-tiza/15 py-12">
          <p className="text-[15px] font-semibold text-rojo">Paso {i + 1}</p>
          <h2 className="gotica mt-1 text-4xl md:text-5xl">{p.titulo}</h2>
          {p.entrada && <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-tiza/85">{p.entrada}</p>}
          {p.foto && (
            <figure className="mt-6">
              <Image src={`/taller/tutorial/${p.foto[0]}.jpg`} alt="" width={1770} height={1230} sizes="(min-width: 900px) 860px, 100vw" className="h-auto w-full border border-tiza/20" />
              <figcaption className="mt-2 text-[14px] text-humo">{p.foto[1]}</figcaption>
            </figure>
          )}
          <ol className="mt-6 max-w-2xl list-decimal space-y-3 pl-6 text-[17px] leading-relaxed marker:font-semibold marker:text-rojo">
            {p.pasos.map((t) => <li key={t}>{t}</li>)}
          </ol>
          {p.ojo && <p className="mt-6 max-w-2xl border-l-2 border-rojo pl-4 text-[16px] leading-relaxed text-tiza/85"><span className="font-semibold text-tiza">Ojo: </span>{p.ojo}</p>}
        </section>
      ))}

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/admin/taller/mesa" className="boton-claro">Ir a la mesa</Link>
        <Link href="/admin/taller" className="inline-flex min-h-12 items-center border border-tiza/40 px-5 text-[15px] font-semibold">Volver al taller</Link>
      </div>
    </main>
  );
}
