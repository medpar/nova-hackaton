# Product

The single source of truth for what Tokenmaxxers is building. Agents read this before any product work; humans update it whenever a decision changes. Keep it short and current, and delete what stops being true.

**Status (Sat 12 Dec, evening): the app runs end to end locally and on Vercel (https://orbit-networking.vercel.app), in English and Spanish.** One flow: landing page, interview (voice and typed, one entry) with the give/get card, placement steps, the arrival at Nova House in 3D, and the member's app at `/dashboard` (circle with who helps whom, members and chat, calendar, the meeting with Claude as mediator, and the Nova Recruiter guest for the open seat). An admin for everything. `npm run smoke` proves the demo path (27 checks). Not yet verified: a live microphone call end to end, and a Nova Recruiter search run from the app after sign-in. On Vercel the interview is typed (Claude as the interviewer) until an ElevenLabs API key is set there.

## One-liner

For professionals who need help from people who need nothing from them, **Orbit** is a networking format that replaces the one-way ask with a circle: a short voice interview finds what you need and what you can give, and places you in a group of 3–5 where everyone gives something and receives something.

Pitch line: *Gravity pairs two people. Orbit forms circles where nobody has to ask a favour.*

## Problem and user

- **Who:** professionals with a concrete need (the pitch story is a job change) who do not ask because asking feels like begging. In the dataset, 80 of 200 want to change jobs and 41 of 200 want to prepare interviews with an insider.
- **The problem in their words:**
  - R188: "Sentirme un pesado. ¿Por qué me va a dedicar tiempo alguien que no me conoce de nada?"
  - R127: "No sé qué poner ni a quién escribir sin quedar como un pesado."
  - R004: "Pedir favores. […] Pedir para mí me da muchísimo apuro."
  - R015: "Grupos pequeños y estables, de 5 o 6 personas parecidas, que se vean una vez al mes. Y que alguien lo organice por mí."
- **Why today's networking fails:** it is bilateral and one-way. I need you; you do not need me. Yet supply exists: all 200 say they can mentor, 109 would introduce people from their network, 60 would review a CV and 53 would help prepare interviews. Only 64 of the 415 existing relationships carry enough trust to ask a favour.
- **Pre-check that circles exist (rule-based, no model, run 12 Dec):** 1,473 "I can give you what you need" links among the 200, forming 453 three-person circles and 166 reciprocal pairs; 138 of 200 people fall in at least one. Only 172 of those links are between people who already know each other. The real solver replaces this pre-check and must reproduce its own numbers.
- **Solver result (Claude-judged links, `data/stats.json`, recomputed 12 Dec):** 952 candidate links judged, 634 usable. 54 circles: 26 complete (14 of three, 4 of four, 8 of five) and 28 with one need still open. 178 of 200 members sit in a circle, 98 of them in a complete one; 22 are not placed yet.

Survey answers are simulated: these figures are hypotheses, not market evidence.

## What it does

1. **Voice screening (2–3 minutes).** A voice agent asks you the same questions the 200 answered in the survey, with follow-ups tailored to your case, and digs out what you can give, because people undersell that. The questions that matter for placement: situation (P1), challenge and goals (P9–P10), who you want to meet (P11), what you can offer (P22, P22b), target companies (P26).
2. **A new row and a give/get card.** Claude turns the transcript into a new member row with the same columns as `respuestas` (the next id, R201), plus structured needs, offers and constraints. The row is saved with our derived data, never inside the kit.
3. **Circle placement.** Claude judges each candidate link ("can B's offer really meet A's need?") with a one-line reason; a solver then forms groups of 3–5 in which every member gives to someone and receives from someone.
4. **Playground.** A 3D twin of Nova House with the 200 members already inside as avatars, one group per room. Complete and incomplete groups are both visible. Your avatar walks into its room; clicking a room shows who gives what to whom.
5. **Summary and meeting invite.** The room shows Claude's summary of the group and an invite to a 30-minute meeting. Claude is the meeting's mediator ("Claude Meetings" in Mario's notes) and holds a brief for each member: what they give, what they receive, and what to settle in the call. The mediated meeting itself is shown as a mock-up screenshot, labelled as a mock-up.
6. **Guests in the lobby: expanding the network.** For every incomplete group, Nova Recruiter supplies a real outside profile who fits it and could give what is missing, so the Nova network grows with people chosen for a specific group. Guests wait in the lobby of the house, each with a line to the room they would complete. Clicking a guest opens an invitation draft, never sent: "three members need what you know; tell us in a 2-minute voice interview what you need and we will find who gives it to you". The guest enters through the same voice intake, so each open room feeds Orbit's own growth.

- **Where Claude does the work:** the adaptive interview (Claude is the voice agent's model); turning free speech into a survey row and a card, and Spanish survey rows into cards; judging whether an offer truly meets a need (free text against free text); turning an unmet need into Nova Recruiter search criteria and choosing the guest; writing the group summary, the meeting invite, each member's brief and the invitation drafts.
- **How the dataset is used:** the 200 people are Orbit's first members. Their rows become give/get cards, the solver runs on them, and the live speaker joins as row 201, answering the same questions and placed among them. `p11_conexiones_que_buscas` and `p25_que_te_hace_contestar` are the external standard for the evaluation below.
- **How Nova Recruiter is used:** in batch, for every open room. Claude writes the search for each unmet need, Nova Recruiter returns profiles, and Claude reads their careers to pick the guest and explain what they could give. Outside profiles only show what someone can give; what they need is unknown until their own interview, which is what the invitation asks for.
- **Evaluation (expect "how do you know it works?"):** score a sample of links against what the receiver said they want (P11) and hand-label a subset; report agreement as a count.

## Demo script (the acceptance test)

Five minutes, live, by us with the dataset. No audience participation.

| # | Time | What the audience sees | Dataset rows / people involved | Status |
|---|---|---|---|---|
| 1 | 0:00–0:40 | The problem: one-way asks. Slide quote plus R188. | R188, R127 | Slides 1 to 3 at `/deck` (problem, user R004, product) |
| 2 | 0:40–1:10 | Nova House in 3D with 200 avatars already inside, in complete and incomplete groups, with counters. | All 200 | Built: the arrival at `/dashboard` opens on the whole house from above for about two seconds, with the member and circle counts, before the flight down to the street. 22 of the 54 circles are drawn as being in (72 people), so the house is not crowded |
| 3 | 1:10–2:40 | Mario does the screening live: the agent asks the survey's questions with a follow-up and surfaces what he can give; his row and card fill in on screen. | Mario as R201 | Built. Typed path verified live; voice needs a rehearsal with a microphone |
| 4 | 2:40–3:20 | Placement: Mario's character walks into a group; arrows show who gives what to whom, with the reason for each link. | Pinned room C38: R040, R176, R016, R017 | Built: the arrival ends at the table and becomes the Circle section of `/dashboard` (a "You give" or "You get" tag over each person; pointing at one lights the two people and shows Claude's reason) |
| 5 | 3:20–3:50 | Room view: Claude's summary, the 30-minute meeting invite, each member's brief, and the mock-up of Claude mediating the meeting. | Same | Built: Calendar and Meeting sections of `/dashboard`; the meeting is a Google Meet style preview with Claude writing in the chat |
| 6 | 3:50–4:30 | The lobby: guests from Nova Recruiter, each with a line to a room. One line leads to the speaker's room; we open that guest and their invitation draft. | C38 + saved search 3703 | Built for C38: "Find a guest" on the open seat shows Claude's search, the saved Nova Recruiter results and Luis Z., and "Invite" walks him into the room, where he waves from the open seat. Other open rooms have no guest yet |
| 7 | 4:30–5:00 | Business and close. | — | Slides 4 and 5 at `/deck` |

The script for both speakers (what each says on the slides and in the demo, with timings, 4:43 in total) is `pitch/script.md`. Where its timings differ from this table, the script wins. The deck is five slides at `/deck`, exported to `pitch/orbit-deck.pdf` with `npm run deck -- pdf`.

Fallback if the live demo breaks: typed input instead of voice, a saved transcript behind a button, cached placements, and the 1-minute video.

## Scope

- **In for Sunday:** steps 1–6 above on the demo path; cards and links for all 200, precomputed; a guest and invitation draft for the demo room (other open rooms as time allows, from Admin › Nova Recruiter); one evaluation number; an admin to view and edit members, circles, matching rules, the interview format, the voice agent, the demo run, keys and models.
- **In the member's app, kept inside Orbit:** a chat thread per circle member (nobody answers; "Draft with Claude" writes the opener from the match), a calendar (the circle's first meeting, 1:1s, the day at Nova House), and inviting the guest (saved as a draft).
- **Explicitly out:** accounts and passwords (the finished interview is the session), delivering messages or calendar invites outside the app, a working meeting mediator (the meeting screen is a preview), the four-week programme, audience participation, a Spanish Admin, Nova Recruiter calls from the voice agent, sending any invitation, any Nova Recruiter tool that sends or spends (contact reveal, campaigns, messages).
- **Rehearsal.** With "Skip the interview" on (Admin › Settings › Rehearsal), the lobby has a link that uses the saved demo answers and goes straight to `/dashboard`. The arrival plays once per interview (about 20 seconds; Skip in the corner ends it) and a reload opens the dashboard directly. Switch the link off before the stage run.

## Architecture

One Next.js app, run locally and deployed on Vercel. Precompute scripts turn the kit into cards, links and circles (derived data in its own folder, never under `kit_hackathon_networking/`); the app loads them, runs the live interview and re-solves placement for the new person.

- **Stack:** Next.js 16 (App Router) + TypeScript + Tailwind v4; ElevenLabs Agents for the interview, voice or typed in the same session, with `claude-sonnet-5-5` as the agent's model; the Claude API for cards, link judging, room text, briefs, the guest search and pick. If ElevenLabs cannot be reached, Claude plays the interviewer directly in text.
- **Models:** every Claude task defaults to `claude-haiku-5-5` to protect the credits. Each task's model can be changed in Admin › Settings; rerun the precompute with a larger model only if quality needs it.
- **Pages:** `/` landing, `/interview` (screening and placement steps), `/dashboard` (the arrival, then the member's app), `/admin`, plus the slides at `/deck` and `/pitch`. A finished interview sets the `orbit_session` cookie; `/dashboard` without it goes to `/interview`. While the demo is on in Admin, every interview takes the demo seat in the pinned room.
- **Where it runs:** local at `http://localhost:3000`, and on Vercel at https://orbit-networking.vercel.app (project `orbit-nova`, deployed with `vercel deploy --prod`; `.vercelignore` keeps secrets and private files out). A deployment's files are read-only, so there the runtime state (interviews, newcomers, the rooms they changed, Admin edits) is written to a temp folder and mirrored in Vercel's Runtime Cache; it is shared between functions but it is a cache, not a database. `/admin` and its API ask for `ADMIN_PASSWORD` when that variable is set.
- **Languages:** English and Spanish, chosen with the EN/ES switch (cookie `orbit_lang`). Interface text: `data/copy.json` and `data/copy.es.json` (Gemini). Cards, rooms and the guest in Spanish: `data/es/`, built by `npm run translate` (Claude Haiku); the English files stay the source of truth for who is where and the Spanish files only lend their text. One ElevenLabs agent per language (`data/agent.json`, `data/agent.es.json`), each with its own script and voice. A live newcomer's card and room are written in the language of their interview. Admin is English only.
- **Environment variables (names only):** `ANTHROPIC_API_KEY`; `ELEVENLABS_API_KEY` (set on Vercel; without it the app uses the logged-in ElevenLabs CLI, which only works locally); `ADMIN_PASSWORD` on a public deployment. The two keys can also be set in Admin, which stores them in git-ignored `data/local/`.
- **Text:** all interface copy is in `data/copy.json` (and `data/copy.es.json`), written with Gemini through the `agy` CLI.
- Checked 12 Dec on Mario's Mac: ElevenLabs CLI 1.9.0 is logged in and its agents offer the Claude 5.5 models. The workspace already has two unrelated agents; do not touch them.

### How Nova Recruiter data gets in

Two ways, same three steps. For the demo: in batch, from a Claude Code session already signed in to the MCP, with the results saved in `data/nova/` and the guest in `data/guests.json` (search 3703 for room C38, run 12 Dec). In the app: Admin › Nova Recruiter is a live MCP client (OAuth with dynamic client registration; a human signs in and allows it) that runs the same steps for any open room. On stage we use the saved search.

1. The solver lists the incomplete groups and the need each one is missing.
2. For each, Claude writes the criteria and runs the search (`agent_search_criteria`, `search_create` or `search_update`, `search_execute`). Each run takes 70–100 s.
3. Claude reads the top results and their careers (`search_results`, `profile_details`) and picks the guest, with a reason and an invitation draft.
4. Results are saved with the derived data; the demo path only reads them.

- Only search and profile tools are used. Nothing is sent and no credits are spent.
- The room Mario lands in gets its guest the same way, prepared for the need he will state. On stage, say the searches ran in batch.
- Staging profiles are anonymised ("Juana D."), with realistic careers, companies and cities. In the one search on this account, 0 of 500 results were flagged as Nova members.
- For a later live version: the MCP uses standard OAuth with refresh tokens and lets a client register itself, and ElevenLabs agents can attach MCP servers with background calls.

Add run, test and smoke commands to `AGENTS.md` in the same change that scaffolds the app.

## Business (25% of the score)

- **Who pays and why:** communities, starting with Nova. Orbit is a group format next to Gravity's weekly 1-on-1, and it gives members a way to get help without spending a cold request. Second payer: alumni networks and companies for internal circles.
- **Growth loop:** every incomplete group produces invitations to outside people chosen for that group, so new members arrive with a group already waiting. This links the member network to Nova Recruiter.
- **Why now:** only current models can hold a spoken interview and judge free-text offers against free-text needs; and AI-written outreach has made the cold ask worth less.
- **The number:** the solver seats 178 of 200 people in a circle, 98 of them in a complete one, while only 64 of 415 existing relationships carry trust to ask.
- From Alonso's research (commit `1983577`, not re-verified here): Nova caps members at 5 new connections a month after juniors spammed seniors; membership and Recruiter are its two revenue lines. Check before quoting on a slide.

## Open questions

- Mario's rehearsed answers for step 3 are drafted (Admin › Demo). Mario edits them there and keeps to them on stage: his room's guest was searched for that need.
- The stage interview asks five questions (the stages marked `demo` in `data/interview-format.json`); the rest of row 201 stays empty.
- Guests exist only for room C38. Decide on Sunday whether to run the other 27 open rooms from Admin (70–100 s each).
- Dataset companies are fictional, so Mario cannot name a real target company and match by id. Proposal: he describes the kind of company and Claude matches it to `empresas` by description.
- Nova House uses a widened version of the Madrid office. The model and figures are generated locally. See [the layout](../src/components/house3d/LAYOUT.md) for what was inferred.

## Who owns what

Proposed; change it if you split differently. See [agent-workflow.md](agent-workflow.md#two-people-several-agents-one-repo).

| Area | Owner |
|---|---|
| Voice agent, cards, link judging, solver, precompute scripts | Mario |
| Playground (2D view, then 3D house), lobby, room view with summary, invite and meeting mock-up | Alonso |
| Nova Recruiter batch (guests and invitation drafts), evaluation number, deck and video | Shared, assign on Sunday morning |

## Milestones

The venue closes at 22:00 on Saturday.

| When | Done means |
|---|---|
| Sat 14:00 | App scaffolded and running. Cards for the 200 precomputed. ElevenLabs agent answers with Claude. |
| Sat 18:00 | Voice → card → placement works end to end in the 2D view on real rows. |
| Sat 22:00 | Whole demo script runs. Basic 3D house. Guests and invitation drafts saved for the incomplete groups. |
| Sun 12:00 | Feature freeze. Only fixes, polish and rehearsal after this. |
| Sun 13:30 | Backup video recorded and uploaded. Deck exported to PDF (5 slides max). README has setup steps. Repo visible to judges. |
| Sun 15:00 | Everything handed in on Builderbase, half an hour before the 15:30 deadline. |

## Decision log

Newest first. One line each: date, the decision, the reason.

| When | Decision | Why |
|---|---|---|
| Sun 13 Dec | The member's app is at `/dashboard` (`/house` redirects there). At the table nothing is drawn across the people any more: the arrows and the labels on them are gone. Each person carries tags over their name ("You get · Hiring", "You give · Insider knowledge"; with the whole circle on, also who else they help). Pointing at a tag, a name or a row of the side panel dims the room except the two people of that exchange (the dimming is drawn by the 3D itself, on every frame, so it is quick and never lags) and shows the reason for the link as a subtitle at the bottom. A character itself can be pointed at, not only the name over it. The open seat's tag says who it is for. The guest, Luis Z., is drawn as a man (short dark hair, beard, glasses, dark jacket). | Mario: the arrows and their text were hard to read, covered the characters and flickered when pointed at; he chose tags plus spotlight from three prototypes (tags, light strips on the 3D table, a dock with spotlight). Luis is a man's name and the figure had a bun. |
| Sun 13 Dec | The 3D arrival was rebuilt on the same floor plan. Order: the whole house from above, a flight down to Calle de Olite, then third person behind the member through the door, a look at the green wall, a flight down the aisle, and into Milan to sit; one camera curve, no cuts, about 20 s. The street is modelled on Street View captures of the real front. 40 tables instead of 54 and only 22 circles drawn as in (72 people). Simpler figures with a gait driven by distance walked. Milan keeps the original chairs, dark table and the NOVA screen, now the only logo at the far end, on a plain wall painted a cool white apart from the grey floor; the booths are B1 and B2 without cities; a wall separates Milan from the dining room; only the steps are heard on the way in (an office murmur was tried and removed); the "your circle" badge is gone. The open seat is the corner of Milan nearest the camera, bottom right of the dashboard's picture: a dashed ring on the floor until the guest is invited. "Find a guest" is three short steps (the search Claude wrote in two lines, an animated search with the faces Nova Recruiter returns, then the pick with its match and the invitation folded away); on "Invite" the dialog closes and the guest walks in from the aisle, stops there in full view, turns to the table and waves while the circle looks up and waves back, about two seconds in all. Details in [the layout](../src/components/house3d/LAYOUT.md). | Mario: the arrival looked like a cheap video game, too crowded, with jumps in the walk; the street did not look like the real one; the dashboard view of the table was right and stays. |
| Sun 13 Dec | Matching never makes a pair: open circles need 3 members, a chain that hides a swap is rejected, open seats are the needs of whoever receives nothing, and a newcomer joins by `chooseRoom` (closes a room, else sits on a loop of three or more, else fills an open need). `data/circles.json` keeps the earlier run until after the demo. | The audit found 15 groups of two and 17 people tied to one person only; a live placement put Alonso in a swap with one member. See [matching.md](matching.md). |
| Sat 12 Dec (late) | Deck reworked after Mario's second review. Slide 2 quotes Rafael C. (R004, `p12_mayor_frustracion`) with a needs → person → gives band; slide 3 drops the kidney exchange line and lists three steps beside the demo circle; slide 4 is the landing page's step diagram as a proposed business loop (communities pay, members get help, open seats recruit, guests grow communities); slide 5 has no closing sentence, and `data/deck.json` holds four next-steps variants (`next.choice` picks one, `/deck?next=b` previews another). No divider lines on any slide. Texts and script by Gemini Neon XHigh; the demo blocks of the script are unchanged. | The organisers ask for problem, user, product, business, next steps. The old user quote and the orbit rings on slide 4 did not explain enough. |
| Sat 12 Dec | On stage Mario plays a software engineer at a big company in Madrid who wants to join a startup, not a technical founder. Same pinned circle C38, guest and slide diagram: Graham (built and sold a software company) helps him pick a startup, Natalia (just raised a seed) shows him how a seed startup runs, and he reviews Graham's AI prototype and tells him why engineers join (Graham needs a younger technical co-founder). His card, three links, the briefs that mention him, slide 3's two arrow labels, the slide 5 screenshot and both scripts were rewritten; the stage plan is 4:44. | Mario: a standard job reads better on stage than a founder. Persona, lines, briefs (English and Spanish) and the two-speaker script by Gemini Neon XHigh; typed runs against the live English and Spanish agents asked the five questions plus the push-back and nothing else, and `npm run smoke` passes. |
| Sat 12 Dec | One flow and one URL after the interview: landing, interview, placement steps, the arrival at Nova House, then the member's app, all at `/house`. `/present`, `/circle`, the 2D house and `/house-3d` with its scene bar are deleted. The app has four sections: Circle (the 3D table with "You help" and "They help you"), Members (profiles, chat, "Draft with Claude", book a 1:1), Calendar, and Meeting (a Google Meet style preview with Claude as mediator). The open seat's "Find a guest" shows the Nova Recruiter search and invites Luis Z. Chats, events and the invitation are kept per member in `data/local/workspaces.json`; nothing leaves Orbit. The arrival is 1.3 times faster (about 17 s) with door, footsteps, lift and sit sounds. The whole house is only seen from above during the arrival. The placement steps were rebuilt (each ticks, the last waits for the answer, the circle's name shows before moving on). While the demo is on, every interview takes the demo seat. A "Skip the interview" link for rehearsal can be hidden in Admin. This replaces the three entries below about `/house-3d`, `/present` and `/circle`. | Mario: the product should read as an app a new member can use, not a tour or a game; each section must earn its place; the give and get of the circle and the Nova Recruiter guest must be visible. The spoken script still describes the old stage frames and needs a rewrite. |
| Sat 12 Dec | Mario's stage answers cut from 136 to 62 words: one breath per line, lines 2 to 4 mirror each other ("two things", "two founders", "two kinds", each sales then seed in Spain), the undersell and push-back stay. The saved replay transcript is a typed run of these lines against the live English agent; the prepared profile and links are unchanged. | Mario: his answers took too long and were hard to memorise. Lines by Gemini Neon XHigh; the typed run asked the five questions plus the push-back and nothing else, and the live card kept both needs and the AI-agent review offer. |
| Sat 12 Dec | A finished interview opens the 3D house instead of the result page: `/house-3d?interview=iv_…` plays by itself (door, walk in, the house from above for 3 seconds, the walk to the room) and stops on the exchanges, about 25 seconds in all. Space still moves on to the guest and the mediator; choosing a scene by hand ends the automatic run. Anyone the 3D cannot seat (not the demo member in the pinned room) goes to `/circle` as before. This replaces the handover to `/present` in the two entries below; `/present` and `/circle` stay reachable by link. | Mario: after the interview and the placement steps, the demo should show our character entering Nova House and then our group. |
| Sat 12 Dec | The interviewer talks like a person again: before each question she reacts in a few words to one concrete detail of the last answer, never with praise or a summary. Up to 26 words per turn, about 130 spoken words for the five demo questions (was about 60). This replaces the twelve-word rule below. | Mario's review: the short version sounded like a form being read out. Script by Gemini; typed runs against the live agents came to 118 words (English) and 144 (Spanish). |
| Sat 12 Dec | Each placement step after the interview ticks as it completes, one note higher each time, and a two-note chime plays when the circle is ready. Synthesised in the browser (`src/components/sfx.ts`), no audio files. | Mario asked for sound on the ticks. |
| Sat 12 Dec | Deploys: the Vercel project is linked to GitHub, so every push to `main` deploys by itself. The team is on the Hobby plan, which has no members and blocks any deployment whose latest commit is not Mario's. Alonso's pushes alone stay blocked; Mario's commit on top ships them (his commits stay in the history). A Pro team with Alonso invited would remove this (paid, Mario's decision). | Vercel blocked both deploys of Alonso's 3D house: "the commit author doesn't have permission". |
| Sat 12 Dec | The slot is 5 minutes for slides and demo together, plus 3 of questions. The demo opens on `/present?open=1` (the house as a still), runs the interview, and hands over to the short stage view: the table, Mario's three links, Luis from Nova Recruiter, Claude mediating. `pitch/script.md` follows it; the full view and the 3D tour are kept for questions. | The official slides say "Demos: 5 min + 3 min Q&A"; the full run did not fit in the 57 seconds after the interview. |
| Sat 12 Dec | The live demo after the interview runs on `/present`: placement, the house as a still, the table, the circle one link at a time, the open seat filled through Nova Recruiter, and Claude mediating. The 3D tour stays, but it is not driven on stage. | The cinematic 3D read as a game and crowded the screen; the jury needs a serious, readable story in large type. |
| Sat 12 Dec | Start with all 54 circles and keep a 17-circle Focus option for rehearsal. The final stage preference is open. | The full view shows the scale of the network. Focus leaves more space around the presenter without changing the counters. |
| Sat 12 Dec | Deck cut down after Mario's review: two diagrams (the demo circle on slide 3, who pays as widening orbits on slide 4) and one screenshot (the interview on slide 5). The problem slide carries the landing page's orb with the demo room's four members in orbit; the user slide is type only. The Orbit mark sits top right and the slides carry no footnotes, so the speakers say "simulated" aloud. Mario confirmed on 12 Dec: the interview screenshot stays on slide 5, the last slide carries no URL or team name, and the stage interview keeps five questions plus the push-back (1:45). The on-slide text is Gemini Neon's final sign-off JSON, unedited. Checked against Google's gemini-frontend-design skill: one small, one body and one figure size across the deck, no divider under the opening text, no idle bob on the orb. Gemini's last pass also checked the spoken script against the final slides and the stage view; Mario approved its four reworded lines, all Alonso's (Nova House, processing, the guest, slide 4). | The first version had too much text and repeated node-and-arrow diagrams. The speakers carry the detail. |
| Sat 12 Dec | Pitch deck: five slides (problem, user, product, business, next steps) built as the `/deck` route and exported to `pitch/orbit-deck.pdf`. Opening line: "You need them. They don't need you." The slide text and the script were written with Gemini Neon. | Same design system and real data as the product, one browser on stage, and the PDF is the hand-in. Slide text lives in `data/deck.json`. |
| Sat 12 Dec | The lobby is prefilled with the demo name ("Mario") on the deployed site too. A visitor who keeps it runs the demo profile; typing another name runs a real interview. | Mario asked for it: one click less on stage. |
| Sat 12 Dec | The interviewer says far less: most turns are only the next question, at most twelve words, about 60 spoken words for the five demo questions (was about 150). Normal turn-taking instead of patient; the long silence limits stay. | Mario's review: the demo has to be fast and the reactions sounded like filler. Script by Gemini; a typed run against the live agent came to 59 words. |
| Sat 12 Dec | Voices: Courtney (English) and Carola (Spanish from Spain), both recorded in a casual conversational style, at stability 0.4 and speed 1.05. Chosen from the library's descriptions and usage, not by ear; Admin › Voice agent switches them. | Mario's review: the previous voices did not sound real enough. |
| Sat 12 Dec | In the call, the short facts (city, sector, role, situation) sit under the name as tags and replace the role line and the headline. | Mario's review: the same facts appeared twice. |
| Sat 12 Dec | In the interface the give/get card is called "Your profile" ("Tu perfil"); the interviewer says profile too. Code and docs keep "card". Its survey facts show as pills, tags and icon-led rows, with no heading. | Mario's review: nobody new knows what a "give/get card" is, and the raw list of answers was hard to read. Name chosen by Gemini. |
| Sat 12 Dec | Hero headline: "You need them, they don't need you" ("Tú los necesitas, ellos a ti no"), set smaller. | Mario's review: the long headline looked heavy. Same pitch, shorter, written by Gemini. |
| Sat 12 Dec | Choice answers from a live interview are snapped to the survey's own options before they are saved. | The model sometimes invented an option ("Emprendedor/a"), which had no label and broke the row's match with the dataset. |
| Sat 12 Dec | Public deployment on Vercel, with Admin behind a password and runtime state in Vercel's Runtime Cache. | Mario asked for it; the jury can open the product. A cache is enough for a weekend and needs no new service. |
| Sat 12 Dec | The whole product is also in Spanish, behind a small EN/ES switch; the Spanish interviewer speaks peninsular Castilian (voice Carolina). Admin stays in English. | The dataset's people and most users are Spanish speakers. |
| Sat 12 Dec | The interviewer has a mature voice (Jessica Anne Bogart) and waits longer: 14 s per turn, patient turn-taking, and three minutes of silence before a call ends. | Mario's review: the voice sounded too young and the call ended too soon when nobody answered. |
| Sat 12 Dec | In the call, the card and the chat fold; only the card starts open. The survey row is shown with readable labels in the reader's language. | Mario's review. The raw Spanish column names meant nothing on stage. |
| Sat 12 Dec | The hero leads with the problem: "Networking fails because I need you, but you do not need me". The landing drops the Nova Recruiter section and the closing labels; the real circle shows one arrow per seat and an icon panel instead of paragraphs. | Mario's review: pitch first, less text, fewer lines. |
| Sat 12 Dec | With the demo on, only the person who joins under the demo's name (or plays the saved interview) takes the prepared seat. Everybody else is placed for real; if no room both needs and gives to them, they join the room they can give to and their need becomes its open seat. | A public address must not hand every visitor Mario's seat, and a visitor should leave with a room. |
| Sat 12 Dec | The orb is a soft, round body of light with a dissolving edge, not a glass sphere. | Mario's review: abstract and ethereal, no crystal look. |
| Sat 12 Dec | One way into the interview: voice when the microphone is allowed, typing otherwise, and typing always available during the call. Card and chat sit together on the right. | Mario's review: no choosing voice or text beforehand. |
| Sat 12 Dec | The landing page leads with the circular exchange (a pair is a favour, a closed circle is not) and explains it with three drawings: pair versus circle, call to first meeting, open seat to invitation. | Mario's review: that is the pitch idea; diagrams read faster than text. |
| Sat 12 Dec | The app has a live Nova Recruiter MCP client in Admin; the demo uses one fixed, saved search. | Mario's call: shows real integration, keeps the stage run reliable. |
| Sat 12 Dec | All Claude tasks default to `claude-haiku-5-5`; the model per task is a setting in Admin. | Protect the $100 credits during building and tests. |
| Sat 12 Dec | The demo member joins pinned room C38 with rehearsed answers and a saved transcript behind a button. No login. | Stage reliability; Mario's brief. |
| Sat 12 Dec | After placement the room shows Claude's summary and a 30-minute meeting invite; Claude mediates the meeting with a brief per member, shown as a labelled mock-up. | Mario's notes. Gives the demo a concrete ending without building a meeting product. |
| Sat 12 Dec | The live screening asks the survey's questions and adds Mario as row 201, saved with derived data. | Mario's notes. The demo shows a new member joining the same dataset; the kit stays untouched. |
| Sat 12 Dec | Nova Recruiter runs in batch for every incomplete group. Guests wait in the lobby with an invitation draft (never sent) offering a seat through the voice screening. Mario's room gets a guest prepared for his rehearsed need. | Reliable on stage and reads instantly; expands the network with people chosen for a group. Replaces the earlier plan of a live search from the voice agent. |
| Sat 12 Dec | Playground is a 3D twin of Nova House, built after the 2D path works. | Memorable and tied to the host; 2D stays as fallback. |
| Sat 12 Dec | Name: Orbit. English product and pitch. | Fits Nova's Gravity; Mario's choice. Dataset values stay in Spanish in code. |
| Sat 12 Dec | Voice on ElevenLabs Agents with Claude as the model. Stack: Next.js + TypeScript, local demo. | CLI already logged in; one app is simplest to run on stage. |
| Sat 12 Dec | In the room: one scripted first session (30 minutes, see above). Demo by us with the dataset only. | Clear ending, small build, no dependence on venue Wi-Fi for the audience. |
| Sat 12 Dec | Product is Orbit: voice intake → give/get card → circles where everyone gives and receives. Job change is the story; the engine takes any favour. | The ask is the blocker and a circle removes it; it is not pairing, so it does not repeat Gravity or what other teams build. |
| Sat 12 Dec | Rejected: agent-to-agent negotiation, recruiter-only tools, AI that holds secrets and reveals matches, anything that pairs two people. | Too close to other teams, still matchmaking, or needs trust nobody would give. |
| Fri 11 Dec | Repo set up for agents: `AGENTS.md`, `docs/`, dataset helper script. | Shared context for both of us and every session. |

## Build log (for the optional hand-in field)

Builderbase asks, optionally, how Claude Code shaped our workflow, agents or tooling and which parts we wrote with it. Jot notes here as we go.

- Sat 12 Dec (night): Claude Code built the pitch deck as a route in the app (`/deck`, five slides drawn with the landing page's diagram style and real screenshots taken by a headless Chrome script) and exported the PDF. Gemini Neon wrote the narrative, the slide text and the two-speaker script over three rounds; Claude Code checked every number against the dataset.
- Sat 12 Dec (night): a third pass on Mario's review renamed the card to "profile" in the interface, redrew its facts, retuned the orb, shortened the hero headline and put the ElevenLabs key on Vercel so voice works on the deployed site.
- Sat 12 Dec (evening): a second Claude Code pass took Mario's review (landing, call, voice), added the Spanish version (Gemini for the interface and the interview script, Claude Haiku to translate the 200 cards and 54 rooms), made the app stateless enough for Vercel and deployed it with the Vercel CLI.
- Sat 12 Dec: Claude Code built the app in one long session: precompute scripts (cards, judged links, solver), the ElevenLabs agent, the interview room with a WebGL orb, the result page, the 2D house, the admin, the Nova Recruiter MCP client, and a smoke script that proves the demo path. Interface copy and the interview format were written by Gemini through the `agy` CLI and merged by Claude Code. Design review rounds with Mario happened in the same session.
- Sat 12 Dec: Claude Code ran the idea search as rounds of questions, tested each mechanism against the dataset before proposing it (the circle pre-check above), and checked the ElevenLabs CLI and model list.
- Fri 11 Dec: Claude Code read the challenge slides, the kit and every Builderbase page, profiled the dataset, and wrote `AGENTS.md`, `docs/` and `scripts/kit.py`.
