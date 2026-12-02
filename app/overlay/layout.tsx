import type { Metadata } from "next";
import "./overlay.css";

export const metadata: Metadata = {
  title: "Overlay",
  robots: { index: false, follow: false },
};

export default function OverlayLayout({ children }: { children: React.ReactNode }) {
  return <div className="overlay-raiz">{children}</div>;
}
