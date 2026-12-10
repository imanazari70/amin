import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { articles } from "@/lib/articles";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE.url, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE.url}/guider`, changeFrequency: "weekly", priority: 0.8 },
    ...articles.map((a) => ({ url: `${SITE.url}/guider/${a.slug}`, lastModified: a.updated, priority: 0.7 })),
  ];
}
