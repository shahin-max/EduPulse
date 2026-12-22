"use client";

import { createContext, useContext, useMemo } from "react";
import { usePathname } from "next/navigation";
import { programs as basePrograms, type Program } from "@/lib/site";
import { siteIcon } from "@/lib/site-icons";
import { getWhatsAppLink, programForPath } from "@/lib/whatsapp";
import { DEFAULT_CONTACT_INFO, DEFAULT_PROGRAMS, type ContactInfo, type ProgramsSection } from "@/lib/site-sections";
import { currentPamphlets, DEFAULT_PAMPHLETS, type Pamphlet } from "@/lib/pamphlets";

/**
 * Editable website content (website_content in the LMS), loaded once in the root layout and
 * shared with client components. Every field is optional: components keep their built-in text
 * when the API has nothing published for them.
 */
export type SiteContent = {
  /** `site.ticker`: one announcement per line of the body; the title (optional) is the badge. */
  ticker?: { badge: string | null; items: string[] };
  /** `site.scholarship`: heading (title) and details (body) of the Scholarship Test dialog. */
  scholarship?: { title?: string; body?: string };
  /** `site.contact`: phones, email, address, social links and footer text. */
  contact?: ContactInfo;
  /** `site.programs`: the home "programs" section texts and per-program title, detail, icon or hiding. */
  programs?: ProgramsSection;
  /** `site.pamphlets`: the course pamphlets (all of them; see usePamphlets for the ones showing today). */
  pamphlets?: Pamphlet[];
};

const SiteContentContext = createContext<SiteContent>({});

export function SiteContentProvider({ value, children }: { value: SiteContent; children: React.ReactNode }) {
  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export const useSiteContent = () => useContext(SiteContentContext);

/**
 * The pamphlets showing today: the published `site.pamphlets`, or the built-in ones. Checked again in the
 * browser, so a page cached overnight still drops a pamphlet whose last day has passed.
 */
export function usePamphlets(): Pamphlet[] {
  const { pamphlets } = useSiteContent();
  return useMemo(() => currentPamphlets(pamphlets ?? DEFAULT_PAMPHLETS), [pamphlets]);
}

/** Contact details: the published `site.contact`, or the built-in ones. */
export const useContactInfo = (): ContactInfo => useSiteContent().contact ?? DEFAULT_CONTACT_INFO;

/** wa.me link for the academy's WhatsApp number. */
export function whatsappHref(info: ContactInfo, message: string) {
  return `https://wa.me/${info.whatsapp}?text=${encodeURIComponent(message)}`;
}

export const useProgramsSection = (): ProgramsSection => useSiteContent().programs ?? DEFAULT_PROGRAMS;

/**
 * Programs as the website shows them: the built-in list with the academy's title, detail and icon
 * changes applied. `includeHidden` keeps programs hidden from the home page and menus (course
 * pages still exist for them).
 */
export function usePrograms({ includeHidden = false } = {}): Program[] {
  const { cards } = useProgramsSection();
  return useMemo(() => basePrograms
    .map(p => {
      const c = cards[p.slug];
      return { program: c ? { ...p, title: c.title ?? p.title, detail: c.detail ?? p.detail, icon: siteIcon(c.icon, p.icon) } : p, hidden: !!c?.hidden };
    })
    .filter(x => includeHidden || !x.hidden)
    .map(x => x.program), [cards, includeHidden]);
}

/** The display name of the course the visitor is looking at (on /courses/<slug>), or undefined elsewhere. */
export function usePageCourse(): string | undefined {
  const slug = programForPath(usePathname())?.slug;
  const shown = usePrograms({ includeHidden: true });
  return slug ? shown.find(p => p.slug === slug)?.title : undefined;
}

/**
 * The site's WhatsApp chat link (see getWhatsAppLink), on the academy's published number. Without a `courseName` it
 * names the course of the current page, if any, so the header, footer and sticky bar all match the page.
 * Pass `null` to force the general greeting.
 */
export function useWhatsAppLink(courseName?: string | null): { href: string; course: string | undefined } {
  const { whatsapp } = useContactInfo();
  const pageCourse = usePageCourse();
  const course = courseName === undefined ? pageCourse : courseName ?? undefined;
  return { href: getWhatsAppLink(course, whatsapp), course };
}
