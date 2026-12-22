import type { Metadata } from "next";
import PamphletCarousel from "./pamphlet-carousel";
import MobileContactBar from "@/components/mobile-contact-bar";
import { pageMetadata } from "@/lib/seo";
import "./pamphlet.css";

export const metadata: Metadata = pageMetadata({
  title: "Course Pamphlets",
  description: "EduPulse Academy, Aligarh course pamphlets: AMU entrance (Class 6, 9 & 11), RIMC June batch, NDA & IMU-CET, AMU & JMI entrance, Study in Germany and German A1–A2. View, download or ask on WhatsApp.",
  path: "/pamphlet",
});

export default function PamphletPage() {
  return (
    <div className="pamphlet-page">
      <main><PamphletCarousel /></main>
      <MobileContactBar />
    </div>
  );
}
