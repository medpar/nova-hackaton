# AGENTS.md

Instructions for AI coding agents working in this repo. Humans: start at [README.md](README.md).

## What this repo is

Team **Tokenmaxxers** (Mario, team lead, and Alonso) at the **Claude Community × Nova Hackathon — Reinventing Networking in the AI Era** (Nova House, Madrid, 11–13 Dec 2026). The challenge: *build AI solutions that help people connect professionally*.

Everything here exists to ship one thing by **Sunday 13 Dec, 15:30 CET**: a product that works live in a 5-minute demo. There is no "after the hackathon" to design for, so prefer the simplest thing that works on stage over anything extensible.

**Current state:** the product is **Orbit**, a voice interview that places each person in a circle of 3–5 where everyone gives something and receives something. The app runs end to end locally and on Vercel (https://orbit-networking.vercel.app), in English and Spanish, as one flow: landing page, interview (voice and typed), placement steps, the arrival at Nova House in 3D, and the member's app at `/dashboard` (circle, members and chat, calendar, meeting). Admin sits beside it. [docs/product.md](docs/product.md) is the single source of truth for what we are building. Read it before writing product code.

## How the work is judged

| Weight | Criterion | What the jury looks for |
|---|---|---|
| 50% | MVP | Works live. Technical depth, good use of Claude, and real use of Nova's dataset and API. |
| 25% | Business | A clear problem and user, who pays and why, and why now. |
| 25% | Pitch | A clear story, a live demo (not the backup video), delivered on time. |

What that means for day-to-day decisions:

- A feature that runs end to end on real dataset rows beats three half-built ones. Mocked data scores badly on "real use of the data".
- Claude should do work in the product that only a model can do (reasoning over profiles, drafting, matching, role-play). A thin wrapper around one prompt is weak on "technical depth".
- Nova's dataset *and* the Nova Recruiter MCP both count. Plan to touch both.
- Anything that can fail on stage (network, auth, cold starts, rate limits) needs a fallback before Sunday.

## Where things are

| Path | What it is |
|---|---|
| `docs/` | Project knowledge for agents and humans. Index below. |
| `kit_hackathon_networking/` | The organisers' dataset: 5 tables as `json/`, `csv/` and one Excel file, plus `LEEME.md` and `prompt_entrevista.txt`. Spanish. Treat as read-only. |
| `scripts/kit.py` | Stdlib-only helper to query the dataset (stats, one person, warm paths, interview prompt). |
| `.mcp.json` | Shared MCP config: `nova-recruiter` (Nova Recruiter staging, OAuth). Connection steps in [docs/agent-workflow.md](docs/agent-workflow.md#nova-recruiter-mcp). |
| `Nova_Hackathon_The_Challenge.pdf` | The official challenge slides. Summarised in `docs/hackathon-brief.md`. |
| `src/app/` | Next.js App Router pages: `/` landing, `/interview` (screening, then the placement steps), `/dashboard` (the member's app: the first visit plays the arrival at Nova House in 3D, then it is the dashboard; no session sends you to `/interview`), `/admin`, `/deck` (the slides), and `api/*` routes (`interview`, `me` for the member's own actions, `house`, `chat`, `admin`, `nova`). |
| `src/components/play/`, `src/app/play/` | `/play`, the house as a game: `world.ts` (movement, the car, seats, the jukebox, what is in reach), `game.tsx` (HUD, quests, dialogs), `panels.tsx` (chat, coffee and fridge minigames, map, journal), `places.ts` (the 10 places and the real house from the Drive pack: Catastro outline, confirmed facts). Claude plays the NPCs, the guide and the judges through `api/play`. Separate from the demo path. |
| `src/components/house3d/`, `src/components/workspace/` | `house3d/` is Nova House in React Three Fiber: `Scene.tsx` plays the arrival once (the house from above, a flight down to the street, the door, the green wall, the aisle, the room) and then rests on the member's table; `building.ts` and `street.ts` are the house and Calle de Olite, `figures.ts` the people; `LAYOUT.md` has the plan, `presenter.ts` the avatar's look. `workspace/` is the app around it: `app.tsx` (shell, sidebar, where the 3D sits), `circle.tsx` (who you help and who helps you), `members.tsx` (profiles and chat), `guest.tsx` (the open seat and Nova Recruiter), `calendar.tsx`, `meeting.tsx` (the Google Meet style call with Claude as mediator). Without WebGL the circle is drawn in 2D. |
| `src/lib/` | Server logic: `claude.ts` (all Claude calls), `cards.ts`, `matching.ts` (solver), `interview.ts`, `eleven.ts` (voice agent), `nova.ts` (Nova Recruiter MCP client), `session.ts` (the finished interview is the session, cookie `orbit_session`), `workspace.ts` (a member's chats, calendar and invited guest), `store.ts` (reads and writes `data/`). |
| `src/components/` | UI. `orb.tsx` (WebGL orb), `circle-diagram.tsx`, `interview-room.tsx`, `landing-diagrams.tsx`, `admin/`. |
| `data/` | Derived data built from the kit by the scripts: member cards, judged links, circles, stats, the interview format, the demo run, guests, saved Nova Recruiter results, and `copy.json` (all interface text). Committed. |
| `data/es/`, `data/copy.es.json`, `data/agent.es.json` | The Spanish version: cards, rooms, guest, interview script, demo run, interface text and the Spanish voice agent. The English files decide who is where; these only lend their text. |
| `data/local/` | Runtime state: interviews, settings and keys set in Admin, Nova OAuth tokens. Git-ignored, never commit. |
| `pitch/` | The hand-in deck `orbit-deck.pdf` (exported from `/deck`) and `script.md`, the timed script for both speakers. Slide text is in `data/deck.json`, slide code in `src/components/deck/`, screenshots in `public/deck/`. |
| `scripts/*.ts` | `precompute` (kit → cards, links, circles), `agent` (ElevenLabs agent), `demo` (stage run), `guest` (Nova Recruiter guest for an open circle), `smoke` (demo path check). |

## Docs: read the one that matches the task

These are not loaded automatically. Open the relevant file when the task calls for it.

| File | Read it when |
|---|---|
| [docs/hackathon-brief.md](docs/hackathon-brief.md) | You need rules, schedule, deliverables, judging, the jury, or Nova Recruiter access steps. |
| [docs/dataset.md](docs/dataset.md) | You touch the data: schema, joins, value formats, caveats, query recipes. |
| [docs/insights.md](docs/insights.md) | You need numbers or user problems for product decisions, copy, or the pitch. |
| [docs/product.md](docs/product.md) | Always, before product work. Defines the idea, the demo script, scope and decisions. |
| [docs/mcp-tools.md](docs/mcp-tools.md) | You call the Nova Recruiter MCP: all 165 tools, what each reads, writes or sends, the search criteria shape, costs and gotchas. |
| [docs/agent-workflow.md](docs/agent-workflow.md) | You are planning how to split work, run parallel sessions, call the Claude API, or verify a change. |
| [docs/matching.md](docs/matching.md) | You touch the judge, the solver or how a newcomer is placed, or need to explain matching to the jury. |

## Commands

```bash
python3 scripts/kit.py stats            # headline dataset numbers (source for docs/insights.md)
python3 scripts/kit.py person R129      # survey row + work history + relations
python3 scripts/kit.py paths R026       # who at R026's target companies they can reach, and how
python3 scripts/kit.py interview R129   # ready-to-paste persona interview prompt
```

```bash
npm run dev                         # the app at http://localhost:3000
npm run smoke                       # proves the demo path against the running dev server (27 checks, including the final reset)
npm run typecheck && npm run lint && npm run build
npm run precompute -- all           # rebuild data/ from the kit (Claude calls; resumable, see the script header)
npm run agent -- push               # create or update the ElevenLabs interviewers (one per language) from the interview formats
npm run translate                   # rebuild data/es/ (cards, rooms, guests in Spanish) from data/ with Claude Haiku; resumable
vercel deploy --prod                # publish to https://orbit-networking.vercel.app (only when a human asks)
npm run demo -- reset               # forget the demo member so the stage run starts clean
npm run guest -- query C38          # write the Nova Recruiter search for a circle's open need
npx tsx scripts/matching-check.ts   # solver and placement checked on the judged links, no Claude calls
npm run deck -- pdf                 # export the five slides at /deck to pitch/orbit-deck.pdf (dev server running, Chrome installed)
npm run deck -- shots               # retake the deck's interview screenshot (replays the saved interview, then resets the demo)
```

Interface text lives in `data/copy.json` (English) and `data/copy.es.json` (Spanish) and was written with Gemini (`agy` CLI); edit it there, not in components. Every new string needs both. Claude tasks default to `claude-haiku-5-5` to protect the credits; change the model per task in Admin › Settings.

## Working with the dataset

- **Join on ids, never on names.** People are `R001`–`R200` (`id`, `persona_id`, `persona_a`/`persona_b`); companies are `E001`–`E655` (`empresa_id`). Names are fictional and can repeat.
- **Keep the original Spanish column names and values** in code and queries (`p12_mayor_frustracion`, `"Sí"`). Translating them creates a second vocabulary that drifts from the files.
- **Quote counts, not bare percentages**: "80 of 200", and below 20 people count cases instead of giving a percentage. The organisers ask for this explicitly and the jury wrote the dataset.
- **Survey answers are simulated** from real, anonymised career paths. They are a source of hypotheses. Do not present a dataset figure in the pitch or UI as validated market evidence.
- **Recompute before citing.** If a number is going into the product, the deck or a doc, get it from `scripts/kit.py` or a query you ran in this session, not from memory or from another doc.
- Role-playing a respondent with `prompt_entrevista.txt` is encouraged for the 80 people with `p19_acepta_entrevista = "Sí"`. What the persona says is a hypothesis too.

## Working agreements

- **Say what you verified.** Finish a task by running the thing and reporting the actual output. "Should work" is not a status we can demo.
- **Small, working increments.** After each change the demo path should still run. If a change will break it for a while, do it on a branch.
- **Scope is the enemy.** If a request grows beyond what `docs/product.md` describes, stop and ask which part matters for the demo. Unrequested refactors, abstractions, config systems and test suites cost time we do not have.
- **Two people, often two agents, one repo.** Before a large edit, check `git status` and `git log -5` for work in flight, and keep to the files your task owns. See [docs/agent-workflow.md](docs/agent-workflow.md) for how we split work.
- **Record decisions where the next session will find them.** Product decisions go in the decision log in `docs/product.md`. If you are corrected on the same thing twice, add one line to this file.
- **User-facing language:** the dataset and most users in it are Spanish speakers; the jury presentation is in English or Spanish at the team's choice. Follow `docs/product.md`; ask if it does not say.

## Things that must not happen

- **No secrets in git.** API keys, the Claude credits claim link, the venue Wi-Fi passwords and Nova Recruiter credentials stay out of the repo, out of docs and out of commit messages. Keys live in `.env` (git-ignored); document variable names in `.env.example`. The repo is linked in the submission and read by the jury.
- **Do not modify or delete anything under `kit_hackathon_networking/`.** Derived data goes in a new folder with the script that produced it.
- **Do not submit, publish or message on the team's behalf** (Builderbase hand-in, deployments to a public URL, posts, emails) unless a human asked for that specific action in this session.
- **Do not commit or push unless asked.** When asked: small commits on `main`, `git pull --rebase` first, never force-push `main`.
- **Real payments and real accounts are off limits.** Nova Recruiter runs on staging with Stripe test mode; a human does the sign-up, checkout and OAuth consent.

## Claude API in the product

Before writing code that calls the Claude API, read the current SDK docs (in Claude Code: load the `claude-api` skill). Several request shapes changed in 2025–2026 and code written from memory tends to fail with 400s. The essentials and model IDs are in [docs/agent-workflow.md](docs/agent-workflow.md#claude-api-in-the-product).

## Keeping this file useful

Keep it under about 200 lines. It should hold what every session needs: goal, constraints, layout, commands, gotchas. Procedures and reference material belong in `docs/`. Delete lines that stop being true, the "not decided yet" notes first.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
