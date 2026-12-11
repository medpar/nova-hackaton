# Tokenmaxxers — Claude Community × Nova Hackathon

Our entry for **Reinventing Networking in the AI Era** (Nova House, Madrid, 11–13 Dec 2026). The challenge: build AI solutions that help people connect professionally.

**Status:** day 1. The repo is set up for working with AI agents; the product idea is being chosen. This README will carry the product description and setup steps once there is something to run.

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

_To be written when the app exists: prerequisites, environment variables (see `.env.example`), how to run it, how to run the demo path._
