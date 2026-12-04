import type { MetadataRoute } from "next";
import { origin } from "@/config/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return origin ? [{ url: `${origin}/` }, { url: `${origin}/app` }] : [];
}
