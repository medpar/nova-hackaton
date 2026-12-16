<div align="center">

# Orbit

**Networking where nobody has to ask a favour.**

A two-minute voice interview finds what you need and what you can give,<br/>
then places you in a circle of 3 to 5 people where everyone gives something and receives something.

[**Live demo → orbit-networking.vercel.app**](https://orbit-networking.vercel.app) · [Pitch deck (PDF)](pitch/orbit-deck.pdf) · [Demo video](pitch/orbit-demo.mp4)

Built in 48 hours by team **Tokenmaxxers** at the *Claude Community × Nova Hackathon: Reinventing Networking in the AI Era*<br/>
(Nova House, Madrid, 11–13 Dec 2026).

<img src="docs/images/landing.png" alt="Orbit landing page" width="880" />

</div>

## The problem

Networking is one-way: *I need you, you don't need me.* So people don't ask. In the organisers' 200-person survey, 80 of 200 want to change jobs, yet only 64 of the 415 relationships between them carry enough trust to ask for help. The supply is there: all 200 say they could mentor someone in their field, and 109 would introduce people from their network.

Orbit replaces the one-way ask with a **closed loop**. Everyone in a circle gives to one member and receives from another, so asking is no longer a favour:

```mermaid
flowchart LR
  A(("Ana<br/>engineer")) -- "intro to her network" --> B(("Ben<br/>founder"))
  B -- "how a startup really runs" --> C(("Carla<br/>CFO"))
  C -- "a hire for her team" --> A
```

## How it works

<img src="docs/images/interview.png" alt="The interview: Tessa the voice agent on the left, the profile filling in on the right" width="100%" />

1. **Interview.** Tessa, a voice agent, asks the questions the 200 members answered, with follow-ups. It digs out what you can give, which people undersell. Your profile fills in live. Typing works too.
2. **Profile.** Claude turns the transcript into a card: needs, offers, situation and goals.
3. **Judged links.** For each need, Claude reads the offers and keeps only those that would truly meet it in a 30-minute call, with a one-line reason. A shared category is not a match.
4. **Circle.** A solver (plain code, no model) packs loops of 3 to 5 people where each gives to the next. A circle with one need still open gets an *open seat*.
5. **Open seat → Nova Recruiter.** Claude writes a search for the missing need, Nova Recruiter returns real outside profiles, and Claude picks the guest and drafts the invitation, so the network grows with people chosen for a specific group.

```mermaid
flowchart LR
  I["Interview<br/>ElevenLabs voice agent"] --> P["Profile<br/>Claude: needs + offers"]
  P --> J["Judged links<br/>Claude: does B's offer meet A's need?"]
  J --> S["Solver<br/>loops of 3–5, no model"]
  S --> D["Your circle<br/>3D Nova House, chat, meeting"]
  S -- "open seat" --> N["Nova Recruiter MCP<br/>Claude writes the search, picks the guest"]
  N --> D
```

On the 200 members: Claude judged 952 candidate links and kept 634, the solver formed 54 circles (26 complete, 28 with an open seat), and 178 of 200 people sit in one. Details in [docs/matching.md](docs/matching.md).

## Screens

| | |
|---|---|
| <img src="docs/images/placement.png" alt="Placement steps after the interview" /> **Placement.** Reading the transcript, building the profile, checking fit across 200 members. | <img src="docs/images/arrival.jpg" alt="Nova House in 3D from above, with the members at their tables" /> **Arrival.** Nova House in 3D, with every member seated at their circle's table. |
| <img src="docs/images/dashboard.jpg" alt="The member's circle: who you help and who helps you, around a 3D table" /> **Your circle.** Who you help, who helps you, and the open seat waiting for a guest. | <img src="docs/images/members.png" alt="Members: profiles and chat with Draft with Claude" /> **Members.** Each person's needs and offers, a chat, and *Draft with Claude* to write the first message from the match. |
| <img src="docs/images/meeting.png" alt="The circle's first meeting with Claude as mediator" /> **First meeting.** A 30-minute call with Claude keeping time, taking notes and holding a brief for each member. | <img src="docs/images/play.jpg" alt="Play mode: walking into Nova House from Calle de Olite" /> **Play** (`/play`). The house as a game: walk in from the street and talk to members, each played by Claude from their own card. |

## Where Claude does the work

| Task | What Claude does | Default model |
|---|---|---|
| Interview | The voice agent's brain (ElevenLabs Agents). If voice can't connect, Claude runs the interview in text. | Sonnet 5.5 (voice), Haiku 5.5 (text) |
| Profile | Free speech → a survey row and a structured give/get card. | Haiku 5.5 |
| Judge | Free-text need vs. free-text offer: would this meet it? Score and reason. | Haiku 5.5 |
| Circle text | Circle summary, each member's brief, meeting agenda, first-message drafts. | Haiku 5.5 |
| Guest | Open need → Nova Recruiter search criteria; reads careers to pick and invite the guest. | Haiku 5.5 |
| Play | Members, the guide and the pitch judges in character. | Haiku 5.5 |

Every task's model can be changed in **Admin › Settings**. All Claude calls go through [`src/lib/claude.ts`](src/lib/claude.ts) with structured outputs (Zod schemas).

## Architecture

```mermaid
flowchart TB
  subgraph offline["Offline · scripts/"]
    K[("Nova dataset kit<br/>200 survey rows")] --> PC["precompute.ts<br/>cards → judged links → circles"]
    PC --> DATA[("data/*.json<br/>committed")]
    DATA --> TR["translate.ts<br/>Spanish copy in data/es/"]
  end
  subgraph app["Next.js 16 on Vercel"]
    UI["Pages<br/>/ · /interview · /dashboard · /play · /admin · /deck"]
    API["API routes<br/>interview · me · chat · house · play · nova · admin"]
    UI --> API
  end
  DATA --> API
  UI <--> EL["ElevenLabs Agents<br/>voice interview"]
  API --> CL["Claude API"]
  API --> NR["Nova Recruiter MCP<br/>OAuth"]
  API --> RC[("Vercel Runtime Cache<br/>live interviews")]
```

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, React Three Fiber, Anthropic SDK, ElevenLabs React SDK, MCP TypeScript SDK, Zod. English and Spanish throughout.

**Built to survive a live demo:** precomputed data, so the house opens without a single model call; a saved interview that replays without a microphone or network; Claude takes over in text if the voice agent can't connect; a pinned demo seat so placement never waits on a model on stage; `npm run smoke` checks the whole demo path (27 checks).

## Run it locally

Requires Node 20+ and a Claude API key. Voice needs an ElevenLabs key; without one, use the typed interview or *Replay a saved interview*.

```bash
npm install
```

```bash
cp .env.example .env
```

Add `ANTHROPIC_API_KEY` to `.env` (or later in Admin › Settings), then:

```bash
npm run dev
```

Open http://localhost:3000. The derived data in `data/` is committed, so nothing needs recomputing. Admin (`/admin`) is open locally and sits behind `ADMIN_PASSWORD` on a public deployment.

| Command | What it does |
|---|---|
| `npm run smoke` | Proves the demo path against the running dev server. |
| `npm run precompute -- all` | Rebuilds cards, links and circles from the kit (calls Claude, resumable). |
| `npx tsx scripts/matching-check.ts` | Checks the solver on the judged links, no model calls. |
| `npm run agent -- push` | Creates or updates the ElevenLabs interviewers (EN and ES). |
| `python3 scripts/kit.py stats` | Headline dataset numbers (stdlib only). |

## What's in the repo

| Path | Contents |
|---|---|
| [`src/app/`](src/app) | Pages and API routes. |
| [`src/lib/`](src/lib) | Server logic: Claude calls, interview, matching solver, Nova Recruiter client, session, store. |
| [`src/components/house3d/`](src/components/house3d) | Nova House in React Three Fiber: building, street, people, the arrival. |
| [`src/components/workspace/`](src/components/workspace) | The member's app: circle, members and chat, calendar, meeting. |
| [`src/components/play/`](src/components/play) | `/play`, the house as a game. |
| [`data/`](data) | Derived data: member cards, judged links, circles, interview format, interface copy (EN and ES). |
| [`scripts/`](scripts) | Precompute, translation, voice agent, demo, guest and smoke scripts. |
| [`kit_hackathon_networking/`](kit_hackathon_networking) | The organisers' dataset (Spanish), unmodified. |
| [`docs/`](docs) | Product spec, dataset reference, insights, matching, Nova Recruiter MCP tools. |
| [`pitch/`](pitch) | Deck, demo video and the speakers' script. |

### How we built it with agents

Most of the code was written with Claude Code. [`AGENTS.md`](AGENTS.md) is the brief every agent session started from, and [`docs/product.md`](docs/product.md) is the single source of truth it checked plans against. [`docs/agent-workflow.md`](docs/agent-workflow.md) describes how we split work between two people and several parallel sessions.

## About the data

The 200 members come from the dataset the organisers provided: survey answers **simulated** from real, anonymised career paths, with fictional names and companies. Figures quoted here are counts from that dataset; treat them as hypotheses, not market evidence. Nova Recruiter is used on its staging environment.

## Team

[Mario](https://github.com/medpar) (lead) and [Alonso](https://github.com/asandova-ui). Thanks to Nova and the Claude Community for the challenge, the dataset and the venue.
