# Mutation chrome (CRUD visibility)

**Purpose:** How create / update / delete capability maps to visible chrome and multi-step create honesty. Portable Prefer/Avoid; host fills action ids, gates, and surfaces.  
**Owns:** action → gate → surface contracts; illegal = absent; create entry × state; create-session holder cleanliness.  
**Does not own:** UX rank conflicts ([ui-principles.md](ui-principles.md)); locked labels ([ui-naming.md](ui-naming.md)); regions ([in-page-layout.md](in-page-layout.md)); leftover fork touch rules ([ongoing-engineering-bar.md](../../ops/ongoing-engineering-bar.md)); when to test ([testing-bar.md](../../ops/testing-bar.md)).

## Fast path (read first)

- One **action contract**: stable id × capability gate × chrome surfaces × object noun.
- Chrome and API share the **same gate name** for that action.
- **Illegal = absent** (hide; do not grey out a peer-illegal control).
- **Create** is entry × resource state, not one Prefer for every “new”.
- Multi-step create: name **holders**; Prefer clear vs keep per entry; fail-if prior map bleeds.
- Lock with a visibility / cleanliness **matrix** plus one adversarial unit for privilege parity.
- Ranks that bite: ui-principles **1** safety, **2** representational truth, **3** path gravity.

## Why

Scattered `if (role)` checks in buttons drift from API policy. One surface works; a sibling still uses a leftover narrower gate. Create flows keep a prior draft after Cancel. Soft review fakes confidence. Incomplete create lands in edit silently. Users and agents then invent parallel Prefer prose per screen.

## Action → gate → surface

| Prefer | Avoid |
|--------|--------|
| One contract module (or table) chrome and API both read | Per-component role checks that disagree with the handler |
| Named surfaces (toolbar, row overflow, settings) per action | The same verb on three menus with three different gates |
| Compose capabilities (`canManageX`) for shared manage verbs | Equating one seat flag with every manage verb |
| Narrow gates only for irreversible / ownership verbs (trash, transfer) | Proxy-delete because “they can edit the row” |
| Snapshot matrix: actor flags × action → visible | Happy-path-only “admin can invite” tests |

**Fail if:** actor A can complete the job on surface 1 but the matching control is missing (or blocked) on surface 2 while the Prefer already grants the capability; or a peer sees a control they cannot legally run.

**Host fill-in:** list action ids, gates, surfaces, and the path to the contract module under Host fill-in below.

## Illegal = absent

| Prefer | Avoid |
|--------|--------|
| Hide illegal actions | Disabled Invite / Delete that peers cannot use |
| Empty overflow when nothing is legal | A menu that exists only to show greyed items |
| Permission denied Moment only when the user already tried a legal path | Standing “you cannot” essay on every card |

Aligns with [ui-principles.md](ui-principles.md) Rank 1–3 and [in-page-layout.md](in-page-layout.md) Unit overflow.

## Create entry × resource state

Blank create, import/paste create, and create-while-editing are different **entries**. Empty vs non-empty target state changes the outcome (open first record, fill in place, or create sibling).

| Prefer | Avoid |
|--------|--------|
| Prefer matrix row per create entry × state | One Prefer covering blank create **and** import fill |
| Preserve an armed “for other” target until options are ready | Collapsing to “me” mid-fetch because the option list is incomplete |
| Adversarial unit: empty+content → same id; empty+blank → refuse; non-empty → new sibling id | Happy-path-only create tests |

**Fail if:** blank create invents a sibling over an empty bag that Prefer said must open or fill first; or import with real content leaves the primary empty while creating a sibling.

## Create-session cleanliness

Name session **holders** (source text, mapped draft, queues, arms, handoffs). For each create **entry** (cancel, try again, second attempt, remount), mark holders `must_clear`, `may_keep`, or `arm_as_entry`.

| Prefer | Avoid |
|--------|--------|
| Clear mapped draft / conversion / queue on cancel, new convert, or idle remount | Merge helpers that keep Person A’s review draft while converting Person B |
| Soft review shows at least one concrete uncertainty + an escape to fix mapping | Soft review that only says “looks good, continue” |
| Incomplete create that owed a Check / review step → toast and return to empty create | Silent fallthrough to EDITING when Check was owed |

**Fail if:** after cancel or try again, the preview still shows a prior person or map; or failed create lands in edit without the owed review step.

## Proof (Rank 2)

| Prefer | Avoid |
|--------|--------|
| Snapshot (or table-driven) matrix for visibility and cleanliness Prefer grids | Only e2e screenshots of one happy role |
| Adversarial unit for privilege parity (composed authority without the seat label) | Seat-label-only happy paths |
| Product Prefer in this owner (or host domain owner that links here); code owns the resolver | Dual Prefer prose in every screen doc |

When behavior moves, satisfy [testing-bar.md](../../ops/testing-bar.md). Extend the host harness named in that file’s Host fill-in.

## Host fill-in

| Item | Host value |
|------|------------|
| Action contract module / table | _(path)_ |
| Capability helpers (compose manage vs ownership) | _(names)_ |
| Create entry × state Prefer owner (if specialized) | _(path or “this file”)_ |
| Session cleanliness matrix / adversarial suite | _(paths)_ |

## Related

- UX ranks: [ui-principles.md](ui-principles.md) · skill `ui-review`
- Shared contract leftovers: [ongoing-engineering-bar.md](../../ops/ongoing-engineering-bar.md)
- Shared contracts layer: [application-layering.md](../../engineering/architecture/application-layering.md)
- Labels: [ui-naming.md](ui-naming.md)
