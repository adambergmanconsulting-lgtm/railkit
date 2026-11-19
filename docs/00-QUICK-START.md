# Quick start (install this working system into a repo)

**Purpose:** Merge these owners, skills, and checks into an existing codebase so people and agents share one situating path (open the one right owner doc before edit) and the same tighten-only quality checks.

**Source:** copy framework owners from this repo (`docs/`, `agents/`, packs, adapters) into the host. Do not keep this checkout’s root hub as the host product README.

**Host naming:** install uses host-native paths and commands (`scripts/…`, `npm run check:quality`). The only product attribution is [working-agreements-note.md](../templates/working-agreements-note.md) written to `docs/ops/`.

## Fast path (read first)

1. Fill [ADOPTION.md — Repo profile](ADOPTION.md#repo-profile-fill-once), then pick a [profile](#profiles).
2. Run `node scripts/install/copy-kit-to-host.js --target <hostDir> --profile core` (any repo) or `--profile product` (UI + fit). Or copy per [What to copy](#what-to-copy).
3. Point the host intent router at the installed rows. Use [templates/host-readme-stub.md](../templates/host-readme-stub.md). Do not keep the framework folder’s own `README.md` as the host product hub. Install drops UI/fit intents when those packs are omitted.
4. Confirm `architecture-budgets.json` `roots` (and extensions for non-JS). The script sets `["src"]` when `src/` exists, or `["apps","packages"]` when both exist. Otherwise set roots by hand ([code-quality-and-refactor.md](ops/code-quality-and-refactor.md#architecture-roots-examples)).
5. Wire `package.json` check scripts to the installed script paths (see below). Then follow [ADOPTION.md](ADOPTION.md). The script keeps files that already exist (`--force` overwrites). It writes `docs/ops/working-agreements-note.md` (attribution) and `docs/ops/repo-profile.md`. When `architecture-ratchet.json` is still the default, it sets ceilings from the current file counts and does not raise a ceiling you already changed.
6. Rank **7:** wire `check:unused-export` (`queued` with owner+due, or the host’s unused-export tool) when Rank **1** and **2** hold. It is not part of the foundation umbrella until you choose. A queued due before today fails that command.
7. Optional: when adopt holds, run `--normalize` to drop the install manual and adopt skill. Detail: [ADOPTION.md](ADOPTION.md#normalize-brand-exit).

## Profiles

| Profile | Packs | Use when |
|---------|-------|----------|
| `core` (default) | `core` | Libraries, CLIs, backends, any repo without product UI/fit templates |
| `product` | `core,ui,fit` | Apps with UI chrome and external user/fit claims |
| custom | `--packs core,ui` (etc.) | Mix packs; `hosting` is always opt-in |

```bash
node scripts/install/copy-kit-to-host.js --target <hostDir> --profile core
node scripts/install/copy-kit-to-host.js --target <hostDir> --profile product
node scripts/install/copy-kit-to-host.js --target <hostDir> --profile product --packs core,ui,fit,hosting
```

Forks: pass `--upstream-url https://github.com/<org>/<repo>` so outside-framework links rewrite to your framework checkout (default: this repo’s GitHub URL).

## What to copy

| Pack | From the framework | Into host |
|------|--------------------|-----------|
| core | `docs/` except `MAP.md` and `ops/rank-chain-example.md` | `docs/` (merge; keep host product specs) |
| core | `agents/` | `agents/` |
| core | Cursor rules and skills | `.cursor/` |
| core | `adapters/README.md`, `llm.txt`, `AGENTS.md` | same paths |
| core | `templates/agent-session-rules.md` | Host `.cursorrules` |
| core | `templates/host-readme-stub.md` | Host `README.md` if missing |
| core | JS pack `packs/js/` | `scripts/<area>/` (default); optional `--scripts-nested` for a temporary nested folder |
| ui (product) | `docs/product/heuristics/ui-*.md`, layout, living-design | same paths |
| fit (product) | `customer-targets.md`, `customer-fit.md` | same paths |
| hosting (opt-in) | `infra/` including the example contract | `infra/` |

Links that point outside the framework are rewritten to the framework repository on copy. Host text is rewritten to `check:quality` and `scripts/` paths. Without `ui` / `fit`, install also strips matching intent lines and CANONICAL rows.

Pull requests: [templates/pr-checks.yml](../templates/pr-checks.yml) (the install script copies it when `.github/workflows/` is empty). It runs `npm run test --if-present` and `npm run check:quality` on `pull_request` only. A host with no test script still passes that step. If the default-branch deploy workflow already runs those commands, do not add a second push job.

## Scripts layout (JS pack)

Check scripts resolve the repo root by walking up to `docs/CODE-FIRST.md` + `package.json` ([`packs/js/lib/repo-root.js`](../packs/js/lib/repo-root.js)).

- **Merge (default):** `scripts/documentation/…` and `scripts/architecture/…`
- **Nested (opt-in `--scripts-nested`):** temporary nested folder under `scripts/`; `--normalize` flattens it to the merge paths

Example `package.json` scripts for the default merge layout. The umbrella honors `CHECK_FROM` (`documentation`, `ownership`, `architecture`, `ratchet`) so a long run can resume from a step that already passed:

```json
{
  "scripts": {
    "check:documentation": "node scripts/documentation/check-documentation.js",
    "check:documentation:ownership": "node scripts/documentation/check-documentation-ownership.js",
    "check:architecture": "node scripts/architecture/check-architecture.js",
    "check:architecture:ratchet": "node scripts/architecture/check-architecture-ratchet.js",
    "check:unused-export": "node scripts/unused-export/check-unused-export.js",
    "check:editor-rules": "node scripts/editor/check-always-on-rules.js",
    "check:quality": "node scripts/check-umbrella.js"
  }
}
```

After Rank **1**–**2** hold, add `&& npm run check:unused-export` to the umbrella when `unused-export.json` mode is `knip` (or keep `queued` with a live clock). `check:editor-rules` applies when the Cursor adapter is installed (at most 3 always-on rules, at most 30 body lines).

## Prerequisites

- The JS pack needs Node 20+. Other stacks keep the docs and skills and fill their own check commands.
- An editor or agent that can load markdown skills. A Cursor adapter is included. Others: [adapters/README.md](../adapters/README.md).

## Verify

```bash
npm run check:quality
```

Then open [ADOPTION.md](ADOPTION.md) and run the bootstrap sequence on the host’s real docs.
