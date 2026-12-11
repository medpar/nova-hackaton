@AGENTS.md

## Claude Code specifics

`AGENTS.md` above is the shared source of truth for every agent. This section only adds what is specific to Claude Code.

- Files in `docs/` are referenced by path on purpose so they load only when needed. Read the one that matches the task; do not turn them into `@` imports, which load on every session.
- Load the `claude-api` skill before writing or changing code that calls the Claude API.
- Use plan mode for any change that spans more than a couple of files or decides architecture, and confirm the plan against `docs/product.md` before implementing.
- Use subagents for wide reads (the dataset's open-text answers, unfamiliar libraries) so the main session keeps its context for building.
- Personal preferences belong in `~/.claude/CLAUDE.md` or a git-ignored `CLAUDE.local.md`, not here.
