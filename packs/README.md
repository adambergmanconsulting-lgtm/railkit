# Packs

Principles (owners, ranks, skills) live in `docs/` and `agents/`. They do not require a language or an editor.

| Pack | Path | What it is |
|------|------|------------|
| JS / TS reference checks | [js/](js/) | Node 20 line-budget, ownership, file-size, and unused-export scripts. Other stacks replace these with their own commands and keep the same ranks. |
| Cursor | [../adapters/cursor/](../adapters/cursor/) | One editor adapter. Always-on rules: at most 3, at most 30 body lines (`check-always-on-rules.js`). |

### Non-JS hosts (replace these three)

Copy `docs/` and `agents/` (and a thin editor adapter if you want). Skip this `packs/js/` folder. In host fill-ins, replace:

| Kit JS default | Host fills |
|----------------|------------|
| `npm run check:railkit` (umbrella) | One local+CI command that runs doc ownership + size/ratchet checks |
| `check:unused-export` / Knip | Language-equivalent unused-export tool, or `queued` with owner + due |
| `npm test` / testing-bar unit command | Host unit (and e2e) commands in [testing-bar Host fill-in](../docs/ops/testing-bar.md#host-fill-in) |

Ranks and skills stay the same. See language matrix: [code-quality-and-refactor.md](../docs/ops/code-quality-and-refactor.md#language-equivalent-knip-class).

Install profiles: `--profile core` (default) or `--profile product` (adds ui + fit). See [docs/00-QUICK-START.md](../docs/00-QUICK-START.md#profiles) and [ADOPTION.md — Repo profile](../docs/ADOPTION.md#repo-profile-fill-once).
