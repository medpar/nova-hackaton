# Tokenmaxxers — Claude Community × Nova Hackathon

Our entry for **Reinventing Networking in the AI Era** (Nova House, Madrid, 11–13 Dec 2026). The challenge: build AI solutions that help people connect professionally.

**Orbit** is our product: a two-minute interview, spoken or typed, finds what you need and what you can give, and places you in a circle of 3 to 5 people where everyone gives something and receives something, so nobody asks a favour. The 200 people in Nova's dataset are its first members. See [docs/product.md](docs/product.md).

## Team

Mario (lead) and Alonso.

## What is here

| Path | Contents |
|---|---|
| [AGENTS.md](AGENTS.md) | Instructions for AI coding agents (also loaded by Claude Code through `CLAUDE.md`). |
| [docs/hackathon-brief.md](docs/hackathon-brief.md) | Challenge, schedule, deliverables, judging. |
| [docs/dataset.md](docs/dataset.md) | Reference for the organisers' dataset. |
| [docs/insights.md](docs/insights.md) | What the dataset says about networking problems. |
| [docs/product.md](docs/product.md) | What we are building, the demo script, decisions. |
| [docs/agent-workflow.md](docs/agent-workflow.md) | How we work with coding agents and the Claude API. |
| `kit_hackathon_networking/` | The dataset kit provided by Nova (anonymised profiles, fictional names and companies). |
| `src/` | The Orbit app (Next.js): landing page, interview, circle result, Nova House floor, admin. |
| `data/` | Data derived from the kit: member cards, judged links, circles, interface copy, the demo run, the Nova Recruiter guest. |
| `scripts/*.ts` | Precompute, voice agent, demo, guest and smoke scripts. |
| `scripts/kit.py` | Dataset query helper. |
| [.mcp.json](.mcp.json) | Shared MCP servers for Claude Code: the Nova Recruiter MCP. Setup in [docs/agent-workflow.md](docs/agent-workflow.md#nova-recruiter-mcp). |

## Try the dataset helper

Requires Python 3.9+ and no dependencies.

```bash
python3 scripts/kit.py stats
```

```bash
python3 scripts/kit.py paths R026
```

## Setup

Requires Node 20+ and a Claude API key. Voice needs an ElevenLabs account, either through `ELEVENLABS_API_KEY` or a logged-in ElevenLabs CLI.

```bash
npm install
```

```bash
cp .env.example .env
```

Fill in `ANTHROPIC_API_KEY` in `.env` (or add the key later in Admin › Settings), then:

```bash
npm run dev
```

Open http://localhost:3000. The derived data in `data/` is committed, so the app works without recomputing anything.

The same app is deployed at https://orbit-networking.vercel.app. It is in English and Spanish (the EN/ES switch in the header); the Spanish cards and rooms live in `data/es/` and are rebuilt with `npm run translate`.

| Page | What it is |
|---|---|
| `/` | Landing page. |
| `/interview` | The interview call. "Play the saved interview" runs the stage fallback without a microphone or network. |
| `/dashboard` | Orbit for a member. The first visit after the interview plays the arrival at Nova House in 3D; then it is the app: your circle (who you help, who helps you, the open seat and its Nova Recruiter guest), members and chat, calendar, and the circle's meeting. |
| `/admin` | Interviews, interview format, voice agent, demo run, members, circles, matching rules, Nova Recruiter, keys and models. |

Check the demo path (with the dev server running):

```bash
npm run smoke
```

Rebuild the derived data from the kit (calls Claude, resumable):

```bash
npm run precompute -- all
```
