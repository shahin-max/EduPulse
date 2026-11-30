"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Clock, GraduationCap, Link2, MessageCircle, Phone, Share2 } from "lucide-react";
import { absoluteUrl } from "@/lib/seo";
import { useContactInfo, whatsappHref } from "@/lib/site-content";

/** Side card on an update page: ask about it on WhatsApp, call, or apply. */
export function UpdateContactCard({ topic }: { topic: string }) {
  const contact = useContactInfo();
  const phone = contact.phones[0];
  return <div className="ua-contact">
    <p className="section-kicker">HAVE A QUESTION?</p>
    <h2>Talk to our <span>admissions team.</span></h2>
    <p className="ua-contact-intro">Ask about this update, fees, batches or the entrance exam.</p>
    <a className="ua-primary ua-whatsapp" href={whatsappHref(contact, `Hello EduPulse Academy, I read your update "${topic}" and would like to know more.`)} target="_blank" rel="noopener noreferrer">
      <MessageCircle size={18} /> Ask on WhatsApp
    </a>
    {phone && <a className="ua-contact-row" href={`tel:${phone.tel}`}><Phone size={16} aria-hidden="true" /> {phone.display}</a>}
    <Link className="ua-contact-row" href="/admissions"><GraduationCap size={16} aria-hidden="true" /> Apply for admission</Link>
    {contact.hours && <p className="ua-contact-hours"><Clock size={14} aria-hidden="true" /> {contact.hours}</p>}
  </div>;
}

/** Share on WhatsApp (how most parents pass news on), or copy the link. */
export function UpdateShare({ title, path }: { title: string; path: string }) {
  const url = absoluteUrl(path);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch { /* Clipboard blocked: the WhatsApp button still works. */ }
  }
  return <div className="ua-share" role="group" aria-label="Share this update">
    <span className="ua-share-label"><Share2 size={15} aria-hidden="true" /> Share</span>
    <a className="ua-share-button" data-share href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp"><MessageCircle size={17} /></a>
    <button type="button" className="ua-share-button" onClick={copy} aria-label={copied ? "Link copied" : "Copy link"}>
      {copied ? <Check size={17} /> : <Link2 size={17} />}
    </button>
    <span className="ua-share-status" aria-live="polite">{copied ? "Link copied" : ""}</span>
  </div>;
}
