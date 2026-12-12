# Orbit: Stage Pitch Script (Mario & Alonso)

**Team:** Tokenmaxxers (Mario & Alonso)
**Target Slot:** `4:45` (15 seconds buffer inside the `5:00` limit) + `3:00` Q&A
**Stage Flow:** Slides 1 to 3 (`/pitch`, Mario) -> Live Voice Interview (`/interview`, Mario) -> 3D Nova House (`/house-3d`, Alonso) -> Slides 4 to 5 (`/pitch`, Alonso -> shared close with Mario)

---

## Pre-Stage Setup & Fallback Checklist

1. Run `npm run demo -- reset` so Mario (`R201`) is cleared and `/interview` starts fresh.
2. Open two Chrome windows or tabs in full screen:
   - **Tab 1 (`Cmd+1`):** `http://localhost:3000/pitch` (press `F` for full screen; `Right Arrow` or `Space` advances slides `1` to `5`).
   - **Tab 2 (`Cmd+2`):** `http://localhost:3000/interview` (`"Mario"` already prefilled; microphone permission granted and tested).
   - *(Backup Tab 3 for Q&A: `http://localhost:3000/admin` or `/house-3d?step=2`.)*
3. **Know the `/house-3d` auto-play timing:**
   - Finishing `/interview` automatically routes to `/house-3d?interview=iv_...` and plays Scenes 1 to 4 automatically:
     - **Scene 1 (Entrance):** `7.7s` (door opens, Mario walks inside)
     - **Scene 2 (House Overview, 54 circles):** `3.0s` aerial pass
     - **Scene 3 (Walk to R2 | Milan, Circle C38):** `12.4s`
     - **Scene 4 (Exchanges):** stops automatically (`~23s` after entering `/house-3d`)
     - Press `Space` -> **Scene 5 (Lobby Guest: Luis Z.)** -> click Luis Z.'s card to open the unsent invitation draft -> close or press `Space` -> **Scene 6 (Claude Mediator mock-up)**
4. **Hard Clock Cut Rule:**
   - If the live interview finishes **after `2:35`**, Alonso highlights only `Graham -> Mario` and `Mario -> Graham` in Scene 4 (10 seconds), presses `Space` for Luis Z. (12 seconds), `Space` for Mediator (8 seconds), and switches back to Tab 1 (`/pitch` Slide 4) by **`3:55`** latest so Slides 4 and 5 finish cleanly before `4:55`.

---

## Pacing Overview

| Block | Time | Duration | Speaker | On Screen |
|---|---:|---:|---|---|
| 1. Slide 1: Problem | `0:00 - 0:17` | 17s | **Mario** | `/pitch` Slide 1 |
| 2. Slide 2: User (`R127`) | `0:17 - 0:32` | 15s | **Mario** | `/pitch` Slide 2 |
| 3. Slide 3: Product & Orbit | `0:32 - 0:48` | 16s | **Mario** | `/pitch` Slide 3 |
| 4. Live Voice Interview (Tessa) | `0:48 - 2:18` | 90s | **Mario** (+ Tessa) | `/interview` |
| 5. Processing & Claude Pipeline | `2:18 - 2:32` | 14s | **Alonso** | `/interview` building steps |
| 6. 3D Nova House Arrival (Scenes 1-3) | `2:32 - 2:56` | 24s | **Alonso** | `/house-3d` auto-play |
| 7. Circle C38 Exchanges (Scene 4) | `2:56 - 3:16` | 20s | **Alonso** | `/house-3d` Scene 4 |
| 8. Nova Recruiter Guest (Scene 5) | `3:16 - 3:33` | 17s | **Alonso** | `/house-3d` Scene 5 + Draft |
| 9. Claude Mediator Mock-up (Scene 6) | `3:33 - 3:45` | 12s | **Alonso** | `/house-3d` Scene 6 |
| 10. Slide 4: Business | `3:45 - 4:17` | 32s | **Alonso** | `/pitch` Slide 4 |
| 11. Slide 5: Next Steps & Shared Close | `4:17 - 4:45` | 28s | **Alonso -> Mario** | `/pitch` Slide 5 |
| **Total** | **`0:00 - 4:45`** | **285s** | **Mario + Alonso** | **Slides: 1:48 · Demo: 2:57** |

---

## Act I: Problem, User & Product (`0:00 - 0:48`)

### `0:00 - 0:17` (17s) · Mario · Slide 1: Problem
`[Tab 1: /pitch, Slide 1 on screen. Look directly at the judges. Pause one full beat after "They don't need you."]`

> "You need them. They don't need you."
>
> *(1-second pause)*
>
> "Networking fails because it is bilateral. In Nova's simulated survey of 200 professionals, all 200 can offer help, yet only 64 of 415 existing relationships feel safe to ask. Meanwhile, 91 of 200 are flooded with AI-written messages, and only 20 call LinkedIn most useful."

### `0:17 - 0:32` (15s) · Mario · Slide 2: User
`[PRESS Right Arrow -> Slide 2]`

> "This is not a LinkedIn tech crowd. Only 24 of 200 work in tech, with a median of 12 years experience. Meet Xosé Manuel from your own challenge slide: 30 years in aluminium die casting in Vigo. He has rare knowledge someone needs, yet won't message anyone because he refuses to feel like a bother."

### `0:32 - 0:48` (16s) · Mario · Slide 3: Product
`[PRESS Right Arrow -> Slide 3]`

> "Hospitals solved bilateral failure with paired kidney exchange. We brought that mechanism to networking. Gravity pairs two people each week. Right beside it, **Orbit** forms closed circles of 3 to 5 where everyone gives and receives, so nobody asks a favour. Let's run it live. I'm joining the 200 members right now as member 201."

`[SWITCH TO TAB 2 (Cmd+2): /interview with "Mario" prefilled]`

---

## Act II: Live Demo, Voice Interview into 3D Nova House (`0:48 - 3:45`)

### `0:48 - 2:18` (90s) · Mario (+ Tessa) · Live Voice Interview
`[START INTERVIEW: Click "Start the interview". Keep answers to 10-12 seconds each. Do not talk over Tessa.]`

> **Voice Fallback Cue (if venue mic or WebRTC fails after 8-10 seconds):**
> *"Venue audio dropped Tessa, so I'm clicking Replay a saved interview to feed the same transcript straight into Claude's live matching."*
> *(Click `Replay a saved interview`, or type in the text chat panel if mid-call.)*

- **`[Tessa Q1: asks what Mario is working on]`**
  > **Mario:** "I'm a technical founder in Madrid, five years in software. I build B2B software with AI agents. We have our first paying customers and haven't raised yet."

- **`[Tessa Q2: asks what he needs help with]`**
  > **Mario:** "Two things: turning first customers into repeatable B2B sales instead of selling everything myself, and preparing our first seed round in Spain within six months."

- **`[Tessa Q3: asks who he wishes he could sit down with]`**
  > **Mario:** "A founder who scaled and sold a B2B software company, and a founder who recently closed a seed round in Spain."

- **`[Tessa Q4: asks what companies or teams he is curious about]`**
  > **Mario:** "B2B software teams that moved past founder-led sales, and seed funds actively investing in Spain right now."

- **`[Tessa Q5: asks what he would be happy helping someone else with]`**
  > **Mario:** "Honestly, I'm still early. I don't feel like I have a big playbook to share yet."

- **`[Tessa pushes back, citing demand across the 200 members, and asks for a concrete skill]`**
  > **Mario:** "Fair point. I can sit down with a founder to review an AI agent architecture or an early MVP, and give a frank view on attracting young technical co-founders."

`[Tessa closes the call. The app automatically advances to the processing screen.]`

### `2:18 - 2:32` (14s) · Alonso · Processing Screen & Architecture
`[Steps tick through with chimes: Reading transcript -> Building profile -> Checking fit across 200 members -> Placing you in a circle.]`

> "Notice what Tessa, powered by Claude Sonnet, just did: when Mario undersold himself, she pushed back until she uncovered a concrete offer. Right now Claude converts that transcript into dataset row 201, judges his needs and offers free-text against all 200 members, and runs our deterministic cycle solver."

### `2:32 - 2:56` (24s) · Alonso · `/house-3d` Auto-Arrival (Scenes 1-3)
`[App routes automatically to /house-3d?interview=iv_... Do not touch keys while the 23-second arrival plays.]`

- **`2:32 - 2:40` (Scene 1: Entrance):**
  > "We arrive directly inside our 3D twin of this exact office, Nova House Madrid. Mario walks through the front door as member 201."

- **`2:40 - 2:44` (Scene 2: Aerial House Overview, 54 circles):**
  > "Across the 200 simulated profiles, Claude judged 952 candidate links; our solver used 634 to form 54 circles, 26 complete and 28 with one open seat, seating 178 of 200 members."

- **`2:44 - 2:56` (Scene 3: Walk into R2 | Milan, Circle C38):**
  > "Now Mario walks into Room R2 Milan, Circle C38, sitting down with four real dataset profiles: Vicente, a Valencia CFO; Raúl, a founder and investor; Graham, an exited B2B founder; and Natalia, a Barcelona seed CEO."

### `2:56 - 3:16` (20s) · Alonso · `/house-3d` Scene 4: Exchange Arrows
`[Auto-play stops on Scene 4. Hover or click Graham -> Mario, Natalia -> Mario, and Mario -> Graham in the right panel to show Claude's one-line reasons.]`

> "Every arrow carries Claude's one-line reason. Graham scaled and sold a B2B company, so he helps Mario build repeatable sales. Natalia closed a Spanish seed round, so she guides his fundraise. And here is what Tessa dug out: Mario reviews Graham's AI agents and advises him on attracting young technical co-founders. Everyone gives. Everyone receives. Nobody asks a favour."

### `3:16 - 3:33` (17s) · Alonso · `/house-3d` Scene 5: Nova Recruiter MCP Guest
`[PRESS Space -> Scene 5 (Lobby). Click Luis Z.'s card to open the unsent invitation draft.]`

> "Notice one amber arrow: Vicente, our Valencia CFO, needs industrial CFO peers. Nobody inside the 200 fits. So Claude wrote search criteria and queried **Nova Recruiter through the MCP**. From 500 public profiles, it selected Luis Z., an industrial CFO at Plastic Energy in Sevilla, an 83% match. His invite stays an unsent draft: not a cold favour, a waiting circle that needs him and will match his own need after a two-minute call."

### `3:33 - 3:45` (12s) · Alonso · `/house-3d` Scene 6: Claude Mediator Mock-up
`[Close draft / PRESS Space -> Scene 6 (Claude, mediator).]`

> "Finally, once confirmed, Claude mediates their 30-minute kick-off call holding a personal brief on what each member gives, receives, and settles. We label this honestly: this mediator screen is a mock-up today."

`[2D / Still Fallback Cue (if WebGL lags): Open /house for the 2D floor plan or /present for full-screen stills with the identical narration.]`

`[SWITCH BACK TO TAB 1 (Cmd+1): /pitch -> PRESS Right Arrow to Slide 4]`

---

## Act III: Business, Next Steps & Shared Close (`3:45 - 4:45`)

### `3:45 - 4:17` (32s) · Alonso · Slide 4: Business
`[Tab 1: /pitch Slide 4 on screen]`

> "Now the business. In the simulated survey, 100 of 200 would not pay personally, and 0 of 7 job seekers can. Charging individuals kills circle density. So **communities pay**, starting right here with Nova beside Gravity, then alumni networks and companies for internal mobility.
>
> Better yet, Orbit drives acquisition: 28 of 54 circles have an open seat, pulling vetted outsiders from Nova Recruiter into a circle already waiting for them.
>
> Why now? Frontier models can finally interview and judge messy career fit, right as AI spam broke cold outreach for 91 of 200 professionals."

### `4:17 - 4:45` (28s) · Alonso -> Mario · Slide 5: Next Steps & Shared Close
`[PRESS Right Arrow -> Slide 5]`

> **Alonso (`4:17 - 4:37`, 20s):** "Everything you just saw runs live in English and Spanish on real dataset rows and the Nova Recruiter MCP. We have no real users yet: 27 open seats await search, invites stay drafts, and meeting mediation is mocked. Our next step is concrete: pilot one real Nova cohort for 30 days, run live guest invites, and measure meetings held and needs actually met."
>
> **Alonso (`4:37 - 4:40`, 3s):** "Gravity pairs two people each week."
>
> *(Alonso turns slightly toward Mario. Half-second beat.)*
>
> **Mario (`4:40 - 4:45`, 5s):** "Orbit forms circles where nobody asks a favour. Thank you."

---

## Anticipated Jury Q&A (`3:00` Slot)

Keep every answer under **35 seconds**.

### Q1 (Cristian / Ramón, Nova): *"The 200 survey answers are simulated and you have no real users yet. How do you know circles actually work?"*
> **Suggested Speaker: Mario**
> "We don't yet, and we want to be direct about that. Because the 200 survey responses are simulated from real career paths, our 178 of 200 placement count proves the software pipeline works on realistic Spanish trajectories, not market demand. That is why our next step is a 30-day pilot with one real Nova cohort of 50 to 100 members, measuring three things: voice interview completion, how many circles hold their 30-minute kick-off call, and whether members report their specific need was met."

### Q2 (Ramón, Nova): *"We already run Gravity weekly at Nova. How is Orbit different from Gravity, and why would an outside guest from Nova Recruiter reply?"*
> **Suggested Speaker: Alonso**
> "Gravity is great for weekly serendipitous 1-on-1 discovery, and Orbit does not replace it. Orbit sits beside Gravity for concrete needs where a 1-on-1 swap breaks down because I need your exit experience and you don't need mine. Closing a circle of 3 to 5 removes the favour dynamic. And that is why an outside Nova Recruiter guest is far more likely to reply than to cold spam: a human-reviewed invite tells them a specific peer circle needs their exact expertise, and a two-minute interview matches what they need in return. Invites stay drafts today, so conversion is our first pilot metric."

### Q3 (Javier, Karumi & Eduardo, Claude Community): *"How do you evaluate link quality beyond vibes, why Claude instead of embeddings, and how does this scale to 25,000 Nova members?"*
> **Suggested Speaker: Mario**
> "Embeddings measure similarity, not complementary exchange: a founder needing repeatable B2B sales is semantically far from an executive who sold a SaaS company. In `src/lib/matching.ts`, Claude reads free-text needs against a prompt-cached catalog of free-text offers using a strict 3-to-5 rubric, rejecting generic mentoring and outputting a one-line concrete reason per edge, before deterministic code solves the directed cycles so graph constraints never hallucinate. For evaluation, `p11_conexiones_que_buscas` and `p25_que_te_hace_contestar` give us an external check to score sample links against stated criteria plus hand-labelled counts. To scale to 25,000 members, a retrieval pre-filter shortlists top sector, trajectory, and location candidates before Claude judges."
