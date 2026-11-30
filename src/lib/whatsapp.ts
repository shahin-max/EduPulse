import { contact, programs } from "@/lib/site";

/**
 * The one place WhatsApp chat links are built, so every button on the site opens the same chat with the same
 * kind of greeting. On a course page the greeting names the course; everywhere else it is a general question.
 *
 * Messages that carry a filled-in form (enquiry, admission, scholarship test) are not chat links: they keep their own
 * text with the student's details.
 */
export function whatsAppMessage(courseName?: string | null) {
  return courseName
    ? `Hi, I want details about ${courseName} coaching at EduPulse Academy.`
    : "Hi, I want to know about courses at EduPulse Academy.";
}

/**
 * https://wa.me/917015628794?text=… with the greeting for `courseName` (or the general one).
 * `number` is the academy's WhatsApp number without "+"; pass the one from Admin → Website → Contact when you
 * have it (useWhatsAppLink does), otherwise the built-in one is used.
 */
export function getWhatsAppLink(courseName?: string | null, number: string = contact.whatsapp) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(whatsAppMessage(courseName))}`;
}

/** The program a path belongs to: "/courses/neet" → the NEET program; anything else → undefined. */
export function programForPath(pathname: string | null | undefined) {
  const slug = pathname?.match(/^\/courses\/([^/?#]+)/)?.[1];
  return slug ? programs.find(p => p.slug === slug) : undefined;
}
