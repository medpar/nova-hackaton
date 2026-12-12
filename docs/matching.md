# Matching: how Orbit forms circles

Read this when you change `src/lib/matching.ts` or the placement in `src/lib/interview.ts`, or before answering the jury on how matching works. Every number here comes from `npx tsx scripts/matching-check.ts`, which runs on the links Claude already judged and calls no model.

## The rule Orbit keeps

A circle is 3 to 5 people where each person gives something to one member and receives something from another. A give-and-take between two people only is the one-to-one Orbit replaces, so it is never a circle and never a placement.

## Three steps

1. **Cards (Claude).** Each person becomes a card: what they need and what they can give, in free text with a kind (`mentor`, `investment`, `introductions`…).
2. **Judge (Claude).** For each need, Claude reads the offers and keeps the ones that would truly meet it in a 30-minute conversation: a score from 3 to 5 and a one-line reason. Sharing a broad category is not a match. On the 200: 952 links, 634 used.
3. **Solver (code, no model).** It works on those judged links:
   - finds every loop of 3 to 5 people where each gives to the next, and packs the best ones without overlap (300 randomised runs, keeping the one that seats the most people);
   - from who is left, forms open circles: chains of 3 or 4 where one person still receives nothing, a seat Nova Recruiter can fill with an outside guest. A chain where someone only swaps with one neighbour is rejected;
   - whoever is still free joins an existing circle by the same rule as a newcomer (below);
   - a circle is complete when everyone in it gives and receives; its open seat is the need of whoever receives nothing yet.

## A newcomer after the interview

`placeByJudging` (in `interview.ts`) runs when the demo switch in Admin is off:

1. Claude judges both directions against the people in circles with a free seat: who can meet each of the newcomer's needs, and whose needs the newcomer's offers meet, starting with people who receive nothing yet.
2. `chooseRoom` (in `matching.ts`) picks the room, in this order:
   - **closes**: with the newcomer the room becomes complete;
   - **ring**: the newcomer sits on a loop of three or more, giving to one member and receiving from another;
   - **fills**: the newcomer gives to someone who receives nothing yet, and receives from someone else, or their own need becomes the open seat;
   - **waits**: the newcomer gives to someone, and their need becomes the open seat for a guest.
   Never a room where their only tie is a swap with one person.
3. Claude rewrites the room's summary, the brief for each member and the meeting agenda.

With the demo switch on, the stage member skips step 1 and 2 and takes the prepared seat in room C38, so the live demo cannot depend on the model's timing.

## Checked on the 200 (12 Dec)

| | Before | Now |
|---|---|---|
| Groups of two in the circles | 15 | 0 |
| People whose only tie is a swap with one person | 17 | 0 |
| Open seats labelled on someone who already receives | 10 | 0 |
| Leave-one-out: each of 178 seated people placed again as a newcomer | 140 placed, 67 complete a room, 20 only a swap | 164 placed, 104 complete a room, 0 only a swap |

The solver now seats 157 of 200 instead of 178: the 21 difference were people in pairs, who now wait for a real circle or a guest. `data/circles.json` still holds the earlier run, with its pairs; regenerating it renumbers the circles, so it waits until after the demo.

## Limits, said plainly

- The survey answers are simulated, so these figures check the method, not demand.
- Judging scales with the catalogue. At 200 members Claude reads every offer; at 25,000 a retrieval step must shortlist offers before Claude judges. Not built.
- Admin › Matching › Apply re-runs the solver and renumbers the circles. Do not press it before the demo: room C38 is pinned.
