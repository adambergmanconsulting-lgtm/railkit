# Editor adapters

Policy and Prefer/Avoid live in `docs/` and `agents/skills/`. Adapters are thin wrappers only.

## Contract

| Prefer | Avoid |
|--------|--------|
| Short must-dos + links to owners | Second policy tree in the editor folder |
| Skill frontmatter that points at `agents/skills/*.md` | Copying Prefer/Avoid tables into adapter bodies |
| At most 3 always-on rules, 30 body lines (editor pack check) | Fat always-on dumps of 400-line docs |

## Included

- [cursor/](cursor/README.md) — Cursor rules + SKILL.md wrappers

## Other tools (wiring note)

Any agent that can load markdown:

1. Point session rules at [templates/agent-session-rules.md](../templates/agent-session-rules.md) or [llm.txt](../llm.txt).
2. Load skill bodies from [agents/skills/](../agents/skills/) by name when the user invokes that intent.
3. Do not fork policy into tool-specific prose.

Examples: Claude Code custom commands, Copilot custom instructions, and similar can symlink or `@`-include `agents/skills/<name>.md`. A full port for every editor is not required.

## Setup preference (developer default)

| Preference | Why |
|------------|-----|
| Cursor + [adapters/cursor](cursor/README.md) | Shipped thin rules/skills; maps 1:1 to `agents/skills/` |
| Any IDE + `llm.txt` + strong CI | Lowest token burn; humans follow the intent router |
| CLI agents (Claude Code and similar) | Point instructions at `llm.txt` / skills; no second policy tree |

Prefer framework fit and situating over a fancier agent. Never trade away CI gates for model choice. Fill [Model niches](../docs/DOCUMENTATION-PRINCIPLES.md#model-niches-host-fill-in) only when the host has chosen; leave Prefer empty otherwise.

### Example model niches fill

Illustrative only — paste into the host Model niches Prefer column if useful, then edit to what your editor actually offers. Do not treat vendor names as framework policy.

| Niche | Prefer (example) |
|-------|------------------|
| Default coding / implement | Cursor Auto (or your default) |
| UX / human-psychology reasoning (not code) | Claude Opus |
| Public / SEO / marketing copy draft | Gemini |
| Complex multi-seam refactor | Grok 4.7 |
| Cheap triage / small edits | Fast / low-cost model in your editor |
