# Orbit: pitch script

The short version to read on stage, step by step, is [guion.md](guion.md). This file keeps the background: timing, narrative, questions and risks.

Five minutes for slides and live demo together. Two speakers: Mario and Alonso. The deck is `pitch/orbit-deck.pdf` (the file to upload) and, on stage, the same slides live at `/deck` in the app.

Every spoken block below matches the final five slides in `data/deck.json` and the live `/interview` and `/house` flow. Every dataset and solver figure was recomputed from `scripts/kit.py stats` and `data/` on 12 Dec 2026.

## On stage

- Before you start: `npm run demo -- reset`.
- Tab 1 (`Cmd+1`): `http://localhost:3000/deck`. `F` for full screen, arrow keys or a clicker to move, `1` to `5` to jump. Do not click the `Open live demo` button on Slide 3 on stage (that link is for remote readers of the PDF and opens Vercel); switch to Tab 2 with `Cmd+2`.
- Tab 2 (`Cmd+2`): `http://localhost:3000/interview`, with "Mario" prefilled. When Tessa closes the call the app shows the four placement steps and goes to `/house` by itself: the arrival at Nova House plays (about 16 seconds) and ends on the Circle section, which is the member's app (Circle, Members, Calendar, Meeting; "Find a guest" on the open seat).
- For questions: stay in `/house`. Circle › "Whole circle" shows every link, Members has each profile, and the open seat opens the Nova Recruiter search.
- Rehearse with a stopwatch. The plan is 4:43, and it holds only if each interview answer stays one breath (about 5 seconds).
- Mario plays a software engineer at a big company in Madrid who wants to join a startup (since 12 Dec, late; he played a technical founder before). His circle, guest and deck are unchanged; only his card, his three links and the briefs that mention him changed. A typed run of his lines against the live English and Spanish agents asked the five questions plus the push-back and nothing else.

## Narrative

**Arc:** Open with the bilateral flaw and the supply paradox in Nova's simulated dataset, ground it in Rafael C. (R004) in Madrid who hates asking for favours despite having real mentoring to give, then introduce Orbit's three-step loop beside Gravity (Tessa's voice interview, Claude judging fit with reasons, our solver and Nova Recruiter closing the loop). Spend 3:10 in the live product (voice interview, placement steps, 3D arrival at Nova House, Circle table, Nova Recruiter guest, and the Meeting preview), before closing on the four-step proposed business loop and honest pilot plan.

**Single idea for the jury room:** Circular exchange for professional networks: beside Gravity's weekly pairs, Orbit forms circles of 3 to 5 where everyone gives and receives so nobody asks a favour, and every open seat recruits through Nova Recruiter.

**Slide order:** Problem, User, Product, Business, Next matches the PDF rubric, clears Slides 1 to 3 in 46 seconds, and lets the live demo carry half the score.

**Final hook line:** You need them. They don't need you.

## Script

### Timing

| Block | Start | Seconds | Speaker | Words |
|---|---:|---:|---|---:|
| 1. Slide 1: Problem | 0:00 | 15 | Mario | 34 |
| 2. Slide 2: User (R004) | 0:15 | 15 | Mario | 36 |
| 3. Slide 3: Product | 0:30 | 16 | Mario | 37 |
| 4. Demo: start the interview | 0:46 | 6 | Alonso | 11 |
| 5. Demo: live call with Tessa | 0:52 | 100 | Mario + Tessa | 64 |
| 6. Demo: placement steps | 2:32 | 15 | Alonso | 31 |
| 7. Demo: arrival at Nova House | 2:47 | 16 | Alonso | 32 |
| 8. Demo: the table and Mario's three links | 3:03 | 25 | Alonso | 58 |
| 9. Demo: open seat and Nova Recruiter guest | 3:28 | 20 | Alonso | 35 |
| 10. Demo: Claude mediates the meeting (mock-up) | 3:48 | 8 | Alonso | 16 |
| 11. Slide 4: Business | 3:56 | 26 | Alonso | 57 |
| 12. Slide 5: Next steps and close | 4:22 | 21 | Mario | 46 |
| **Total** | **0:00 to 4:43** | **283** | **Mario + Alonso** | **457** |

- **Section totals:** Slides 1 to 3 = 46s; live demo = 190s (3:10, including 100s for the Tessa call); Slides 4 and 5 = 47s; full pitch = 4:43.
- **Speaker split:** Mario 217 of 457 words; Alonso 240 of 457 words (Tessa's turns not counted).
- **Exact opening hook:** "You need them. They don't need you."
- **Exact final sentence:** "In an Orbit circle, asking for help never feels like begging."
- **Voice-call fallback line:** "Venue audio dropped Tessa, so I am clicking Replay a saved interview and running Claude's live matching from here."
- **Hard clock rule:** Check the clock when Tessa closes the call (target 2:32). If it ends past 2:47, skip the Meeting preview (saves 8s) and hover only Graham and 'You help' at the table (saves ~8s). If it ends past 3:04, also skip the live Nova Recruiter search clicks (name Luis Z. in one sentence from the Open seat card) and hit Cmd+1 by 4:10 at the latest so Slides 4 and 5 (47s together) always finish before 5:00. If audio stalls for 10 seconds during the call, click 'Replay a saved interview' immediately.
- **Mario's interview lines, to remember:** Big-company dev to startup · (Pick / Seed run) · (Sold / Seed) · (B2B / Seed Spain) · Only big companies → AI prototypes + why engineers join.

---

### Word for word

**0:00 to 0:15 (15s) | Mario | 34 words**
`[Tab 1 (localhost:3000/deck) · Slide 1: Problem]`

You need them. They don't need you. Networking fails because it is bilateral. In Nova's simulated survey, 200 of 200 say they can mentor, yet only 64 of 415 relationships are open to asking.

**0:15 to 0:30 (15s) | Mario | 36 words**
`[Tab 1 (localhost:3000/deck) · Slide 2: User (Rafael C., R004). Press Right Arrow to move to Slide 2.]`

Meet Rafael. He needs a mock system design interview, and he can mentor career changers. The person who could interview him has no use for what he can give, so asking feels like begging a favour.

**0:30 to 0:46 (16s) | Mario | 37 words**
`[Tab 1 (localhost:3000/deck) · Slide 3: Product (3 steps, circle diagram, and 'Open live demo' button). Press Right Arrow to move to Slide 3.]`

Beside Nova's weekly Gravity pairs, Orbit forms circles of 3 to 5 where everyone gives and receives. Tessa interviews you, Claude judges fit, our solver closes the loop, and Nova Recruiter finds guests. Alonso, open the interview.

**0:46 to 0:52 (6s) | Alonso | 11 words**
`[Tab 2 (localhost:3000/interview) · Interview lobby with 'Mario' prefilled. Press Cmd+2 to switch to Tab 2 and click 'Start the interview'.]`

Now Mario joins as member 201 with Tessa, our voice interviewer.

**0:52 to 2:32 (100s) | Mario + Tessa | 64 words**
`[Tab 2 (localhost:3000/interview) · Live call: Tessa's animated orb, live captions, and 'Your profile' filling in live. Let Tessa run the call; if audio fails for 10 seconds, click 'Replay a saved interview'.]`

`[Tessa asks what Mario is working on these days]`

Mario (13 words): Software engineer at a big company in Madrid. Want to join a startup.

`[Tessa asks what he needs a hand with right now]`

Mario (11 words): Two things: picking the right startup. How a seed startup runs.

`[Tessa asks who he wishes he could sit down with]`

Mario (12 words): Two founders: one built and sold software. One just raised a seed.

`[Tessa asks what kind of companies or teams he is curious about]`

Mario (9 words): Two kinds: early B2B software. Seed startups in Spain.

`[Tessa asks what he would be happy helping someone else with]`

Mario (7 words): Not much, I only know big companies.

`[Tessa pushes back with a number from the 200 members and asks for something concrete]`

Mario (12 words): Well, I can review AI prototypes and tell founders why engineers join.

`[Tessa closes the call by herself]`

**2:32 to 2:47 (15s) | Alonso | 31 words**
`[Tab 2 (localhost:3000/interview) · Placement steps ticking with chimes ('Reading your interview transcript', 'Building your profile', 'Checking fit across 200 members', 'Placing you in a circle', then 'You are in')]`

Claude reads the transcript and builds Mario's profile live. The same judge checks his fit across 200 members. Our solver places him in a circle, and every link carries Claude's reason.

**2:47 to 3:03 (16s) | Alonso | 32 words**
`[Tab 2 (localhost:3000/house) · 16-second 3D arrival: door of Nova House, top-down view (200 members, 54 circles), and Mario's avatar walking into room R2 Milan]`

This is Nova House with all 200 members. Claude judged 952 links with reasons across the community. Our solver could use 634, forming 54 circles: 26 complete, 28 with one open seat.

**3:03 to 3:28 (25s) | Alonso | 58 words**
`[Tab 2 (localhost:3000/house) · Circle section in R2 Milan: 3D table with 'They help you' (Graham, Natalia), 'You help' (Graham), and 'Open seat' card. Hover Graham, Natalia, and 'You help' as you mention each link to display Claude's reasons.]`

Mario sits down with four people. Graham built and sold a software company, so he helps Mario pick a startup, and Claude says why. Natalia closed a seed round and shows how a startup runs. And what Tessa dug out when he undersold himself: Mario reviews Graham's AI prototype and says why engineers join. Nobody asks a favour.

**3:28 to 3:48 (20s) | Alonso | 35 words**
`[Tab 2 (localhost:3000/house) · 'Find a guest for the open seat': 'Search written by Claude', 3 search ticks, '500 profiles · best 5', 'Claude's pick' Luis Z. (83% match), draft 'Invitation', then seated as 'Guest · invited'. Click 'Find a guest', click 'Search Nova Recruiter', then click 'Invite Luis' to seat him as a draft.]`

One seat stays open. Vicente, a Valencia CFO, needs industrial peers. Nobody inside fits. Claude searched Nova Recruiter through the MCP and picked Luis Z., an industrial CFO in Sevilla. The invite stays a draft.

**3:48 to 3:56 (8s) | Alonso | 16 words**
`[Tab 2 (localhost:3000/house) · 'Meeting' section: Google Meet style mock-up labelled 'Preview' with Claude as mediator. Click 'Meeting' in the sidebar.]`

Then Claude mediates their first meeting with a brief on everyone. That part is a mock-up.

**3:56 to 4:22 (26s) | Alonso | 57 words**
`[Tab 1 (localhost:3000/deck) · Slide 4: Business (100 of 200, Why now, 4-step Proposed business loop). Press Cmd+1 to return to Tab 1 and press Right Arrow to move to Slide 4.]`

Communities pay, not members. 100 of 200 would not pay at all. Our proposed loop: Nova first beside Gravity, then alumni and companies. Members get help, open seats recruit through Nova Recruiter, and guests join with a circle already waiting. Why now? AI can now interview by voice and judge fit, while AI spam broke cold asks.

**4:22 to 4:43 (21s) | Mario | 46 words**
`[Tab 1 (localhost:3000/deck) · Slide 5: Next steps (variant a: 'Next: pilot one Nova cohort', plus Tessa live interview screenshot). Press Right Arrow to move to Slide 5.]`

Next: pilot one Nova cohort. We have no real users yet. Interview live Nova members with Tessa, search the 27 unsearched seats and send real invites, and replace the meeting mock-up to count needs met. In an Orbit circle, asking for help never feels like begging.

### Slide 5 alternatives

If `next.choice` in `data/deck.json` changes before stage, swap Block 12 for the matching 21-second block below. Total pitch time stays 4:43.

**Variant b: Finish the product loop (`Next: close the product gaps`) | 21s | Mario | 47 words**

Next: close the product gaps. We have no real users yet. Run the 27 unsearched guest queries, turn draft invites into real outreach with review, and replace the meeting mock-up to build live mediation and test. In an Orbit circle, asking for help never feels like begging.

**Variant c: Test three risky assumptions (`Next: test three real hypotheses`) | 21s | Mario | 45 words**

Next: test three real hypotheses. We have no real users yet. Prove Tessa surfaces real offers, search 27 unsearched seats to measure guest invite acceptance, and replace the meeting mock-up to track needs met. In an Orbit circle, asking for help never feels like begging.

**Variant d: Scale to full Nova network (`Next: scale from 200 to 25,000+`) | 21s | Mario | 47 words**

Next: scale from 200 to over 25,000. We have no real users yet. Add retrieval before Claude judges, automate the 27 unsearched seats and unsent invites, and replace the meeting mock-up to seat the 22 unplaced. In an Orbit circle, asking for help never feels like begging.

## Questions the jury may ask

**1. How is this different from Gravity?**
Gravity pairs two people each week for open discovery. Orbit sits beside it for specific needs where a direct swap fails. Closing a circle of 3 to 5 lets everyone give and receive without asking a favour.

**2. The data is simulated. How do you know it works?**
We do not yet. The survey is simulated and we have no real users. Today only the working software pipeline is proven. Our next step is one real Nova cohort to measure meetings held and needs met.

**3. Who pays?**
Communities pay, not individual members, because 100 of 200 simulated respondents would not pay at all. We propose a per-seat community fee starting with Nova, where Orbit keeps members active beside Gravity and recruits through open seats, then alumni and companies.

**4. What if a circle member does not deliver?**
Circles of 3 to 5 make commitment visible, and each brief states what you give up front. Accountability tracking is not built yet. In the pilot, a check after meeting one catches dropouts and rebuilds the circle.

**5. Why would the outside guest say yes?**
AI spam broke cold asks because they demand a favour. Here a human reviews an invite to a real circle that needs their expertise, so guests join with a circle already waiting after a short call. Invites stay drafts today, so acceptance is untested.

**6. How does Claude link-judging scale from 200 profiles to 25,000 Nova members?**
Today, for each need Claude reads the full cached offer catalogue and returns up to six reasoned matches. That works at 200 members. At 25,000, a retrieval step must shortlist offers before Claude judges. Not built yet.

**7. Why use a voice call and Claude instead of a form and embeddings?**
Forms collect vague tags, and people undersell what they can give. Tessa pushes back live to uncover real offers, and Claude judges whether one career truly meets another need with a reason. Embeddings measure similarity, not complementary exchange.

**8. What happens to the 22 members who are not placed yet?**
They wait for the next batch or seed new open circles that pull matched guests through Nova Recruiter. Meanwhile they keep using Gravity each week. Automatic rolling placement across cohorts is not built yet.

## Risks

1. **Tessa's live call runs late or stalls on stage audio:** rehearse Mario's one-breath answers, click `Replay a saved interview` if audio stalls for 10 seconds, and follow the hard clock rule above.
2. **The 3D house does not load after the interview:** `/house` draws the circle in 2D by itself and every other section works the same; `Skip` in the corner ends a slow arrival.
3. **Opening slides steal time from the live demo (or someone clicks `Open live demo` on Slide 3):** keep one entrance per slide with zero mid-slide clicks, leave the Slide 3 button for PDF readers, and cross into Tab 2 via `Cmd+2` by 0:46.
4. **Simulated survey answers sound like validated demand:** say "simulated" aloud on Slide 1 (the slides carry no simulated-data footnote, so the spoken word is the only caveat), frame Slide 4 explicitly as a proposed loop, and state clearly on Slide 5 that there are no real users yet.
5. **Nova jurors hear Orbit as a replacement for Gravity:** state explicitly on Slides 3 and 4 that Orbit sits beside Gravity as a group format for specific needs while Gravity keeps weekly 1-on-1 discovery.
