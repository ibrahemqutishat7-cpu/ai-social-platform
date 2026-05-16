import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const now = new Date();
  return ["", "/login", "/feed", "/explore"].map((p) => ({
    url: `${base}${p}`,
    lastModified: now
  }));
}
