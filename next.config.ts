import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Los dibujos de la mesa viajan con su molde base
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // El quitafondos pesa: se baja una vez y queda guardado en el aparato. Si cambia, cambia de nombre
  headers: async () => [{ source: "/taller/prenda/:f(.*\\.(?:wasm|onnx|mjs))", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }],
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
    minimumCacheTTL: 2678400,
    // Fotos subidas desde el panel (Vercel Blob)
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
};

export default nextConfig;
