import type { MetadataRoute } from "next";
import { SITIO_URL } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITIO_URL, lastModified: new Date(), changeFrequency: "weekly", priority: 1 }];
}
