import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { withPamphletUpdates } from "@/lib/pamphlets";
import { loadPamphlets } from "@/lib/pamphlets-server";
import AcademySite from "@/components/academy-site";
import { UpdateCard } from "@/components/home-sections";
import { publicData } from "@/lib/api";
import { parseUpdates, readJson, SECTION_KEYS } from "@/lib/site-sections";

export const metadata: Metadata = pageMetadata({
  title: "Latest updates",
  description: "News and announcements from EduPulse Academy, Aligarh: admissions, exam dates, new batches and results.",
  path: "/updates",
});

/** Every update the academy has published in Admin → Website → Latest updates that is still showing, then the pamphlets. */
export default async function UpdatesPage() {
  const [content, pamphlets] = await Promise.all([publicData.content(SECTION_KEYS.updates), loadPamphlets()]);
  const updates = parseUpdates(readJson(content, SECTION_KEYS.updates));
  return <AcademySite>
    <section className="home-section page-container updates-page" aria-labelledby="updates-page-title">
      {updates.kicker && <p className="section-kicker">{updates.kicker}</p>}
      <h1 id="updates-page-title">{updates.title}{updates.titleAccent && <> <span>{updates.titleAccent}</span></>}</h1>
      {updates.intro && <p className="section-intro">{updates.intro}</p>}
      <ul className="updates-grid">{withPamphletUpdates(updates.items, pamphlets).map(item => <UpdateCard key={item.id} item={item} headingLevel={2} />)}</ul>
      <p className="home-section-link"><Link className="text-link" href="/"><ArrowLeft size={17} /> Back to the home page</Link></p>
    </section>
  </AcademySite>;
}
