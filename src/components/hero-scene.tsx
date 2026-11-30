"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

/** The animated WebGL network. Loaded only on capable desktops, after the page has settled. */
const HeroScene3D = dynamic(() => import("@/components/hero-scene-3d"), { ssr: false });

// A still "knowledge network" in the same style as the 3D one: nodes, faint links and two rings. Built once from a
// fixed seed so the server and browser draw the same picture (no hydration mismatch, no layout shift).
const W = 1600, H = 900, NODES = 64, LINK = 190;
function seeded(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
}
const NETWORK = (() => {
  const rand = seeded(20261130);
  const nodes = Array.from({ length: NODES }, () => ({ x: Math.round(rand() * W), y: Math.round(rand() * H), r: 1.6 + rand() * 1.8 }));
  const links: [number, number, number, number][] = [];
  for (let i = 0; i < NODES; i++) for (let j = i + 1; j < NODES; j++) {
    const a = nodes[i], b = nodes[j];
    if (Math.hypot(a.x - b.x, a.y - b.y) < LINK) links.push([a.x, a.y, b.x, b.y]);
  }
  return { nodes, links };
})();

function StillNetwork({ hidden }: { hidden: boolean }) {
  return <div className={`hero-3d hero-still${hidden ? " is-hidden" : ""}`} aria-hidden="true">
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" focusable="false">
      <g className="hero-still-rings" fill="none">
        <ellipse cx="1180" cy="430" rx="330" ry="120" transform="rotate(-18 1180 430)" />
        <ellipse cx="1180" cy="430" rx="235" ry="235" />
      </g>
      <g className="hero-still-links">{NETWORK.links.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}</g>
      <g className="hero-still-nodes">{NETWORK.nodes.map((n, i) => <circle key={i} cx={n.x} cy={n.y} r={n.r} />)}</g>
    </svg>
  </div>;
}

/** Desktop with a mouse, enough CPU cores, no data saver and motion allowed: worth running the live scene. */
function canRunLiveScene() {
  if (!matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches) return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if ((nav.hardwareConcurrency ?? 8) < 4 || (nav.deviceMemory ?? 8) < 4) return false;
  return true;
}

/**
 * The hero background. Everyone gets the still network straight away; on a capable desktop the animated 3D network
 * loads once the browser is idle and fades in over it. Phones and tablets never download the 3D code, which keeps
 * them fast (it was most of the main-thread work on mobile).
 */
export default function HeroScene({ slide }: { slide: number }) {
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!canRunLiveScene()) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setLive(true), { timeout: 3000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = setTimeout(() => setLive(true), 1500);
    return () => clearTimeout(t);
  }, []);

  return <>
    <StillNetwork hidden={live} />
    {live && <HeroScene3D slide={slide} />}
  </>;
}
