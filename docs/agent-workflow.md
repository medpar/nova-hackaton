# Working with AI agents in this repo

How Mario, Alonso and their coding agents work together for the weekend. It follows Anthropic's current guidance for Claude Code and Claude 5 generation models (sources at the end), cut down to what a 48-hour, two-person project needs.

## The ideas behind the setup

- **Context is the scarce resource.** Everything an agent reads competes for its attention. So `AGENTS.md` is short and holds only what every session needs; detail sits in `docs/` and is opened when the task calls for it.
- **Describe the outcome and the reason, then let the agent work.** Current models do better with the goal, the constraints and what "done" looks like than with step-by-step scripts or shouted rules. Hard rules are kept for the few things that really cannot bend (secrets, the dataset folder, not submitting on our behalf).
- **Give the agent a way to check itself.** A command that passes or fails, a script to run, a page to open. Without one, "done" only means "it looks plausible".
- **Write things down where the next session will find them.** Sessions start empty. What we decided lives in `docs/product.md`; what every agent must know lives in `AGENTS.md`.

`AGENTS.md` is the shared file because any coding agent reads it. `CLAUDE.md` imports it with `@AGENTS.md` and adds a few Claude Code specifics, so there is one set of instructions to maintain.

## A good task for an agent

Before sending a prompt, check it has four things:

1. **The outcome**, in terms of what a user or the demo will show. "The match screen lists three people R026 can be introduced to, each with the reason", not "add a matching module".
2. **Where it fits**: the step of the demo script in `docs/product.md` it serves, and the files or folder it should stay within.
3. **What done looks like**: the command to run, the ids to try, the output to expect.
4. **What is off the table**: "no new dependencies", "do not touch the API route", "skip tests for now".

Reference material beats description. Point at a file, paste a screenshot or a sample response, name the dataset ids. If you are unsure what you want, ask the agent to interview you or to propose two options before it writes code.

For anything that touches more than a couple of files or fixes an architectural choice, ask for a plan first (plan mode in Claude Code), read it, then let it implement. For a one-file change, skip the ceremony.

## The loop

1. **Explore.** Have the agent read the relevant code and docs. For wide reads (all open-text answers, a new SDK) use a subagent so the main session keeps its context.
2. **Plan.** Agree the approach against the demo script.
3. **Build.** Small increments; the demo path keeps running.
4. **Verify.** The agent runs it and reports real output. For UI, a screenshot or a browser check. For a data feature, specific ids (`R026` is a good one, see [dataset.md](dataset.md#query-recipes)).
5. **Commit.** A human says when. Small commits with a message that says what now works.

Start a fresh session (`/clear`) when the task changes. A long session full of an earlier problem gets worse at the next one, and anything worth keeping should already be in the repo.

## Two people, several agents, one repo

- **Split by area.** Record who owns which folders in the table in `docs/product.md`. Tell your agent which area it is working in.
- **One writer per set of files.** Two sessions editing the same file is the fastest way to lose an hour. If both of us need the same file, one goes first and pushes.
- **Sync often.** `git pull --rebase` before starting a task and before pushing. Commit working states; push at least every hour or two so the other person's agent sees current code.
- **Parallel sessions on one machine** get their own git worktree so they do not overwrite each other. Merge back to `main` when the piece works.
- **Agree contracts early.** When front end and back end are built in parallel, write the request and response shapes into `docs/product.md` first and have both agents build against them.
- **`main` always demos.** Risky work goes on a branch. Never force-push `main`.

## Verification, hackathon edition

The demo script in `docs/product.md` is the acceptance test. Once the app exists, add one smoke command to `AGENTS.md` that walks the demo path (or its API calls) and fails loudly, and ask agents to run it before saying a task is finished.

- Ask for evidence: the output, the screenshot, the ids used.
- Check the unhappy path that would embarrass us on stage: slow model response, empty result, API error, no network.
- Unit-test only logic that is easy to get subtly wrong (graph paths, date overlaps, parsing P26). Broad test suites are not worth the time this weekend.
- Rehearse the demo on the machine and network it will run on.

## Claude API in the product

Before writing API code, load the `claude-api` skill in Claude Code (or read the SDK docs). Request shapes changed during 2025–2026, and the list below is the part most likely to bite.

**Models** (first-party API, USD per million tokens, as cached on 2026-11-03; check the pricing page before budgeting):

| Model | ID | Input | Output | Use |
|---|---|---|---|---|
| Claude Opus 5.5 | `claude-opus-5-5` | $4 | $20 | Default for everything unless we decide otherwise. |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | $2 | $10 | Cheaper tier, if we choose to trade quality for cost or speed. |
| Claude Haiku 5.5 | `claude-haiku-5-5` | $0.10 | $0.50 | Bulk or latency-critical calls, if we choose to. |
| Claude Fable 5.2 | `claude-fable-5-2` | $8 | $40 | Most capable; long turns. Only if a step clearly needs it. |

Use the IDs exactly as written, with no date suffix. Budget: $100 of credits per person, API only.

**Request shapes that changed:**

- Thinking is `thinking: {type: "adaptive"}`. `budget_tokens` returns a 400, and on Opus 5.5 thinking cannot be disabled. Control depth and cost with `output_config: {effort: ...}`; Opus 5.5 defaults to `medium`, so set it explicitly.
- `temperature`, `top_p` and `top_k` are rejected on current models.
- No assistant prefill. For JSON use structured outputs (`output_config.format`, or the SDK's `messages.parse()`).
- Forcing a tool with `tool_choice` `any` or `tool` returns a 400 on Opus 5.5 and Sonnet 5.5. Use `auto` with `strict: true` on the tool, or structured outputs.
- Stream anything long, and give `max_tokens` room (about 16,000 non-streaming, 64,000 streaming) so answers are not cut off.
- Check `stop_reason` before reading `content`. A request can come back as a `refusal` with HTTP 200; enable server-side fallbacks so a refusal does not break the demo.
- Use the official SDK for the project's language and its typed errors and helpers; do not hand-roll HTTP calls.

**Making it fast and cheap enough for a live demo:**

- Put the stable part of the prompt first (instructions, then dataset context) and enable prompt caching, so repeated calls reuse it. Confirm with `usage.cache_read_input_tokens`; if it stays at zero, something in the prefix changes on every call.
- Send only the rows a call needs. All of `respuestas.json` is about 800 KB; a person's row with history and relations is a few KB.
- Precompute what does not need to be live (graph paths, per-person summaries) and cache model outputs for the ids used in the demo, with a clear way to run them live when a judge asks.

**Credentials:** sign in with `ant auth login`, or put `ANTHROPIC_API_KEY` in `.env` (git-ignored) and list the variable name in `.env.example`. Never paste a key into a prompt, a doc or a commit. If Claude Code warns that its own `/login` is expiring, run `/login` before continuing, or it may switch to the Console sign-in and bill the session to the API credits.

## Nova Recruiter MCP

Status: connected in Alonso's Claude Code on Fri 11 Dec. What it can do, with request shapes and gotchas, is in [mcp-tools.md](mcp-tools.md).

The server is listed in the repo's [`.mcp.json`](../.mcp.json) as `nova-recruiter`, so Claude Code offers it to everyone who opens this folder:

| | |
|---|---|
| Name | `nova-recruiter` |
| Transport | HTTP |
| URL | `https://staging-parallax.preview.novatalent.com/recruiter/mcp` |
| Auth | OAuth (the server answers 401 with a Bearer challenge until you sign in) |

The URL carries no token, which is why it is safe to commit. Each person signs in with their own Nova Recruiter staging account, which a human creates first, including the test-mode checkout ([hackathon-brief.md](hackathon-brief.md#2-nova-recruiter-the-api)).

To connect from Claude Code:

1. Open Claude Code in this folder and approve the `nova-recruiter` project server when asked.
2. Run `/mcp`, pick `nova-recruiter`, sign in in the browser and click "Allow".
3. Check with `claude mcp get nova-recruiter`. It should report the server as connected.

If you are not using the repo's `.mcp.json`, add it for yourself only:

```bash
claude mcp add --transport http nova-recruiter https://staging-parallax.preview.novatalent.com/recruiter/mcp
```

To use it from our own product at runtime, the Claude API's MCP connector can attach a remote MCP server to a request; whether it works with Nova's sign-in is untested.

## Deploying

Every push to `main` deploys production at https://orbit-networking.vercel.app through [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml), whoever pushes. Watch it with `gh run watch` or in the repo's Actions tab.

Why it is not Vercel's own Git integration: the Vercel team is on the Hobby plan, which blocks any deployment whose commit author is not the team owner ("the commit author doesn't have permission to create deployments"), so Alonso's pushes showed as Blocked. The workflow deploys with the owner's token and deletes `.git` first, because the CLI reads the commit author from it and Vercel applies the same check to CLI deploys that carry it. We checked: the same commit is Blocked with `.git` and Ready without it. [`vercel.json`](../vercel.json) switches Vercel's own deploys off for `main` so there is one deploy per push, not one Ready and one Blocked.

One-time setup (Mario, since the token is his): create a token at https://vercel.com/account/tokens, then set it as a repo secret. The command prompts for the value, so it never lands in shell history:

```bash
gh secret set VERCEL_TOKEN -R medpar/orbit-networking
```

Until the secret exists the job fails on its first step with the exact fix, and nothing deploys from `main`. Branch pushes other than `main` still use Vercel's Git integration and are Blocked when Alonso authors them. Deploy by hand with `vercel deploy --prod` from a clone only when a human asks.

## Using the dataset with agents

- Start data questions from `python3 scripts/kit.py` and [dataset.md](dataset.md) so joins and formats are right the first time.
- For open-text analysis, have a subagent label rows and return `id → label`, count in code, and spot-check twenty rows by hand before using the numbers.
- Use persona interviews (`python3 scripts/kit.py interview <id>`) to challenge an idea, to produce realistic demo content, and to evaluate generated messages against the recipient's own P25. Their answers are hypotheses.

## When to add more agent tooling

The setup is deliberately small. Add to it when the same friction shows up twice:

| Friction | Add |
|---|---|
| An agent keeps making the same mistake | One line in `AGENTS.md`, phrased with the reason. |
| A multi-step procedure we repeat (deploy, record the demo, regenerate derived data) | A skill in `.claude/skills/<name>/SKILL.md`; only its description loads until it is used. |
| A rule that applies to one part of the code | A file in `.claude/rules/` with `paths:` frontmatter, loaded when matching files are touched. |
| Something that must never happen, whatever the prompt says | A hook or a permission deny rule in `.claude/settings.json`. Instructions are context; hooks are enforcement. |
| Permission prompts slowing us down | An allowlist in `.claude/settings.json` for the safe commands we run all the time. |

When `AGENTS.md` grows past about 200 lines, or an agent starts ignoring part of it, the fix is to cut it down.

## Sources

- Claude Code docs: [memory and CLAUDE.md](https://code.claude.com/docs/en/memory), [best practices](https://code.claude.com/docs/en/best-practices)
- Anthropic, [The new rules of context engineering for Claude 5 generation models](https://claude.com/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models) (Jul 2026)
- Anthropic support, [Give Claude context: CLAUDE.md and better prompts](https://support.claude.com/en/articles/14553240-give-claude-context-claude-md-and-better-prompts)
- [agents.md](https://agents.md/), the open format for agent instructions
