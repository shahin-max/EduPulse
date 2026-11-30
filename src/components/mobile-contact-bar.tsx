"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Phone, Send } from "lucide-react";
import { PRIVATE } from "@/components/analytics";
import { useContactInfo, useWhatsAppLink } from "@/lib/site-content";
import { programForPath } from "@/lib/whatsapp";

/** Portal and account pages (the same list analytics skips, plus account areas): no contact bar there. */
const NO_BAR = (path: string) => PRIVATE.test(path) || /^\/(teacher|account|portal)(\/|$)/.test(path);

/**
 * Call · WhatsApp · Enquire, fixed to the bottom of the screen on phones (hidden from 768px up by CSS, so it never
 * shifts the layout). Server-rendered with the page. Taps are counted by the site-wide click tracking in
 * analytics.tsx (contact_call, contact_whatsapp), which also reads `data-course`.
 */
export default function MobileContactBar() {
  const pathname = usePathname() ?? "/";
  const { phones } = useContactInfo();
  const { href: whatsapp, course } = useWhatsAppLink();
  if (NO_BAR(pathname)) return null;

  const phone = phones[0];
  const program = programForPath(pathname);
  // On /contact the form is on the page: just scroll to it. Elsewhere open it, with the course picked on a course page.
  const enquire = pathname === "/contact" ? "#enquiry" : program ? `/contact?program=${program.slug}#enquiry` : "/contact#enquiry";

  return <nav className="mobile-contact-bar" aria-label="Contact EduPulse Academy">
    {phone && <a className="mcb-call" href={`tel:${phone.tel}`} aria-label={`Call EduPulse Academy on ${phone.display}`} data-course={course}>
      <Phone aria-hidden="true" /><span>Call</span>
    </a>}
    <a className="mcb-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={course ? `Ask about ${course} on WhatsApp (opens WhatsApp)` : "Chat with EduPulse on WhatsApp (opens WhatsApp)"} data-course={course}>
      <MessageCircle aria-hidden="true" /><span>WhatsApp</span>
    </a>
    {enquire.startsWith("#")
      ? <a className="mcb-enquire" href={enquire} aria-label="Send an enquiry: go to the enquiry form"><Send aria-hidden="true" /><span>Enquire</span></a>
      : <Link className="mcb-enquire" href={enquire} aria-label={course ? `Send an enquiry about ${course}` : "Send an enquiry"}><Send aria-hidden="true" /><span>Enquire</span></Link>}
  </nav>;
}
