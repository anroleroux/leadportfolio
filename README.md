# leadportfolio

**Lead Portfolio** — a project and product portfolio management platform.
Work is planned as a breakdown (portfolio → projects/products → work items);
people **invest time or money** in the pieces they believe in, or **work on**
them, and are **remunerated** in different ways according to the terms set on
the work.

Built the **unframe** way (see `.claude/skills/unframe/SKILL.md`): plain
HTML/CSS/JS, a small Proxy reactivity core, and an `awk`-based Makefile that
composes everything into one static `ui/dist/index.html`. No framework, no npm.
Its sibling [vequir](https://github.com/anroleroux/vequir) follows the same
conventions.

Served at **anroleroux.co.za/leadportfolio** (the `anroleroux` GitHub Pages
project site under the user site's custom domain).

## Status

Offline build only. The relational models (see "Models") are seeded with
one demo portfolio, and the screens cover the whole submission loop:

- **Home** — the portfolios; start a new one (you become its originator).
- **Portfolio → Structure** — the component tree, and for the selected
  component its positions (apply), tasks (sub-tasks; take one you hold a
  position for and move it on), investments and revenue. Anything not yet
  accepted is shown in place, tagged with its score; every row can be
  submitted to, and accepted rows take a "Suggest a change".
- **Portfolio → Submissions** — everything not yet accepted, highest score
  first. Anyone but the submitter scores 1–5 (one score each, changeable);
  only the authority sees **Accept**. A change shows its field-by-field diff.
- **Acting as** (header) — there is no sign-in offline: pick any party, or
  add a new one, to see the app as them. Stored in localStorage
  `acting_party` (UI state, not a model).

A back end (Supabase or Go + Postgres) and the `stg`/`prd` builds come
later, behind `//online` markers.

## Seams

Decision and scoring mechanisms are separate concerns, connected later.
The domain calls only these two functions in `ui/layout.js`; replacing
their bodies plugs a mechanism in (see `docs/adr/0001-…`):

| Function | Now |
|---|---|
| `authorityOf(componentId)` → party id | the originator of the component's portfolio |
| `combineScores(scores)` → number \| null | the sum of the individual values |

## Build

```bash
make dev                         # → ui/dist/index.html (+ 404.html, img/)
make dev BASE=/leadportfolio/    # what the Pages workflow builds
make clean
```

`BASE` is written into `<base href>`; the router and every relative URL
resolve against it. The default (`/ui/dist/`) suits a static server at the
repo root (`python3 -m http.server`, then open `/ui/dist/`). The page is also
published as `404.html`, so deep links load the app on GitHub Pages.

`.github/workflows/pages.yml` builds and deploys on every push to **any
branch** — staging: the most recent push is what is live.
One-time setup: **Settings → Pages → Source: GitHub Actions**, and under
**Settings → Environments → github-pages → Deployment branches and tags**
allow all branches (by default only `main` may deploy).

## Layout

```
ui/
  layout.html  layout.css  layout.js  reactivity.js  demo.js
  comps/   header  home  portfolio  queue  submit
  img/     favicon.svg
make/      tpl.mk (compose macro)  js.map  web.map
docs/adr/  architecture decisions
GLOSSARY.md  the domain's terms
```

## Routes

| Path | View |
|---|---|
| `""` | Home: what the platform is for, and the portfolios (any unknown path falls back to it) |
| `p/<root.slug>` | A portfolio's structure, its root selected |
| `p/<root.slug>/<component.slug>` | The structure with that component selected |
| `p/<root.slug>/submissions` | The portfolio's submissions not yet accepted |

Keys: `Esc` closes the submission form.

## Models

One localStorage key per model, each a JSON array of rows; relations are
ids. Terms follow `GLOSSARY.md`. Money is in South African rand (ZAR); dates
and timestamps are ISO 8601 text.

```
parties ─┬─< components (originator_id: roots only) ─┬─< components (parent_id: the tree)
         │                                            ├─< positions ──< appointments >── parties
         │                                            ├─< tasks ──< tasks (parent_id: breakdown)
         │                                            ├─< investments >── parties
         │                                            └─< revenues
         ├── submission fields on every submission (replaces_id: a change to an accepted row)
         └─< scores >── any submission (submission_model, submission_id)
```

### Submission fields

Every **submission** — `components` (except a portfolio's root),
`positions`, `appointments`, `tasks` and `investments` — carries the same
fields. Anyone may submit. Submissions are never rejected: parties
**score** them, and the scores help the authority (for now the
**originator** of the root component) select the next best item to
**accept**. Submissions don't necessarily compete; ones not accepted simply
stay `submitted`. Only `accepted` rows count as part of the portfolio
(budget, breakdown, who holds what).

An accepted row is never edited: a change is a new submission whose
`replaces_id` names it, and accepting the replacement marks the original
`superseded`. References to the original (a child's `parent_id`, an
appointment's `position_id`, …) are not rewritten: they are followed through
accepted replacements to the current version when read. The one exception
to "never edited" is a task's working state — `assignee_id` and `progress`
are set directly by the party doing the work.

| Field | Type | Notes |
|---|---|---|
| `submitted_by` | integer | → `parties.id` |
| `replaces_id` | integer \| null | → the same model's `id`; the accepted row this one would replace |
| `score` | number \| null | the combined score, derived from its `scores` rows by the scoring mechanism (a separate concern, connected later); null until scored. Higher is better |
| `status` | text | `submitted` \| `accepted` \| `superseded` (investments and appointments add `withdrawn`; appointments add `ended`) |
| `accepted_at` | text \| null | when the authority accepted it; null while `submitted` |

### `parties`

Anyone who submits, invests or works.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `name` | text | |
| `kind` | text | `person` \| `organisation` (whether organisations are allowed is still open) |
| `created_at` | text | |

### `components`

The portfolio tree. A row with no parent is a **portfolio** (the root); its
`originator_id` is the top authority over every component beneath it.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `parent_id` | integer \| null | → `components.id`; null for a root portfolio. Nesting is unconstrained |
| `kind` | text | `portfolio` \| `program` \| `project` \| `product` \| `service` \| `capability` (business capability) |
| `slug` | text | URL segment; unique, except that a replacement keeps the slug of the row it replaces (the current accepted version is the one a slug resolves to) |
| `name` | text | |
| `summary` | text | |
| `originator_id` | integer \| null | → `parties.id`; set on roots only, null below |
| `position` | integer | order among siblings |
| `created_at` | text | |
| + submission fields | | roots are created `accepted` by their originator |

The originator of any component is found by walking `parent_id` to the root.

### `positions`

An ongoing paid role on a component, settled each pay period.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `title` | text | e.g. "Mechanical engineer" |
| `description` | text | |
| `pay` | number | per pay period, set by the originator for now |
| `pay_period` | text | `week` \| `month` |
| `openings` | integer | how many parties may hold it at once |
| `created_at` | text | |
| + submission fields | | |

### `appointments`

A party holding a position for a span of time. A party applies by
submitting one; competing applicants are scored and the originator's
acceptance appoints them.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `position_id` | integer | → `positions.id` |
| `party_id` | integer | → `parties.id` |
| `starts_on` | text | date |
| `ends_on` | text \| null | date; null while open-ended |
| `created_at` | text | |
| + submission fields | | `submitted_by` is usually `party_id` (self-application) |

### `tasks`

The work breakdown. A task belongs to a component and may be broken into
sub-tasks. It carries no pay of its own: work is paid through positions.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `parent_id` | integer \| null | → `tasks.id`; null for a top-level task |
| `title` | text | |
| `description` | text | |
| `assignee_id` | integer \| null | → `parties.id`; should hold an accepted appointment on the component |
| `progress` | text | `open` \| `in_progress` \| `done` (only meaningful once `status` is `accepted`) |
| `position` | integer | order among siblings |
| `created_at` | text | |
| + submission fields | | |

### `investments`

Resources put into a component at risk, on terms fixed when offered.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `party_id` | integer | → `parties.id`; the investor |
| `kind` | text | `money` \| `time` \| `asset` |
| `description` | text | what is put in, e.g. "CNC machining, 40 h" |
| `value` | number | rand value; for `money` the amount itself |
| `hours` | number \| null | for `time` only |
| `return_kind` | text | `none` \| `repayment` \| `revenue_share` \| `equity` \| `in_kind` |
| `return_rate` | number \| null | percent: interest for `repayment`, share for `revenue_share` / `equity`; null otherwise |
| `return_terms` | text | the terms in words |
| `created_at` | text | |
| + submission fields | | `submitted_by` is usually `party_id`; adds `withdrawn` |

### `revenues`

Income earned by a component (a product or service).

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `amount` | number | |
| `received_on` | text | date |
| `description` | text | |

### `scores`

Every individual score a party gives a submission — all kept, so a scoring
mechanism can recombine them later. Scores are anonymous to other parties:
`party_id` is for one-party-one-score and audit, never shown.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `submission_model` | text | `components` \| `positions` \| `appointments` \| `tasks` \| `investments` |
| `submission_id` | integer | → that model's `id` |
| `party_id` | integer | → `parties.id`; the scorer. Unique with the two fields above |
| `value` | number | its meaning is the scoring mechanism's |
| `created_at` | text | |

### Derived, not stored

- **Budget** of a component = accepted `money` investments + revenues on it,
  less the pay of its accepted, current appointments. Until pay settlement
  per period is modelled, the screens show its two sides: **money in** and
  **pay / month** (weekly pay × 52 / 12).
- **Originator** of a component = the root's `originator_id`.

Not modelled yet, by decision: actual money transfers and payouts, pay
settlement per period, how scores are produced, and the decision/pay
mechanisms that will later replace the originator's authority.

### Seeding

`ui/demo.js` writes every model from one example portfolio ("Medium duty
robotics product range"), reseeding whenever `DEMO_VERSION` changes
(stored under `demo_version`).
