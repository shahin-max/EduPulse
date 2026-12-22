import { icon, image, isObj, list, text, type Obj, type UpdateItem } from "@/lib/site-sections";
import type { SiteIconName } from "@/lib/site-icons";

/**
 * Course pamphlets (images), edited in Admin → Website → Pamphlets and stored in the `site.pamphlets`
 * block; the defaults below show until that block is published. Used by the /pamphlet carousel (in this
 * order, so the first one opens the page), the top banner, the Latest updates cards and "Apply online".
 * A pamphlet with a "show until" date disappears everywhere the day after it.
 */
export type Pamphlet = {
  /** Address of its slide (/pamphlet#id) and its "Apply online" link. */
  id: string;
  /** Short name for tabs. */
  name: string;
  title: string;
  summary: string;
  /** One line for the scrolling top banner ("NAME – details"); empty for none. */
  ticker: string;
  badge: string;
  /** Icon on its Latest updates card. */
  icon: SiteIconName;
  /** The pamphlet image: a site file or an uploaded (Cloudinary) image. */
  image: string;
  imageAlt: string;
  /** YYYY-MM-DD: the last day it is shown. Empty: always. */
  showUntil: string;
  /** LMS catalogue course (slug) that "Apply online" selects. Empty: the pamphlet's own title is the choice. */
  applyCourse: string;
  /** Text the application form's notes start with. */
  applyNote: string;
};

export const PAMPHLETS_KEY = "site.pamphlets";
export type PamphletsSection = { items: Pamphlet[] };

export const DEFAULT_PAMPHLETS: Pamphlet[] = [
  {
    id: "amu-entrance",
    name: "AMU Entrance",
    title: "AMU Entrance Exam Preparation",
    summary: "New batch starting from 2nd January. Admissions open for AMU Class 6th, 9th and 11th entrance. Learn under the guidance of IITians and entrance exam experts: complete syllabus, smart preparation and exam-oriented practice.",
    ticker: "AMU ENTRANCE – new batch from 2nd January, Class 6th, 9th & 11th entrance",
    badge: "New batch",
    icon: "GraduationCap",
    image: "/gallery/amu.jpeg",
    imageAlt: "EduPulse pamphlet for AMU entrance exam preparation: new batch from 2nd January, admissions open for AMU Class 6th, 9th and 11th entrance",
    showUntil: "2027-01-02",
    applyCourse: "amu-entrance",
    applyNote: "AMU entrance, new batch from 2nd January. Entrance for Class: 6th / 9th / 11th (please say which).",
  },
  {
    id: "rimc",
    name: "RIMC",
    title: "RIMC June Batch",
    summary: "RIMC June batch starts by 1st January, with a scholarship test on 25th December. Expert faculty and personal guidance, complete syllabus coverage, regular mock tests and practice sheets. The pamphlet includes the application form.",
    ticker: "RIMC JUNE BATCH – starts by 1st January, scholarship test on 25th December",
    badge: "Admissions open",
    icon: "Shield",
    image: "/gallery/rimc.jpeg",
    imageAlt: "EduPulse pamphlet for the RIMC June batch starting by 1st January, scholarship test on 25th December, with an application form",
    showUntil: "2027-01-01",
    applyCourse: "rimc",
    applyNote: "RIMC June batch (starts by 1st January) and the scholarship test on 25th December. Student's date of birth: ",
  },
  {
    id: "nda-imu-cet",
    name: "NDA & IMU-CET",
    title: "NDA & IMU-CET Entrance Preparation",
    summary: "Defence and merchant navy careers: NDA (Mathematics, GAT, English & GK, mock tests, SSB interview guidance) and IMU-CET (Maths, Physics, Chemistry, English & aptitude, previous-year questions).",
    ticker: "NDA & IMU-CET – defence & merchant navy entrance, SSB interview guidance",
    badge: "Admissions open",
    icon: "Shield",
    image: "/gallery/d.jpeg",
    imageAlt: "EduPulse pamphlet for NDA and IMU-CET entrance exam preparation, with army and navy cadets",
    showUntil: "",
    applyCourse: "nda-cds",
    applyNote: "NDA & IMU-CET entrance preparation. Interested in: NDA / IMU-CET (please say which).",
  },
  {
    id: "study-in-germany",
    name: "Study in Germany",
    title: "Study in Germany: Ausbildung Programme",
    summary: "Learn while you work and earn during your training in Germany. We help with programme details, eligibility, application, documents, interview preparation and admission.",
    ticker: "STUDY IN GERMANY – Ausbildung: learn while you work, earn while you train",
    badge: "Study abroad",
    icon: "Plane",
    image: "/gallery/a.jpeg",
    imageAlt: "EduPulse pamphlet for the Ausbildung vocational training programme in Germany",
    showUntil: "",
    applyCourse: "study-in-germany",
    applyNote: "Study in Germany: Ausbildung programme.",
  },
  {
    id: "amu-jmi-entrance",
    name: "AMU & JMI",
    title: "AMU & JMI Entrance Preparation",
    summary: "Crack the Aligarh Muslim University and Jamia Millia Islamia entrance exams with expert faculty, complete syllabus coverage, regular mock tests and personal mentorship.",
    ticker: "AMU & JMI ENTRANCE – expert faculty, full syllabus, regular mock tests",
    badge: "Enrol now",
    icon: "GraduationCap",
    image: "/gallery/b.jpeg",
    imageAlt: "EduPulse pamphlet for AMU and JMI entrance exam preparation",
    showUntil: "",
    applyCourse: "amu-entrance",
    applyNote: "AMU & JMI entrance preparation.",
  },
  {
    id: "learn-german",
    name: "German A1 & A2",
    title: "Learn German A1 & A2, get a job in Germany",
    summary: "German language classes with interview preparation and complete visa assistance. Nursing jobs: men and women can both apply. Online and offline classes.",
    ticker: "LEARN GERMAN A1 & A2 – nursing jobs in Germany, interview prep & visa assistance",
    badge: "Jobs abroad",
    icon: "Languages",
    image: "/gallery/c.jpeg",
    imageAlt: "EduPulse pamphlet for German A1 and A2 classes and nursing jobs in Germany",
    showUntil: "",
    applyCourse: "german-language",
    applyNote: "German A1 & A2 classes and jobs in Germany.",
  },
];

export const PROGRAMMES_VIDEO = {
  src: "/gallery/courses-ad.mp4",
  poster: "/gallery/courses-ad-poster.jpg",
  title: "Our programmes, explained",
  summary: "Sainik School, RMS and RIMC entrance, NDA and IMU-CET, AMU & JMI entrance, Study in Germany (Ausbildung) and German A1–A2 with jobs in Germany, in a short video with voice-over.",
  file: "EduPulse-Programmes.mp4",
};

// ---------------------------------------------------------------------------
// Dates: "show until" is a calendar day in India
// ---------------------------------------------------------------------------

export const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

/** Today in India as YYYY-MM-DD. */
export const todayInIndia = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Shown on `today` unless its last day has passed. */
export const stillShowing = (showUntil: string | undefined, today = todayInIndia()) => !showUntil || showUntil >= today;

export const currentPamphlets = (items: Pamphlet[], today = todayInIndia()) => items.filter(p => stillShowing(p.showUntil, today));

// ---------------------------------------------------------------------------
// Reading the block
// ---------------------------------------------------------------------------

/** "RIMC June Batch!" → "rimc-june-batch". */
export const toPamphletId = (title: string) =>
  title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

const SLUG = /^[a-z0-9-]{1,80}$/;

/** Every field checked, as for the other sections; a pamphlet without a title or image is dropped. */
export function parsePamphlets(o: Obj | null): PamphletsSection {
  if (!o) return { items: DEFAULT_PAMPHLETS };
  const seen = new Set<string>();
  const items = list(o.items, 30).filter(isObj).map((p): Pamphlet => {
    const title = text(p.title, 120, "");
    return {
      id: (typeof p.id === "string" && SLUG.test(p.id) ? p.id : "") || toPamphletId(title),
      name: text(p.name, 40, "", true) || title.slice(0, 40),
      title,
      summary: text(p.summary, 600, "", true),
      ticker: text(p.ticker, 140, "", true),
      badge: text(p.badge, 40, "", true),
      icon: icon(p.icon, "Megaphone"),
      image: image(p.image, "", true),
      imageAlt: text(p.imageAlt, 200, "", true),
      showUntil: isDay(p.showUntil) ? p.showUntil : "",
      applyCourse: typeof p.applyCourse === "string" && SLUG.test(p.applyCourse) ? p.applyCourse : "",
      applyNote: text(p.applyNote, 300, "", true),
    };
  }).filter(p => {
    if (!p.title || !p.image || !p.id || seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
  return { items };
}

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

export const applyHref = (p: Pamphlet) => `/admissions?pamphlet=${p.id}#apply`;

/** The download link: Cloudinary is asked to send the image as a file (a download attribute is ignored cross-site). */
export const downloadHref = (src: string) => src.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, "$1fl_attachment/");

export const downloadName = (p: Pamphlet) => `edupulse-${p.id}.${/\.(png|webp|gif)(\?|$)/i.exec(p.image)?.[1]?.toLowerCase() ?? "jpeg"}`;

// ---------------------------------------------------------------------------
// Latest updates
// ---------------------------------------------------------------------------

/** The pamphlets as Latest updates cards (shown after the academy's own updates). */
export const pamphletUpdates = (pamphlets: Pamphlet[]): UpdateItem[] => pamphlets.map(p => ({
  id: `pamphlet-${p.id}`,
  title: p.title,
  date: "",
  summary: p.summary,
  badge: p.badge,
  image: "",
  imageAlt: "",
  icon: p.icon,
  linkLabel: "View the pamphlet",
  linkHref: `/pamphlet#${p.id}`,
  showUntil: p.showUntil,
}));

/**
 * The academy's updates still showing, then the pamphlet cards (skipping any the academy already lists).
 * `pamphlets` should already be the current ones.
 */
export function withPamphletUpdates(items: UpdateItem[], pamphlets: Pamphlet[], today = todayInIndia()): UpdateItem[] {
  const own = items.filter(i => stillShowing(i.showUntil, today));
  const ids = new Set(own.map(i => i.id));
  return [...own, ...pamphletUpdates(pamphlets).filter(p => !ids.has(p.id))];
}
