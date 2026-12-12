# AGENTS.md

Instructions for AI coding agents working in this repo. Humans: start at [README.md](README.md).

## What this repo is

Team **Tokenmaxxers** (Mario, team lead, and Alonso) at the **Claude Community × Nova Hackathon — Reinventing Networking in the AI Era** (Nova House, Madrid, 11–13 Dec 2026). The challenge: *build AI solutions that help people connect professionally*.

Everything here exists to ship one thing by **Sunday 13 Dec, 15:30 CET**: a product that works live in a 5-minute demo. There is no "after the hackathon" to design for, so prefer the simplest thing that works on stage over anything extensible.

**Current state:** the project idea is not chosen yet and there is no application code. [docs/product.md](docs/product.md) is the single source of truth for what we are building. Read it before writing product code; if it still says "not decided", help decide rather than inventing a product.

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

Application code does not exist yet. When the stack is chosen, add its layout here and its commands under "Commands".

## Docs: read the one that matches the task

These are not loaded automatically. Open the relevant file when the task calls for it.

| File | Read it when |
|---|---|
| [docs/hackathon-brief.md](docs/hackathon-brief.md) | You need rules, schedule, deliverables, judging, the jury, or Nova Recruiter access steps. |
| [docs/dataset.md](docs/dataset.md) | You touch the data: schema, joins, value formats, caveats, query recipes. |
| [docs/insights.md](docs/insights.md) | You need numbers or user problems for product decisions, copy, or the pitch. |
| [docs/product.md](docs/product.md) | Always, before product work. Defines the idea, the demo script, scope and decisions. |
| [docs/godfather_idea.md](docs/godfather_idea.md) | You weigh the candidate idea "Padrino" (career-change twins + receiver gatekeeper): research, 7 alternatives, demo script, business, risks. Proposal, not yet a decision. |
| [docs/mcp-tools.md](docs/mcp-tools.md) | You call the Nova Recruiter MCP: all 165 tools, what each reads, writes or sends, the search criteria shape, costs and gotchas. |
| [docs/agent-workflow.md](docs/agent-workflow.md) | You are planning how to split work, run parallel sessions, call the Claude API, or verify a change. |

## Commands

```bash
python3 scripts/kit.py stats            # headline dataset numbers (source for docs/insights.md)
python3 scripts/kit.py person R129      # survey row + work history + relations
python3 scripts/kit.py paths R026       # who at R026's target companies they can reach, and how
python3 scripts/kit.py interview R129   # ready-to-paste persona interview prompt
```

No build, test or dev-server commands exist yet. Whoever scaffolds the app adds them here in the same change, including the one command that proves the demo path works.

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
