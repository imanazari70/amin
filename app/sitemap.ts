import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/integritetspolicy", "/guider", "/guider/granska-brf", "/guider/budgivning", "/guider/kostnader-vid-kop"];
  return paths.map(path => ({
    url: `https://bostadskoll.se${path}`,
    lastModified: new Date("2026-12-10"),
    changeFrequency: path.startsWith("/guider") ? "monthly" : "weekly",
    priority: path === "" ? 1 : 0.7
  }));
}
