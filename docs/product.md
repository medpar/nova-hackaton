# Product

The single source of truth for what Tokenmaxxers is building. Agents read this before any product work; humans update it whenever a decision changes. Keep it short and current, and delete what stops being true.

**Status (Fri 11 Dec, evening): idea not decided.** Everything below the line "Fill in once decided" is a template.

## Deciding the idea

Inputs: [insights.md](insights.md) for what the data says, [hackathon-brief.md](hackathon-brief.md) for the rules and the jury.

A candidate idea is worth building if we can answer yes to all of these:

- **Demo:** can we show it working live in under 4 minutes, on real rows from the dataset, with one clear "that would not be possible without Claude" moment?
- **Data and API:** does it use the dataset for more than seeding, and does Nova Recruiter have a real role?
- **User and payer:** can we name the user in one sentence, point to how many of the 200 have that problem, and say who pays?
- **Why now:** is there a reason this needed 2026-level models, or the AI-noise problem, to exist?
- **Difference:** is it clearly something other than Nova's Gravity weekly 1-on-1, and other than "AI writes your LinkedIn messages"?
- **Buildable:** can two people with agents have the core path working by Saturday night?

A quick way to pressure-test a candidate before committing: interview three personas from its target segment (`python3 scripts/kit.py interview <id>`) and ask them to tear it apart.

## Fill in once decided

### One-liner

_For [user] who [problem], [product] is a [category] that [key benefit]._

### Problem and user

- Who exactly (segment in the dataset, with the count: "N of 200"):
- The problem in their words (2–3 quotes with ids):
- What they do today and why it fails:

### What it does

- The core flow, as 3–5 steps a user takes:
- Where Claude does the work (and why a model is needed there):
- How the dataset is used:
- How Nova Recruiter is used:

### Demo script (the acceptance test)

The 5-minute live demo, written as the exact sequence we will click through. Every feature either serves a step here or waits until after Sunday.

| # | Time | What the audience sees | Dataset rows / people involved | Status |
|---|---|---|---|---|
| 1 | | | | |

Fallback if the live demo breaks: the 1-minute video, plus _[what we can show offline]_.

### Scope

- **In for Sunday:**
- **Explicitly out:** _(write these down; it is what keeps agents from building them)_

### Architecture

Three sentences at most, plus the stack. Add the run, test and smoke commands to `AGENTS.md` in the same change.

- Stack:
- Where it runs for the demo (local or deployed) and the URL:
- Environment variables (names only, values live in `.env`):

### Business (25% of the score)

- Who pays and why:
- Why now:
- The one number that makes the case (with its "N of 200" source):

### Who owns what

Keeps two people and their agents out of each other's files. See [agent-workflow.md](agent-workflow.md#two-people-several-agents-one-repo).

| Area (folders) | Owner |
|---|---|
| | |

## Milestones

A suggested shape for the 44 hours; adjust once the idea is fixed. The venue closes at 23:00 on Friday and 22:00 on Saturday.

| When | Done means |
|---|---|
| Fri night | Idea chosen and this file filled in. Stack scaffolded, runs locally, one Claude API call works with our key. Nova Recruiter account and MCP connected. |
| Sat 13:30 (lunch) | The core step of the demo works on real dataset rows, however ugly. |
| Sat 22:00 | The whole demo script runs end to end. Deployed, or a reliable local setup. |
| Sun 12:00 | Feature freeze. Only fixes, polish and rehearsal after this. |
| Sun 13:30 | Backup video recorded and uploaded. Deck exported to PDF (5 slides max). README has setup steps. Repo visible to judges. |
| Sun 15:00 | Everything handed in on Builderbase, half an hour before the 15:30 deadline. |

## Decision log

Newest first. One line each: date and time, the decision, the reason. This is how a fresh agent session learns what was already settled.

| When | Decision | Why |
|---|---|---|
| Fri 11 Dec | Repo set up for agents: `AGENTS.md`, `docs/`, dataset helper script. | Shared context for both of us and every session. |

## Build log (for the optional hand-in field)

Builderbase asks, optionally, how Claude Code shaped our workflow, agents or tooling and which parts we wrote with it. Jot notes here as we go so the answer takes two minutes on Sunday.

- Fri 11 Dec: Claude Code read the challenge slides, the kit and every Builderbase page, profiled the dataset, and wrote `AGENTS.md`, `docs/` and `scripts/kit.py`.
