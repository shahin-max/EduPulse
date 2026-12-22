import { createElement } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, GraduationCap, Megaphone, Trophy, UserRound } from "lucide-react";
import CardCarousel from "@/components/card-carousel";
import { pickedTeachers, type ApiFaculty } from "@/lib/api";
import { stillShowing, withPamphletUpdates } from "@/lib/pamphlets";
import { usePamphlets } from "@/lib/site-content";
import { siteIcon } from "@/lib/site-icons";
import type { HomeResults } from "@/lib/home-content";
import { departmentId, faculty as departments } from "@/lib/team";
import { hasArticle, updateHref } from "@/lib/update-links";
import { DEFAULT_FACULTY, DEFAULT_RESULTS_HEADER, formatUpdateDate, type FacultySectionText, type ResultsHeader, type UpdateItem, type UpdatesSection } from "@/lib/site-sections";

/** "Results & achievements": only rendered when the academy has published real results. */
export function ResultsSection({ results, header = DEFAULT_RESULTS_HEADER }: { results: HomeResults; header?: ResultsHeader }) {
  if (!results.achievements.length && !results.highlights.length) return null;
  return <section id="results" className="home-section page-container" aria-labelledby="results-title">
    {header.kicker && <p className="section-kicker">{header.kicker}</p>}
    <h2 id="results-title">{results.heading ?? <>Our students, <span>their milestones.</span></>}</h2>
    {header.intro && <p className="section-intro">{header.intro}</p>}

    {results.highlights.length > 0 && <dl className="results-highlights">
      {results.highlights.map(h => <div key={`${h.value}-${h.label}`}><dt>{h.label}</dt><dd>{h.value}</dd></div>)}
    </dl>}

    {results.achievements.length > 0 && <ul className="achievements-grid">
      {results.achievements.map((a, i) => <li key={`${a.name}-${i}`} className="achievement-card">
        <span className="achievement-icon" aria-hidden="true"><Trophy size={20} /></span>
        <span className="achievement-text">
          <strong>{a.name}</strong>
          <span>{a.achievement}</span>
          {a.tag && <small>{a.tag}</small>}
        </span>
      </li>)}
    </ul>}
  </section>;
}

/** "Ayesha Khan" → "AK", for a teacher without a photo. */
const initials = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("");

/**
 * A short preview of the teachers (photo, name, specialisation), each linking to their full card
 * on /faculty, where the qualification, introduction and subjects are. Teachers from their LMS profiles: the ones the academy picked in Admin → Website (in that order),
 * otherwise the first few. The subject departments until profiles are filled in.
 */
export function FacultySection({ teachers, text = DEFAULT_FACULTY }: { teachers: ApiFaculty[]; text?: FacultySectionText }) {
  const shown = pickedTeachers(teachers, text.userIds).slice(0, text.count);
  return <section id="faculty" className="home-section page-container" aria-labelledby="home-faculty-title">
    {text.kicker && <p className="section-kicker">{text.kicker}</p>}
    <h2 id="home-faculty-title">{text.title}{text.titleAccent && <> <span>{text.titleAccent}</span></>}</h2>
    {text.intro && <p className="section-intro">{text.intro}</p>}

    {shown.length > 0
      ? <ul className="home-faculty-grid">
        {shown.map(t => {
          const name = t.users.full_name;
          return <li key={t.user_id}>
            <Link href={`/faculty#teacher-${t.user_id}`} className="home-teacher">
              <span className="home-teacher-photo">
                {t.users.photo_url
                  ? <Image src={t.users.photo_url} alt={`Portrait of ${name}`} fill sizes="(max-width: 640px) 50vw, 220px" />
                  : <span className="home-teacher-initials" aria-hidden="true">{initials(name) || <UserRound size={40} strokeWidth={1.4} />}</span>}
              </span>
              <span className="home-teacher-body">
                <strong>{name}</strong>
                {t.specialization && <small>{t.specialization}</small>}
              </span>
            </Link>
          </li>;
        })}
      </ul>
      : <ul className="home-departments">
        {departments.map(d => <li key={d.department}>
          <Link href={`/faculty#${departmentId(d.department)}`}><d.icon size={20} aria-hidden="true" /><span>{d.department}<small>{d.subjects.slice(0, 3).join(" · ")}</small></span></Link>
        </li>)}
      </ul>}

    <p className="home-section-link"><Link className="text-link" href="/faculty"><GraduationCap size={17} /> {text.linkLabel} <ArrowRight size={17} /></Link></p>
  </section>;
}

const isExternal = (href: string) => /^(https?:|mailto:|tel:)/.test(href);

function UpdateLink({ item }: { item: UpdateItem }) {
  if (!item.linkHref) return null;
  const label = <>{item.linkLabel || "Read more"} <ArrowRight size={16} /></>;
  return isExternal(item.linkHref)
    ? <a className="text-link" href={item.linkHref} target="_blank" rel="noopener noreferrer">{label}</a>
    : <Link className="text-link" href={item.linkHref}>{label}</Link>;
}

/** One update card: optional poster image, badge, date, summary and link. */
export function UpdateCard({ item, headingLevel = 3 }: { item: UpdateItem; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  // The academy's own updates each have a page; the pamphlet cards open the pamphlet.
  const article = hasArticle(item) ? updateHref(item) : null;
  return <li className="update-card" id={item.id}>
    {item.image
      ? <span className="update-image"><Image src={item.image} alt={item.imageAlt} fill sizes="(max-width: 700px) 92vw, (max-width: 1100px) 45vw, 360px" /></span>
      : <span className="update-icon" aria-hidden="true">{createElement(siteIcon(item.icon, Megaphone), { size: 24 })}</span>}
    <span className="update-body">
      <span className="update-meta">
        {item.badge && <span className="update-badge">{item.badge}</span>}
        {item.date && <time dateTime={item.date}><CalendarDays size={14} aria-hidden="true" /> {formatUpdateDate(item.date)}</time>}
      </span>
      <Heading className="update-title">{article ? <Link href={article}>{item.title}</Link> : item.title}</Heading>
      {item.summary && <p className={article ? "update-summary is-clamped" : "update-summary"}>{item.summary}</p>}
      <span className="update-links">
        <UpdateLink item={item} />
        {article && (!item.linkHref || item.linkHref !== article) && <Link className="text-link" href={article} aria-label={`Read the full update: ${item.title}`}>{item.linkHref ? "Full update" : "Read the full update"} <ArrowRight size={16} /></Link>}
      </span>
    </span>
  </li>;
}

/**
 * "Latest updates": the academy's newest updates still showing, then the course pamphlets, in one sideways
 * carousel. Rendered inside the (client) AcademySite.
 */
export function UpdatesSection({ updates }: { updates: UpdatesSection }) {
  const pamphlets = usePamphlets();
  const current = updates.items.filter(u => stillShowing(u.showUntil));
  const own = current.slice(0, updates.homeCount);
  const shown = withPamphletUpdates(own, pamphlets);
  return <section id="updates" className="home-section page-container" aria-labelledby="updates-title">
    {updates.kicker && <p className="section-kicker">{updates.kicker}</p>}
    <h2 id="updates-title">{updates.title}{updates.titleAccent && <> <span>{updates.titleAccent}</span></>}</h2>
    {updates.intro && <p className="section-intro">{updates.intro}</p>}
    <CardCarousel label="Latest updates">{shown.map(item => <UpdateCard key={item.id} item={item} />)}</CardCarousel>
    {current.length > own.length && <p className="home-section-link"><Link className="text-link" href="/updates">See all updates <ArrowRight size={17} /></Link></p>}
  </section>;
}
