import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Los dibujos de la mesa viajan con su molde base
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
    minimumCacheTTL: 2678400,
    // Fotos subidas desde el panel (Vercel Blob)
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
};

export default nextConfig;
