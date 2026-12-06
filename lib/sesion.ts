// Sesión del panel: una contraseña (ADMIN_PASSWORD en Vercel) y una cookie firmada por 30 días.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const NOMBRE = "de_admin";
const DIAS = 30;

export const adminListo = () => Boolean(process.env.ADMIN_PASSWORD);
/** Sin ADMIN_PASSWORD el panel queda abierto: entra cualquiera que tenga el enlace. Al crear la variable se cierra solo. */
export const panelAbierto = () => !adminListo();

function secreto() {
  const clave = process.env.ADMIN_PASSWORD;
  if (!clave) return null;
  return createHash("sha256").update(`${process.env.ADMIN_SECRET ?? ""}::${clave}::doble-eme`).digest();
}

const firmar = (texto: string, s: Buffer) => createHmac("sha256", s).update(texto).digest("base64url");

function iguales(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

export function claveCorrecta(intento: string) {
  const clave = process.env.ADMIN_PASSWORD;
  return Boolean(clave) && iguales(intento, clave as string);
}

export async function sesionValida() {
  if (panelAbierto()) return true;
  const s = secreto();
  if (!s) return false;
  const valor = (await cookies()).get(NOMBRE)?.value;
  if (!valor) return false;
  const [vence, firma] = valor.split(".");
  if (!vence || !firma || Number(vence) < Date.now()) return false;
  return iguales(firma, firmar(vence, s));
}

export async function abrirSesion() {
  const s = secreto();
  if (!s) return;
  const vence = String(Date.now() + DIAS * 86_400_000);
  (await cookies()).set(NOMBRE, `${vence}.${firmar(vence, s)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DIAS * 86_400,
  });
}

export async function cerrarSesion() {
  (await cookies()).delete(NOMBRE);
}
