import type { Metadata } from "next";
import { PitchDeck } from "@/components/pitch/PitchDeck";
import data from "../../../data/pitch.json";
import "./pitch.css";

export const metadata: Metadata = {
  title: "Orbit: Pitch Deck",
  description: "Five-slide hackathon pitch deck for Orbit: Problem, User, Product, Business, Next Steps.",
};

export default function PitchPage() {
  return <PitchDeck data={data} />;
}
