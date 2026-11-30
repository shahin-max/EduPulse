import type { UpdateItem } from "@/lib/site-sections";

/** "Sainik School Admission 2027 (AISSEE)" → "sainik-school-admission-2027-aissee". */
export function slugify(text: string) {
  return text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 70).replace(/-+$/, "");
}

/** Updates added in Admin get ids like "update-mf3k2a"; the short part after "update-" keeps their address unique. */
const shortKey = (id: string) => id.startsWith("update-") ? id.slice("update-".length) : "";

/** The course pamphlet cards are not articles: they open the pamphlet itself. */
export const hasArticle = (item: UpdateItem) => !item.id.startsWith("pamphlet-");

/**
 * The readable address of an update: the title plus its short key ("neet-2026-results-mf3k2a"), or the id
 * itself for hand-named ids such as "aissee-2027".
 */
export function updateSlug(item: UpdateItem) {
  const key = shortKey(item.id);
  if (!key) return item.id;
  const title = slugify(item.title);
  return title ? `${title}-${key}` : item.id;
}

export const updateHref = (item: UpdateItem) => `/updates/${updateSlug(item)}`;

/**
 * Finds the update an address points to. An old address (the title has since been edited) still finds it
 * by its short key, so shared links keep working; `current` is false then and the page redirects.
 */
export function findUpdate(items: UpdateItem[], slug: string): { item: UpdateItem; current: boolean } | null {
  const live = items.filter(hasArticle);
  const exact = live.find(i => updateSlug(i) === slug);
  if (exact) return { item: exact, current: true };
  const moved = live.find(i => i.id === slug || (shortKey(i.id) && slug.endsWith(`-${shortKey(i.id)}`)));
  return moved ? { item: moved, current: false } : null;
}

/** The summary as paragraphs (blank lines or line breaks in Admin start a new one). */
export const paragraphs = (text: string) => text.split(/\r?\n\s*\r?\n|\r?\n/).map(p => p.trim()).filter(Boolean);

/** A search-result length description: the first ~155 characters, cut at a word. */
export function snippet(text: string, max = 155) {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : max).replace(/[,.;:\s]+$/, "")}…`;
}
