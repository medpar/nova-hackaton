# Orbit: pitch script

The short version to read on stage, step by step, is [guion.md](guion.md). This file keeps the background: timing, narrative, questions and risks.

Five minutes for slides and live demo together. Two speakers: Mario and Alonso. The deck is `pitch/orbit-deck.pdf` (the file to upload) and, on stage, the same slides live at `/deck` in the app.

The narrative, the slide text and this script were written with Gemini Neon (extra high) from `docs/product.md`, the dataset numbers and the real interface. Its last pass checked every spoken block against the final slides and the stage view, and reworded four of Alonso's blocks (Nova House, processing, the guest and slide 4). Every number was recomputed from `scripts/kit.py stats` and `data/` on 12 Dec 2026.

## On stage

- Tab 1: `http://localhost:3000/deck` (or `https://orbit-networking.vercel.app/deck` once deployed). `F` for full screen, arrow keys or a clicker to move, `1` to `5` to jump.
- Tab 2: `http://localhost:3000/present?open=1`, after `npm run demo -- reset`. It shows Nova House as a still; the next click opens `/interview` with the name prefilled, and when the interview ends the app goes straight to the 3D house (`/house-3d`), which plays the arrival by itself and stops on the exchanges; Space moves on to the guest and the mediator. The stage view (`/present`) is no longer opened by the interview: open it by hand if you want it. In the stage view, the arrow keys or the clicker move one frame at a time and the buttons at the bottom right jump to a part.
- Tab 3, for questions: `http://localhost:3000/present?full=1` (every frame: placement, the house, all five links, the full Nova Recruiter search, the meeting) and `/house-3d` for the 3D tour.
- Rehearse with a stopwatch. The plan is 4:46, which leaves 14 seconds of margin, and it only holds if each interview answer stays near 10 to 15 seconds.

## Narrative

**Arc:** Open with the bilateral flaw and the supply paradox in Nova's simulated dataset, ground it in Xosé Manuel (R127) from the challenge slide, then flip the broken arrow into Orbit beside Gravity. Spend 3:18 in the live product, ending on Claude mediating the circle's first meeting, before closing on the business loop and honest pilot plan.

**Single idea for the jury room:** Paired kidney exchange for professional networks: Orbit sits beside Gravity, nobody asks a favour, and every open seat recruits through Nova Recruiter.

**Slide order:** Problem, User, Product, Business, Next matches the PDF rubric, clears Slides 1 to 3 in 44 seconds, and lets the live demo carry half the score.

**Final hook line:** You need them. They don't need you.

## Script

### Timing

| Block | Start | Seconds | Speaker | Words |
|---|---:|---:|---|---:|
| 1. Slide 1: Problem | 0:00 | 15 | Mario | 32 |
| 2. Slide 2: User (R127) | 0:15 | 14 | Mario | 34 |
| 3. Slide 3: Product and Orbit | 0:29 | 15 | Mario | 33 |
| 4. Demo (a): Nova House | 0:44 | 16 | Alonso | 32 |
| 5. Demo (b): Call connects | 1:00 | 5 | Alonso | 11 |
| 6. Demo (b): Live call with Tessa | 1:05 | 105 | Mario (+ Tessa) | 136 |
| 7. Demo (b to c): Processing wait | 2:50 | 15 | Alonso | 31 |
| 8. Demo (c): The table and Mario's three links | 3:05 | 30 | Mario | 49 |
| 9. Demo (d, e): Nova Recruiter guest and Claude mediating | 3:35 | 27 | Alonso | 51 |
| 10. Slide 4: Business | 4:02 | 24 | Alonso | 53 |
| 11. Slide 5: Next steps and close | 4:26 | 20 | Mario | 44 |
| **Total** | **0:00 to 4:46** | **286 (4:46)** | **Mario + Alonso** | **506** |

- **Section totals:** Slides 1 to 3 = 44s; Live demo = 198s (3:18, including 1:45 for the Tessa call); Slides 4 and 5 = 44s; Full pitch = 4:46.
- **Speaker split:** Mario 328 of 506 words; Alonso 178 of 506 words (over one third of all spoken words).
- **Exact opening hook:** "You need them. They don't need you."
- **Exact final sentence:** "Orbit forms circles where nobody asks a favour."
- **Voice-call fallback line:** "Venue audio dropped Tessa, so I am clicking Replay a saved interview and running Claude's live matching from here."
- **Hard clock rule:** If Tessa's call finishes after **3:00**, show only Graham's link, then click `"Open seat"` at the bottom right and `"First meeting"`, and switch back to Tab 1 (Slide 4) by **4:02**.

---

### Word for word

**0:00 to 0:15 (15s) | Mario | 32 words**
`[Tab 1 at localhost:3000/deck (F for full screen, arrow keys to move), Slide 1 on screen. Pause one beat after "They don't need you."]`
You need them. They don't need you. Networking fails because it is bilateral. In Nova's simulated survey, all 200 profiles can mentor, yet only 64 of 415 relationships feel open to asking.

**0:15 to 0:29 (14s) | Mario | 34 words**
`[Right arrow to Slide 2]`
Xosé Manuel's quote is on the organisers' own challenge slide. He fears being a bother, yet holds thirty years someone needs. 80 of 200 want to change jobs. Only 20 call LinkedIn most useful.

**0:29 to 0:44 (15s) | Mario | 33 words**
`[Right arrow to Slide 3. At the end, switch to Tab 2.]`
Hospitals use paired kidney exchange, part of the 2012 economics Nobel. Gravity pairs two people. Beside it, Orbit forms circles of 3 to 5 where nobody asks a favour. Alonso, show Nova House.

**0:44 to 1:00 (16s) | Alonso | 32 words**
`[Tab 2: /present?open=1, Nova House as a still with "200 members. 54 circles." At the end, right arrow or clicker: /interview opens with "Mario" prefilled.]`
This is Nova House with all 200 members. Claude judged 952 links with reasons across the community. Our solver could use 634, forming 54 circles: 26 complete, 28 with one open seat.

**1:00 to 1:05 (5s) | Alonso | 11 words**
`[On /interview, click "Start the interview". Stop speaking before Tessa starts.]`
Now Mario joins as member 201 with Tessa, our voice interviewer.

**1:05 to 2:50 (105s) | Mario and Tessa | 136 Mario words (+ ~47s Tessa turns and pauses)**
`[Tessa's animated orb, live captions, and "Your profile" panel on screen. Nobody talks over the call. Fallback if audio fails after 10s: click "Replay a saved interview".]`

`[Tessa Q1: asks what Mario is working on]`
Mario (30 words): Technical founder in Madrid, twenties, five years in software. I code B2B software using AI agents with a small team. We have our first paying customers and haven't raised yet.

`[Tessa Q2: asks what he needs help with]`
Mario (29 words): Two things. Turning our first paying customers into repeatable B2B sales instead of selling everything myself, and preparing our first seed round in Spain over the next six months.

`[Tessa Q3: asks who he would want to meet for that]`
Mario (25 words): I'd love to meet a founder who scaled and sold a B2B software company, and a founder who recently closed a seed round in Spain.

`[Tessa Q4: asks what companies or teams he is curious about]`
Mario (22 words): B2B software companies that moved from founder-led sales to a real sales team, and seed funds actively investing in Spain right now.

`[Tessa Q5: asks what he could help someone else with]`
Mario (11 words): Honestly, I'm still early. I don't have a big playbook yet.

`[Tessa pushes back using a number from the 200 members and asks for a concrete skill]`
Mario (19 words): Fair point. I can sit down with a founder and review their AI agent architecture or an early MVP.

`[Tessa wraps the call. App transitions automatically to the processing screen.]`

**2:50 to 3:05 (15s) | Alonso | 31 words**
`[Processing screen displays "Reading your interview transcript", "Building your profile", "Checking fit across 200 members", "Placing you in a circle".]`
Claude reads the transcript and builds Mario's profile live. The same judge checks his fit across 200 members. Our solver places him in a circle, and every link carries Claude's reason.

**3:05 to 3:35 (30s) | Mario | 49 words**
`[The app opens the stage view on its own: "Mario sits down with 4 people", over the 3D table, with who each person is. Right arrow three times: Graham → Mario, Natalia → Mario, Mario → Graham, each with Claude's reason. If the handover does not happen, click "Present" at the top of the result page.]`
I sit down with four people. Graham scaled and sold a B2B company, so he helps me make sales repeatable, and Claude says why. Natalia closed a seed round in Spain. And what Tessa dug out when I undersold myself: I review Graham's AI agents. Nobody asks a favour.

**3:35 to 4:02 (27s) | Alonso | 51 words**
`[Right arrow: "Luis fits. Invitation drafted." (Vicente's need, the Nova Recruiter search with 500 profiles and the top five, Luis Z. at 83%). Then right arrow: "Claude runs the first meeting" (mock-up). Switch to Tab 1 at the end.]`
One seat stays open. Vicente, a Valencia CFO, needs industrial peers. Nobody inside fits. Claude searched Nova Recruiter through the MCP and picked Luis Z., an industrial CFO in Sevilla. The invite stays a draft.

`[Right arrow]`
Then Claude mediates their first meeting with a brief on everyone. That part is a mock-up.

**4:02 to 4:26 (24s) | Alonso | 53 words**
`[Tab 1, right arrow to Slide 4]`
Now the business. 100 of 200 would not pay personally, so we propose communities pay: Nova first beside Gravity, then alumni networks and companies. For growth, 28 of 54 circles have an open seat, drawing guests from Nova Recruiter. Why now? Models can interview and judge fit, while AI messages broke cold asks.

**4:26 to 4:46 (20s) | Mario | 44 words**
`[Right arrow to Slide 5. Pause one beat before "Gravity pairs two people."]`
Orbit runs live in English and Spanish, with no real users yet. 27 open seats are unsearched, invites are unsent, mediation is mocked. Next: pilot one Nova cohort and measure needs met. Gravity pairs two people. Orbit forms circles where nobody asks a favour.

## Questions the jury may ask

**1. How is this different from Gravity?**
Gravity pairs two people each week for open discovery. Orbit sits beside it for specific needs where a direct swap fails. Closing a circle of 3 to 5 lets everyone give and receive without asking a favour.

**2. The data is simulated. How do you know it works?**
We do not yet. The survey is simulated and we have no real users. Today only the working software pipeline is proven. Our next step is one real Nova cohort to measure meetings held and needs met.

**3. Who pays?**
Communities pay, not individual members, because 100 of 200 simulated respondents would not pay personally. We propose a community fee starting with Nova, where Orbit supports retention and recruits through open seats, then alumni networks and companies.

**4. What if a circle member does not deliver?**
Circles of 3 to 5 make commitment visible, and each brief states what you give up front. Accountability tracking is not built yet. In the pilot, a check after meeting one catches dropouts and rebuilds the circle.

**5. Why would the outside guest say yes?**
Cold spam asks for a favour. Here a human reviews an invite to a real circle that needs their expertise and promises a matched return after a short call. Invites are drafts today, so acceptance is untested.

**6. How does Claude link-judging scale from 200 profiles to 25,000 Nova members?**
Today, for each need Claude reads the full cached offer catalogue and returns up to six reasoned matches. That works at 200 members. At 25,000, a retrieval step must shortlist offers before Claude judges. Not built yet.

**7. Why use a voice call and Claude instead of a form and embeddings?**
Forms collect vague tags, and people undersell what they can give. Tessa pushes back live to uncover real offers, and Claude judges whether one career truly meets another need with a reason. Embeddings measure similarity, not complementary exchange.

**8. What happens to the 22 members who are not placed yet?**
They wait for the next batch or seed new open circles that pull matched guests through Nova Recruiter. Meanwhile they keep using Gravity each week. Automatic rolling placement across cohorts is not built yet.

## Risks

1. **Tessa's live call runs past 3:00 or stalls on stage audio:** rehearse Mario's 10 to 15 second answers, click `Replay a saved interview` if audio stalls for 10 seconds, and enforce the 3:00 cut (one link, then the guest and the meeting).
2. **The 3D house does not load after the interview:** the page offers the 2D house; `/present` (still images, nothing 3D) tells the same story and is the fallback.
3. **Opening slides steal time from the live demo:** keep one entrance per slide with zero mid-slide clicks and cross into Tab 2 by 0:45.
4. **Simulated survey answers sound like validated demand:** say "simulated" aloud on Slide 1 (the slides no longer carry a simulated-data footnote, so the spoken word is the only caveat), and state clearly on Slide 5 that there are no real users yet.
5. **Nova jurors hear Orbit as a replacement for Gravity:** state explicitly on Slides 3 and 4 that Orbit sits beside Gravity as a group format for specific needs while Gravity keeps weekly 1-on-1 discovery.
