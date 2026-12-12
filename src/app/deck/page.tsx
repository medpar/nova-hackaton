import path from "node:path";
import type { Metadata } from "next";
import { Deck } from "@/components/deck/deck";
import { BusinessSlide, NextSlide, ProblemSlide, ProductSlide, UserSlide, type DeckCopy, type Seat } from "@/components/deck/slides";
import { DATA_DIR, readJson } from "@/lib/store";
import type { Guest, Member } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orbit: pitch deck" };

// Keyframes and build classes for the slides. Every element's resting style is its final
// state, so the printed PDF (animations off) shows each slide complete.
const DECK_CSS = `
.deck { --ease: cubic-bezier(0.22, 1, 0.36, 1); }
.deck [data-active] .rise { animation: deck-rise 0.7s var(--ease) both; animation-delay: var(--d, 0ms); }
.deck [data-active] .fade { animation: deck-fade 0.6s ease-out both; animation-delay: var(--d, 0ms); }
.deck [data-active] .draw { stroke-dasharray: 1; animation: deck-draw 0.9s var(--ease) both; animation-delay: var(--d, 0ms); }
.deck[data-print] [data-active] :is(.rise, .fade, .draw) { animation: none; }
.deck[data-print] .live { display: none; }
.deck[data-print] .animate-orbit { animation: none; }
.deck .animate-float { animation: none; }
@keyframes deck-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes deck-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes deck-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
`;

/** /deck presents the five slides; /deck?print=1 lays them out as pages for the PDF (npm run deck).
 *  ?next=b shows another next-steps variant from data/deck.json in place of the chosen one. */
export default async function DeckPage({ searchParams }: PageProps<"/deck">) {
  const q = await searchParams;
  const print = q.print !== undefined;
  const copy = readJson<DeckCopy | null>(path.join(DATA_DIR, "deck.json"), null);
  if (!copy) return <p className="p-10 text-dim">data/deck.json is missing.</p>;

  // The people on the slides are the dataset's own: the member quoted on slide 2 and the demo room on slides 1 and 3.
  const members = new Map(readJson<Member[]>(path.join(DATA_DIR, "members.json"), []).map((m) => [m.id, m]));
  const demo = readJson<{ memberId: string; name: string; pinnedCircleId: string } | null>(path.join(DATA_DIR, "demo.json"), null);
  const guest = readJson<Guest[]>(path.join(DATA_DIR, "guests.json"), []).find((g) => g.circleId === demo?.pinnedCircleId);
  const seat = (id: string): Seat => ({ id, name: members.get(id)?.name ?? id });
  const voice = members.get(copy.user.member_id);
  const room = {
    vicente: seat("R040"),
    raul: seat("R176"),
    graham: seat("R016"),
    natalia: seat("R017"),
    newcomer: { id: demo?.memberId ?? "R201", name: demo?.name ?? "Mario" },
    guest: { id: "guest", name: guest?.profile.name ?? "Guest" },
  };
  const total = 5;
  const wanted = typeof q.next === "string" ? q.next : copy.next.choice;
  const next = copy.next.variants.find((v) => v.key === wanted) ?? copy.next.variants[0];

  return (
    <>
      <style>{DECK_CSS}</style>
      <Deck print={print}>
        <ProblemSlide copy={copy.problem} people={[room.vicente, room.raul, room.graham, room.natalia]} n={1} total={total} />
        <UserSlide copy={copy.user} person={{ id: voice?.id ?? copy.user.member_id, name: voice?.name ?? "" }} n={2} total={total} />
        <ProductSlide copy={copy.product} room={room} n={3} total={total} print={print} />
        <BusinessSlide copy={copy.business} n={4} total={total} />
        <NextSlide copy={next} n={5} total={total} />
      </Deck>
    </>
  );
}
