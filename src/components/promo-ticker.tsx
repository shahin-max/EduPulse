"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { usePamphlets, useSiteContent } from "@/lib/site-content";
import { isDay, stillShowing, todayInIndia } from "@/lib/pamphlets";

// Shown until an admin publishes `site.ticker` in the website content.
export const defaultTickerItems = [
  "ADMISSIONS OPEN – new batches from January",
  "Call 7015628794 | 9627232324",
];

/** A line may end with "| until 2026-12-31": its last day. "Call 7015628794 | 9627232324" stays as it is. */
const UNTIL = /\s*\|\s*until\s+(\S+)\s*$/i;

/** The academy's own lines still showing today, without their "| until …" part. */
export function currentTickerLines(lines: string[], today = todayInIndia()): string[] {
  return lines.flatMap(line => {
    const m = UNTIL.exec(line);
    if (!m) return [line];
    return !isDay(m[1]) || stillShowing(m[1], today) ? [line.slice(0, m.index).trim()].filter(Boolean) : [];
  });
}

/** "STUDY IN GERMANY – details": the name in the highlight colour, then the details. */
function Item({ text, highlight }: { text: string; highlight: boolean }) {
  const [name, ...rest] = text.split(" – ");
  return rest.length && highlight
    ? <><strong className="promo-name">{name}</strong> {rest.join(" – ")}</>
    : <>{text}</>;
}

// The track is rendered twice so the -50% translate loops seamlessly.
function Track({ items, pamphletLines, hidden }: { items: string[]; pamphletLines: Set<string>; hidden?: boolean }) {
  return <span className="promo-track" aria-hidden={hidden || undefined}>
    {items.map(item => <span key={item} className="promo-item"><span className="promo-star" aria-hidden="true">★</span><Item text={item} highlight={pamphletLines.has(item)} /></span>)}
  </span>;
}

/** The academy's own lines (site.ticker), then one line per pamphlet showing today. */
export default function PromoTicker() {
  const { ticker } = useSiteContent();
  const pamphlets = usePamphlets();
  const own = currentTickerLines(ticker?.items ?? defaultTickerItems);
  const pamphletLines = new Set(pamphlets.map(p => p.ticker).filter(Boolean));
  const items = [...own, ...[...pamphletLines].filter(item => !own.includes(item))];
  if (!items.length) return null;
  return <Link href="/pamphlet" className="promo-ticker" aria-label={`${items[0]} – open the pamphlets`}>
    <span className="promo-badge">{ticker?.badge ?? "AD · ADMISSIONS OPEN"}</span>
    <span className="promo-viewport"><span className="promo-marquee"><Track items={items} pamphletLines={pamphletLines} /><Track items={items} pamphletLines={pamphletLines} hidden /></span></span>
    <span className="promo-cta">View pamphlets <ArrowRight size={14} /></span>
  </Link>;
}
