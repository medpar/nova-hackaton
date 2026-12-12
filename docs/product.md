# Product

The single source of truth for what Tokenmaxxers is building. Agents read this before any product work; humans update it whenever a decision changes. Keep it short and current, and delete what stops being true.

**Status (Sat 12 Dec): idea decided: Orbit. No application code yet.**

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
| 1 | 0:00–0:40 | The problem: one-way asks. Slide quote plus R188. | R188, R127 | Not built |
| 2 | 0:40–1:10 | Nova House in 3D with 200 avatars already inside, in complete and incomplete groups, with counters. | All 200 | Not built |
| 3 | 1:10–2:40 | Mario does the screening live: the agent asks the survey's questions with a follow-up and surfaces what he can give; his row and card fill in on screen. | Mario as R201 | Not built |
| 4 | 2:40–3:20 | Placement: Mario's character walks into a group; arrows show who gives what to whom, with the reason for each link. | 3–4 rows chosen by the solver | Not built |
| 5 | 3:20–3:50 | Room view: Claude's summary, the 30-minute meeting invite, each member's brief, and the mock-up of Claude mediating the meeting. | Same | Not built |
| 6 | 3:50–4:30 | The lobby: guests from Nova Recruiter, each with a line to a room. One line leads to the speaker's room; we open that guest and their invitation draft. | Speaker's circle + batch results | Not built |
| 7 | 4:30–5:00 | Business and close. | — | Not built |

Fallback if the live demo breaks: typed input instead of voice, a saved transcript behind a button, cached placements, and the 1-minute video.

## Scope

- **In for Sunday:** steps 1–6 above on the demo path; cards and links for all 200, precomputed; guests and invitation drafts for every open room, in batch; one evaluation number.
- **Explicitly out:** accounts and login, messaging or scheduling between members, sending calendar invites, a working meeting mediator (mock-up only), the four-week programme, audience participation, mobile layout, Spanish interface, Nova Recruiter calls from the app or the voice agent, sending any invitation, any Nova Recruiter tool that sends or spends (contact reveal, campaigns, messages).
- **Build order:** the 3D house comes after the path voice → card → placement works in a plain 2D view. The 2D view stays as the fallback and reads the same room data.

## Architecture

One Next.js app, run locally. Precompute scripts turn the kit into cards, links and circles (derived data in its own folder, never under `kit_hackathon_networking/`); the app loads them, runs the live interview and re-solves placement for the new person.

- **Stack:** Next.js + TypeScript; React Three Fiber for the house; ElevenLabs Agents for voice with Claude as the agent's model (`claude-sonnet-5-5`, or `claude-haiku-5-5` if latency hurts); Claude API (`claude-opus-5-5`) for cards, link judging and agendas.
- **Where it runs:** local, `http://localhost:3000`. No public deployment.
- **Environment variables (names only):** `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `NEXT_PUBLIC_ELEVENLABS_AGENT_ID`. Add them to `.env.example` when scaffolding.
- Checked 12 Dec on Mario's Mac: ElevenLabs CLI 1.9.0 is logged in and its agents offer the Claude 5.5 models. The workspace already has two unrelated agents; do not touch them.

### How Nova Recruiter data gets in

In batch, from a Claude Code session, which is already signed in to the MCP (checked 12 Dec: it answers, 300 credits). The app never calls Nova Recruiter, so it needs no Nova sign-in.

1. The solver lists the incomplete groups and the need each one is missing.
2. For each, Claude writes the criteria and runs the search (`agent_search_criteria`, `search_create` or `search_update`, `search_execute`). Each run takes 70–100 s.
3. Claude reads the top results and their careers (`search_results`, `profile_details`) and picks the guest, with a reason and an invitation draft.
4. Results are saved with the derived data; the app only reads them.

- Only search and profile tools are used. Nothing is sent and no credits are spent.
- The room Mario lands in gets its guest the same way, prepared for the need he will state. On stage, say the searches ran in batch.
- Staging profiles are anonymised ("Juana D."), with realistic careers, companies and cities. In the one search on this account, 0 of 500 results were flagged as Nova members.
- For a later live version: the MCP uses standard OAuth with refresh tokens and lets a client register itself, and ElevenLabs agents can attach MCP servers with background calls.

Add run, test and smoke commands to `AGENTS.md` in the same change that scaffolds the app.

## Business (25% of the score)

- **Who pays and why:** communities, starting with Nova. Orbit is a group format next to Gravity's weekly 1-on-1, and it gives members a way to get help without spending a cold request. Second payer: alumni networks and companies for internal circles.
- **Growth loop:** every incomplete group produces invitations to outside people chosen for that group, so new members arrive with a group already waiting. This links the member network to Nova Recruiter.
- **Why now:** only current models can hold a spoken interview and judge free-text offers against free-text needs; and AI-written outreach has made the cold ask worth less.
- **The number:** 138 of 200 people fit a circle under strict rules, while only 64 of 415 existing relationships carry trust to ask.
- From Alonso's research (commit `1983577`, not re-verified here): Nova caps members at 5 new connections a month after juniors spammed seniors; membership and Recruiter are its two revenue lines. Check before quoting on a slide.

## Open questions

- Mario's rehearsed answers for step 3. Choose them once the solver runs, so he lands in a strong group, and keep to them on stage: his room's guest was searched for that need.
- The survey has 26 questions; the screening cannot ask them all in under three minutes. Proposal: ask the placement questions listed in step 1 and leave the rest of row 201 empty.
- Dataset companies are fictional, so Mario cannot name a real target company and match by id. Proposal: he describes the kind of company and Claude matches it to `empresas` by description.
- Nova House twin: needs photos or a floor plan. Using Nova's logo is fine for a concept shown at their event; label it a hackathon concept.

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

- Sat 12 Dec: Claude Code ran the idea search as rounds of questions, tested each mechanism against the dataset before proposing it (the circle pre-check above), and checked the ElevenLabs CLI and model list.
- Fri 11 Dec: Claude Code read the challenge slides, the kit and every Builderbase page, profiled the dataset, and wrote `AGENTS.md`, `docs/` and `scripts/kit.py`.
