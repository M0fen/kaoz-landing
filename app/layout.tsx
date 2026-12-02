import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SITIO_URL } from "@/lib/config";
import "./globals.css";

const display = localFont({
  src: "./fonts/DobleEmeDisplay-wght.woff2",
  variable: "--fuente-display",
  weight: "100 900",
  display: "swap",
});
const mono = localFont({
  src: [
    { path: "./fonts/SpaceMono-Regular.woff2", weight: "400" },
    { path: "./fonts/SpaceMono-Bold.woff2", weight: "700" },
  ],
  variable: "--fuente-mono",
  display: "swap",
});
const jp = localFont({
  src: "./fonts/NotoSansJP-firma.woff2",
  variable: "--fuente-jp",
  weight: "500",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITIO_URL),
  title: { default: "Doble Eme — taller en vivo", template: "%s · Doble Eme" },
  description: "Diseño, confección, charla y juego en vivo desde el taller de Doble Eme. Kick, la colección Cromo y piezas a la medida.",
  openGraph: {
    title: "Doble Eme — taller en vivo",
    description: "Diseño, confección, charla y juego en vivo. Kick, la colección Cromo y piezas a la medida.",
    locale: "es_CO",
    type: "website",
    siteName: "Doble Eme",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#050505" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${display.variable} ${mono.variable} ${jp.variable}`}>
      <body className="bg-negro text-plata font-mono antialiased">{children}</body>
    </html>
  );
}
