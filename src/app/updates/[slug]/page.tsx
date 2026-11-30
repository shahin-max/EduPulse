import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Megaphone } from "lucide-react";
import { createElement } from "react";
import AcademySite from "@/components/academy-site";
import { UpdateCard } from "@/components/home-sections";
import { UpdateContactCard, UpdateShare } from "@/components/update-actions";
import { publicData } from "@/lib/api";
import { articleJsonLd, breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import { siteIcon } from "@/lib/site-icons";
import { formatUpdateDate, parseUpdates, readJson, SECTION_KEYS } from "@/lib/site-sections";
import { findUpdate, hasArticle, paragraphs, snippet, updateHref } from "@/lib/update-links";
import "../updates.css";

type Params = { params: Promise<{ slug: string }> };

// Updates are edited in Admin → Website → Latest updates; pages refresh every 5 minutes, and new ones work straight away.
export const revalidate = 300;

const loadUpdates = async () => parseUpdates(readJson(await publicData.content(SECTION_KEYS.updates), SECTION_KEYS.updates)).items;

export async function generateStaticParams() {
  return (await loadUpdates()).filter(hasArticle).map(item => ({ slug: updateHref(item).split("/").pop()! }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const found = findUpdate(await loadUpdates(), (await params).slug);
  if (!found) return {};
  const { item } = found;
  return pageMetadata({
    title: item.title,
    description: snippet(item.summary || `${item.title}: news from EduPulse Academy, Aligarh.`),
    path: updateHref(item),
    image: item.image ? { url: item.image, alt: item.imageAlt || item.title } : undefined,
    article: { publishedTime: item.date || undefined },
  });
}

const isExternal = (href: string) => /^(https?:|mailto:|tel:)/.test(href);

export default async function UpdateArticlePage({ params }: Params) {
  const items = await loadUpdates();
  const found = findUpdate(items, (await params).slug);
  if (!found) notFound();
  const { item } = found;
  const path = updateHref(item);
  // The title was edited after the link was shared: send visitors (and Google) to the current address.
  if (!found.current) permanentRedirect(path);

  const body = paragraphs(item.summary);
  const more = items.filter(i => hasArticle(i) && i.id !== item.id).slice(0, 3);
  const description = snippet(item.summary || item.title);
  const cta = item.linkHref && { href: item.linkHref, label: item.linkLabel || "Learn more" };

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(articleJsonLd({ title: item.title, description, path, date: item.date || undefined, image: item.image || undefined }))} />
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Updates", path: "/updates" }, { name: item.title, path }]))} />
    <AcademySite>
      <article className="ua-page" aria-labelledby="ua-title">
        <header className="ua-hero">
          <div className="ua-hero-backdrop" aria-hidden="true"><span className="hero-blob hero-blob-a" /><span className="hero-blob hero-blob-b" /><span className="hero-grid" /></div>
          <div className="page-container ua-hero-inner">
            <nav className="ua-breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/updates">Updates</Link><span aria-hidden="true">/</span><span aria-current="page">{item.title}</span>
            </nav>
            <div className="ua-meta">
              <span className="ua-icon" aria-hidden="true">{createElement(siteIcon(item.icon, Megaphone), { size: 18 })}</span>
              {item.badge && <span className="ua-badge">{item.badge}</span>}
              {item.date && <time dateTime={item.date}><CalendarDays size={15} aria-hidden="true" /> {formatUpdateDate(item.date)}</time>}
            </div>
            <h1 id="ua-title" className="ua-title">{item.title}</h1>
            <p className="ua-byline">By <strong>EduPulse Academy</strong>, Lal Diggi, Aligarh</p>
          </div>
        </header>

        <div className={`page-container ua-layout${item.image ? "" : " no-image"}`}>
          <div className="ua-main">
            {item.image && <figure className="ua-figure">
              <Image src={item.image} alt={item.imageAlt || item.title} width={1200} height={1200} priority sizes="(max-width: 1000px) 92vw, 720px" />
            </figure>}
            <div className="ua-prose">
              {body.length ? body.map((p, i) => <p key={i}>{p}</p>) : <p>{item.title}</p>}
            </div>
            <div className="ua-actions">
              {cta && (isExternal(cta.href)
                ? <a className="ua-primary" href={cta.href} target="_blank" rel="noopener noreferrer">{cta.label} <ArrowRight size={17} /></a>
                : <Link className="ua-primary" href={cta.href}>{cta.label} <ArrowRight size={17} /></Link>)}
              <UpdateShare title={item.title} path={path} />
            </div>
          </div>
          <aside className="ua-aside">
            <UpdateContactCard topic={item.title} />
          </aside>
        </div>

        {more.length > 0 && <section className="home-section page-container ua-more" aria-labelledby="ua-more-title">
          <p className="section-kicker">KEEP READING</p>
          <h2 id="ua-more-title">More from <span>EduPulse.</span></h2>
          <ul className="updates-grid">{more.map(i => <UpdateCard key={i.id} item={i} />)}</ul>
          <p className="home-section-link"><Link className="text-link" href="/updates"><ArrowLeft size={17} /> All updates</Link></p>
        </section>}
      </article>
    </AcademySite>
  </>;
}
