import type { MetadataRoute } from "next";
import { publicData } from "@/lib/api";
import { absoluteUrl } from "@/lib/seo";
import { courseHref, programs } from "@/lib/site";
import { parseUpdates, readJson, SECTION_KEYS } from "@/lib/site-sections";
import { hasArticle, updateHref } from "@/lib/update-links";

// New updates reach the sitemap within 5 minutes of being published in Admin.
export const revalidate = 300;

const pages = ["/", "/courses", "/admissions", "/aboutus", "/faculty", "/gallery", "/updates", "/toppers", "/contact", "/pamphlet"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const updates = parseUpdates(readJson(await publicData.content(SECTION_KEYS.updates), SECTION_KEYS.updates)).items.filter(hasArticle);
  // The newest update's date tells Google when the home and updates pages last changed. Pages without a known date
  // carry none, rather than a made-up one.
  const newest = updates.map(u => u.date).filter(Boolean).sort().at(-1);

  const site = [...pages, ...programs.map(p => courseHref(p.slug))].map((path): MetadataRoute.Sitemap[number] => ({
    url: absoluteUrl(path),
    ...(newest && (path === "/" || path === "/updates") ? { lastModified: newest } : {}),
    changeFrequency: path === "/admissions" || path === "/" || path === "/updates" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path === "/courses" || path === "/admissions" ? 0.9 : 0.7,
  }));

  const articles = updates.map((u): MetadataRoute.Sitemap[number] => ({
    url: absoluteUrl(updateHref(u)),
    ...(u.date ? { lastModified: u.date } : {}),
    changeFrequency: "monthly",
    priority: 0.6,
    ...(u.image ? { images: [/^https?:/.test(u.image) ? u.image : absoluteUrl(u.image)] } : {}),
  }));

  return [...site, ...articles];
}
