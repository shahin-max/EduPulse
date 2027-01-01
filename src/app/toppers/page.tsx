import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Medal, Trophy } from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import AcademySite from "@/components/academy-site";
import { publicData, type PublicLeaderboard } from "@/lib/api";
import "./toppers.css";

export const metadata: Metadata = pageMetadata({
  title: "Test toppers",
  description: "Top students in EduPulse Academy's AISSEE and entrance mock tests, Aligarh.",
  path: "/toppers",
});

const n = (value: string) => String(Number(value));
const heldOn = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

/** Merit lists an admin chose to publish (exam settings → Show the top 10 on the public website). */
export default async function ToppersPage() {
  const boards = await publicData.leaderboards();
  return <AcademySite>
    <section className="home-section page-container toppers-page" aria-labelledby="toppers-title">
      <p className="section-kicker">MOCK TEST RESULTS</p>
      <h1 id="toppers-title">Our test <span>toppers</span></h1>
      <p className="section-intro">The highest scorers in our recent tests. Well done to everyone who took part!</p>
      {boards.length === 0
        ? <p className="toppers-empty"><Trophy size={28} aria-hidden="true" /> The next merit list will appear here once results are out.</p>
        : <div className="toppers-grid">{boards.map(board => <Board key={board.id} board={board} />)}</div>}
      <p className="home-section-link"><Link className="text-link" href="/courses">Explore our courses <ArrowRight size={17} /></Link></p>
    </section>
  </AcademySite>;
}

function Board({ board }: { board: PublicLeaderboard }) {
  return <article className="toppers-card" aria-labelledby={`board-${board.id}`}>
    <h2 id={`board-${board.id}`}>{board.title}</h2>
    <p className="toppers-meta">{board.course}{board.held_on && ` · ${heldOn(board.held_on)}`} · {board.students} {board.students === 1 ? "student" : "students"}</p>
    <ol>
      {board.entries.map(e => <li key={e.rank}>
        <span className={`toppers-rank rank-${e.rank}`}>{e.rank <= 3 ? <Medal size={22} aria-label={`Rank ${e.rank}`} /> : e.rank}</span>
        <span className="toppers-name">{e.name}</span>
        <span className="toppers-score">{n(e.score)}<small> / {n(e.max_score)}</small></span>
      </li>)}
    </ol>
  </article>;
}
