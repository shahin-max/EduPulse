"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { applyHref, downloadHref, downloadName, PROGRAMMES_VIDEO } from "@/lib/pamphlets";
import { useContactInfo, usePamphlets, whatsappHref } from "@/lib/site-content";

/** What the programmes video covers (it predates some pamphlets, so this is not the pamphlet list). */
const VIDEO_POINTS = ["Sainik School, RMS & RIMC entrance", "NDA & IMU-CET", "AMU & JMI entrance", "Study in Germany (Ausbildung)", "German A1–A2 with jobs in Germany"];

/**
 * Every pamphlet on one screen: the course pamphlet images and the programmes video, side by side. Tabs, arrows, dots, swiping and the ← → keys move between
 * them; the address keeps the open one (/pamphlet#learn-german) so links can point at a pamphlet.
 */
export default function PamphletCarousel() {
  const contact = useContactInfo();
  const pamphlets = usePamphlets();
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const slides = [
    ...pamphlets.map(p => ({ id: p.id, name: p.name })),
    { id: "video", name: "▶ Watch video" },
  ];
  const count = slides.length;

  const go = useCallback((next: number, smooth = true) => {
    const el = track.current;
    if (!el) return;
    const i = Math.max(0, Math.min(count - 1, next));
    el.scrollTo({ left: i * el.clientWidth, behavior: smooth ? "smooth" : "instant" });
  }, [count]);

  // Open the pamphlet named in the address (e.g. from Latest updates).
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const i = slides.findIndex(s => s.id === id);
    if (i > 0) requestAnimationFrame(() => go(i, false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onScroll() {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i === index) return;
    setIndex(i);
    // Stop the video when it scrolls away, and keep the address in step for sharing.
    el.querySelectorAll("video").forEach(v => v.pause());
    history.replaceState(null, "", i === 0 ? window.location.pathname : `#${slides[i].id}`);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "VIDEO", "SELECT"].includes(target.tagName) || target.isContentEditable) return;
      if (event.key === "ArrowRight") { event.preventDefault(); go(index + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); go(index - 1); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  // Keep the open slide in place when the window is resized.
  useEffect(() => {
    const onResize = () => go(index, false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [go, index]);

  return (
    <div className="pc">
      <header className="pc-bar">
        <Link href="/" className="pamphlet-back" aria-label="Back to the EduPulse website"><span aria-hidden="true">←</span> <span className="pc-back-text">EduPulse website</span></Link>
        <nav className="pc-tabs" aria-label="Pamphlets">
          {slides.map((s, i) => <button key={s.id} type="button" aria-current={i === index ? "true" : undefined} onClick={() => go(i)}>{s.name}</button>)}
        </nav>
        <div className="pc-arrows">
          <button type="button" aria-label="Previous pamphlet" disabled={index === 0} onClick={() => go(index - 1)}>←</button>
          <button type="button" aria-label="Next pamphlet" disabled={index === count - 1} onClick={() => go(index + 1)}>→</button>
        </div>
      </header>

      <div className="pc-track" ref={track} onScroll={onScroll}>
        {pamphlets.map((p, i) => (
          <section className="pc-slide" id={p.id} key={p.id} aria-label={`${p.title} pamphlet`}>
            <div className="pc-split">
              <a className="pc-media" href={p.image} target="_blank" rel="noopener noreferrer" title="Open full size">
                {/* Shown at its own proportions (see .pc-media img); the size here only reserves room. */}
                <Image src={p.image} alt={p.imageAlt || `${p.title} pamphlet`} width={1024} height={1536} sizes="(max-width: 900px) 92vw, 50vw" priority={i === 0} />
              </a>
              <div className="pc-info">
                {p.badge && <p className="pc-eyebrow">{p.badge.toUpperCase()}</p>}
                <h2>{p.title}</h2>
                {p.summary && <p>{p.summary}</p>}
                <div className="pc-actions">
                  <Link className="pc-button" href={applyHref(p)}>Apply online →</Link>
                  <a className="pc-button pc-button-ghost" href={downloadHref(p.image)} download={downloadName(p)}>Download pamphlet ↓</a>
                  <a className="pc-button pc-button-ghost" href={whatsappHref(contact, `Hello EduPulse, I would like details about ${p.title}.`)} target="_blank" rel="noopener noreferrer">Ask on WhatsApp ↗</a>
                </div>
              </div>
            </div>
          </section>
        ))}

        <section className="pc-slide" id="video" aria-label={PROGRAMMES_VIDEO.title}>
          <div className="pc-split">
            <div className="pc-media"><video src={PROGRAMMES_VIDEO.src} poster={PROGRAMMES_VIDEO.poster} controls preload="none" playsInline aria-label={PROGRAMMES_VIDEO.title} /></div>
            <div className="pc-info">
              <p className="pc-eyebrow">WATCH &amp; LISTEN · 3 MIN</p>
              <h2>{PROGRAMMES_VIDEO.title}</h2>
              <p>{PROGRAMMES_VIDEO.summary}</p>
              <ul className="pc-points">
                {VIDEO_POINTS.map(point => <li key={point}>{point}</li>)}
              </ul>
              <div className="pc-actions"><a className="pc-button" href={PROGRAMMES_VIDEO.src} download={PROGRAMMES_VIDEO.file}>Download video ↓</a></div>
            </div>
          </div>
        </section>
      </div>

      <footer className="pc-foot">
        <div className="pc-dots">{slides.map((s, i) => <button key={s.id} type="button" aria-label={`Show ${s.name}`} aria-current={i === index ? "true" : undefined} onClick={() => go(i)} />)}</div>
        <span className="pc-count" aria-live="polite">{index + 1} / {count} · {slides[index].name.replace("▶ ", "")}</span>
      </footer>
    </div>
  );
}
