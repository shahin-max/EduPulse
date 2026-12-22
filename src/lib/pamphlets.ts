import type { UpdateItem } from "@/lib/site-sections";
import type { SiteIconName } from "@/lib/site-icons";

/**
 * Course pamphlets kept as images in public/gallery, and the narrated programmes video. Used by the
 * /pamphlet carousel (in this order, so the first one opens the page), the top banner, the Latest updates
 * carousel and the home page "Watch video" button. Take a pamphlet out once its dates have passed.
 */
export type ImagePamphlet = {
  id: string;
  /** Short name for tabs and the banner. */
  name: string;
  title: string;
  summary: string;
  /** One line for the scrolling top banner. */
  ticker: string;
  badge: string;
  /** Icon on its Latest updates card. */
  icon: SiteIconName;
  src: string;
  alt: string;
  /** File name when downloaded. */
  file: string;
  width: number;
  height: number;
  /**
   * For "Apply online" (/admissions?pamphlet=<id>): the LMS catalogue course slugs to pre-select, first
   * found wins, else the website program's course, else the pamphlet's title as its own course choice;
   * and the note the form starts with.
   */
  apply: { courses: string[]; program?: string; note: string };
};

export const pamphletById = (id: string | null) => IMAGE_PAMPHLETS.find(p => p.id === id);
export const applyHref = (p: ImagePamphlet) => `/admissions?pamphlet=${p.id}#apply`;

export const IMAGE_PAMPHLETS: ImagePamphlet[] = [
  {
    id: "amu-entrance",
    name: "AMU Entrance",
    title: "AMU Entrance Exam Preparation",
    summary: "New batch starting from 2nd January. Admissions open for AMU Class 6th, 9th and 11th entrance. Learn under the guidance of IITians and entrance exam experts: complete syllabus, smart preparation and exam-oriented practice.",
    ticker: "AMU ENTRANCE – new batch from 2nd January, Class 6th, 9th & 11th entrance",
    badge: "New batch",
    icon: "GraduationCap",
    src: "/gallery/amu.jpeg",
    alt: "EduPulse pamphlet for AMU entrance exam preparation: new batch from 2nd January, admissions open for AMU Class 6th, 9th and 11th entrance",
    file: "edupulse-amu-entrance.jpeg",
    width: 1024,
    height: 1536,
    apply: { courses: ["amu-entrance"], program: "amu-jmi-entrance", note: "AMU entrance, new batch from 2nd January. Entrance for Class: 6th / 9th / 11th (please say which)." },
  },
  {
    id: "rimc",
    name: "RIMC",
    title: "RIMC June Batch",
    summary: "RIMC June batch starts by 1st January, with a scholarship test on 25th December. Expert faculty and personal guidance, complete syllabus coverage, regular mock tests and practice sheets. The pamphlet includes the application form.",
    ticker: "RIMC JUNE BATCH – starts by 1st January, scholarship test on 25th December",
    badge: "Admissions open",
    icon: "Shield",
    src: "/gallery/rimc.jpeg",
    alt: "EduPulse pamphlet for the RIMC June batch starting by 1st January, scholarship test on 25th December, with an application form",
    file: "edupulse-rimc-june-batch.jpeg",
    width: 1024,
    height: 1536,
    apply: { courses: ["rimc"], note: "RIMC June batch (starts by 1st January) and the scholarship test on 25th December. Student's date of birth: " },
  },
  {
    id: "nda-imu-cet",
    name: "NDA & IMU-CET",
    title: "NDA & IMU-CET Entrance Preparation",
    summary: "Defence and merchant navy careers: NDA (Mathematics, GAT, English & GK, mock tests, SSB interview guidance) and IMU-CET (Maths, Physics, Chemistry, English & aptitude, previous-year questions).",
    ticker: "NDA & IMU-CET – defence & merchant navy entrance, SSB interview guidance",
    badge: "Admissions open",
    icon: "Shield",
    src: "/gallery/d.jpeg",
    alt: "EduPulse pamphlet for NDA and IMU-CET entrance exam preparation, with army and navy cadets",
    file: "edupulse-nda-imu-cet.jpeg",
    width: 1024,
    height: 1536,
    apply: { courses: ["nda-cds", "imu-cet"], program: "nda-cds", note: "NDA & IMU-CET entrance preparation. Interested in: NDA / IMU-CET (please say which)." },
  },
  {
    id: "study-in-germany",
    name: "Study in Germany",
    title: "Study in Germany: Ausbildung Programme",
    summary: "Learn while you work and earn during your training in Germany. We help with programme details, eligibility, application, documents, interview preparation and admission.",
    ticker: "STUDY IN GERMANY – Ausbildung: learn while you work, earn while you train",
    badge: "Study abroad",
    icon: "Plane",
    src: "/gallery/a.jpeg",
    alt: "EduPulse pamphlet for the Ausbildung vocational training programme in Germany",
    file: "edupulse-study-in-germany.jpeg",
    width: 1199,
    height: 1312,
    apply: { courses: [], note: "Study in Germany: Ausbildung programme." },
  },
  {
    id: "amu-jmi-entrance",
    name: "AMU & JMI",
    title: "AMU & JMI Entrance Preparation",
    summary: "Crack the Aligarh Muslim University and Jamia Millia Islamia entrance exams with expert faculty, complete syllabus coverage, regular mock tests and personal mentorship.",
    ticker: "AMU & JMI ENTRANCE – expert faculty, full syllabus, regular mock tests",
    badge: "Enrol now",
    icon: "GraduationCap",
    src: "/gallery/b.jpeg",
    alt: "EduPulse pamphlet for AMU and JMI entrance exam preparation",
    file: "edupulse-amu-jmi-entrance.jpeg",
    width: 1199,
    height: 1312,
    apply: { courses: ["amu-entrance", "jmi-entrance"], program: "amu-jmi-entrance", note: "AMU & JMI entrance preparation." },
  },
  {
    id: "learn-german",
    name: "German A1 & A2",
    title: "Learn German A1 & A2, get a job in Germany",
    summary: "German language classes with interview preparation and complete visa assistance. Nursing jobs: men and women can both apply. Online and offline classes.",
    ticker: "LEARN GERMAN A1 & A2 – nursing jobs in Germany, interview prep & visa assistance",
    badge: "Jobs abroad",
    icon: "Languages",
    src: "/gallery/c.jpeg",
    alt: "EduPulse pamphlet for German A1 and A2 classes and nursing jobs in Germany",
    file: "edupulse-learn-german.jpeg",
    width: 1024,
    height: 1536,
    apply: { courses: ["german-a1-a2", "german"], note: "German A1 & A2 classes and jobs in Germany." },
  },
];

export const PROGRAMMES_VIDEO = {
  src: "/gallery/courses-ad.mp4",
  poster: "/gallery/courses-ad-poster.jpg",
  title: "Our programmes, explained",
  summary: "Sainik School, RMS and RIMC entrance, NDA and IMU-CET, AMU & JMI entrance, Study in Germany (Ausbildung) and German A1–A2 with jobs in Germany, in a short video with voice-over.",
  file: "EduPulse-Programmes.mp4",
};

/** The pamphlets as Latest updates cards (shown after the academy's own updates). */
export const PAMPHLET_UPDATES: UpdateItem[] = IMAGE_PAMPHLETS.map(p => ({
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
}));

/** Adds the pamphlet cards to the academy's updates, skipping any the academy already lists. */
export function withPamphletUpdates(items: UpdateItem[]): UpdateItem[] {
  const ids = new Set(items.map(i => i.id));
  return [...items, ...PAMPHLET_UPDATES.filter(p => !ids.has(p.id))];
}
