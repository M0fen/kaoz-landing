import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SITIO_URL } from "@/lib/config";
import "./globals.css";

// Sitio: gótica tejida (Jacquard 24) y texto (Schibsted Grotesk)
const gotica = localFont({
  src: "./fonts/Jacquard24.woff2",
  variable: "--fuente-gotica",
  weight: "400",
  display: "swap",
});
const texto = localFont({
  src: "./fonts/SchibstedGrotesk-wght.woff2",
  variable: "--fuente-texto",
  weight: "400 900",
  display: "swap",
});
// Cromo Runner (se carga solo donde se usa)
const mono = localFont({
  src: [
    { path: "./fonts/SpaceMono-Regular.woff2", weight: "400" },
    { path: "./fonts/SpaceMono-Bold.woff2", weight: "700" },
  ],
  variable: "--fuente-mono",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITIO_URL),
  alternates: { canonical: "/" },
  title: { default: "Doble Eme — taller en vivo", template: "%s · Doble Eme" },
  description: "Doble Eme, diseñadora de modas: diseña y cose en vivo en Kick, la colección Cromo y piezas a la medida.",
  openGraph: {
    title: "Doble Eme — taller en vivo",
    description: "Diseña y cose en vivo en Kick. La colección Cromo y piezas a la medida.",
    locale: "es_CO",
    type: "website",
    siteName: "Doble Eme",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${gotica.variable} ${texto.variable} ${mono.variable}`}>
      <body className="bg-noche font-texto text-tiza antialiased">{children}</body>
    </html>
  );
}
