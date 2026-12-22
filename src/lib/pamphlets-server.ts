import { publicData } from "@/lib/api";
import { currentPamphlets, PAMPHLETS_KEY, parsePamphlets, type Pamphlet } from "@/lib/pamphlets";
import { readJson } from "@/lib/site-sections";

/** For server-rendered pages: the pamphlets showing today (from the same cached `site.` read as the layout). */
export async function loadPamphlets(): Promise<Pamphlet[]> {
  const entries = await publicData.content("site.");
  return currentPamphlets(parsePamphlets(readJson(entries, PAMPHLETS_KEY)).items);
}
