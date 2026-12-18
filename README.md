# leadportfolio

**Lead Portfolio** — a project and product portfolio management platform.
A company's owner allocates a **stake** (a percentage of the company) to a
portfolio; its originator splits that stake over the portfolio's parts and
their tasks, and hands parts to other originators. Completing a task earns
its stake, and every stake is worth more as the company's value grows.
People can also **invest** money, time or assets on agreed terms, or **work**
in salaried positions.

Built the **unframe** way (see `.claude/skills/unframe/SKILL.md`): plain
HTML/CSS/JS, a small Proxy reactivity core, and an `awk`-based Makefile that
composes everything into one static `ui/dist/index.html`. No framework, no npm.
Its sibling [vequir](https://github.com/anroleroux/vequir) follows the same
conventions.

Served at **anroleroux.co.za/leadportfolio** (the `anroleroux` GitHub Pages
project site under the user site's custom domain).

## Status

Offline build only. The relational models (see "Models") are seeded with
one demo company and portfolio, and the screens cover ownership and the
whole submission loop:

- **Home** — the companies; start one (you own all of it).
- **Company** — its value (record a new valuation as an owner), who owns
  what (direct, held as originator, earned) and what it is worth, and its
  portfolios; an owner starts a portfolio by allocating part of their
  holding to it, and becomes its originator.
- **Portfolio → Structure** — the component tree with each part's stake,
  and for the selected component its stake and worth, its originator
  (apply to originate it), who owns its stake, positions (apply), tasks
  (each with a stake: anyone takes an open one and moves it on; the
  originator confirms it done, and its stake is earned), investments and
  revenue. Anything not yet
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
their bodies plugs a mechanism in (see `docs/adr/`):

| Function | Now |
|---|---|
| `authorityOf(componentId)` → party id | the originator holding the component: its own, else the nearest above |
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
  comps/   header  home  company  portfolio  queue  submit
  img/     favicon.svg
make/      tpl.mk (compose macro)  js.map  web.map
docs/adr/  architecture decisions
GLOSSARY.md  the domain's terms
```

## Routes

| Path | View |
|---|---|
| `""` | Home: what the platform is for, and the companies (any unknown path falls back to it) |
| `c/<companies.slug>` | A company: value, ownership, portfolios |
| `p/<root.slug>` | A portfolio's structure, its root selected |
| `p/<root.slug>/<component.slug>` | The structure with that component selected |
| `p/<root.slug>/submissions` | The portfolio's submissions not yet accepted |

Keys: `Esc` closes the submission form.

## Models

One localStorage key per model, each a JSON array of rows; relations are
ids. Terms follow `GLOSSARY.md`. Money is in South African rand (ZAR); dates
and timestamps are ISO 8601 text.

```
companies ─┬─< holdings >── parties                (who owns the company directly)
           ├─< valuations                          (what it is worth, over time)
           └─< components (company_id: roots only) ─┬─< components (parent_id: the tree)
                                                    ├─< originations >── parties
                                                    ├─< positions ──< appointments >── parties
                                                    ├─< tasks ──< tasks (parent_id: breakdown)
                                                    ├─< investments >── parties
                                                    └─< revenues
parties ─┬── submission fields on every submission (replaces_id: a change to an accepted row)
         └─< scores >── any submission (submission_model, submission_id)
```

### Ownership — stakes

All ownership is a percentage of a **company**. Its owners hold it directly
(`holdings`). An owner **allocates** part of their holding to a portfolio:
the root component's `stake` is a percent of the company, carved out of the
holding of whoever started it. Below the root every `stake` is a percent of
its **parent's** stake — a component's of its parent component's, a task's
of its component's — and the stakes given out under one component never add
up to more than 100%.

Who owns a stake, worked out on read (only accepted rows count):

- a **completed** task's stake belongs to whoever did it (**earned**);
- everything else under a component — open tasks' stakes and whatever is
  not given out — belongs to the **originator holding** it: its own
  originator if it has one, else the nearest originator above (**held**).

So the portfolio's originator owns all of it at first; accepting someone
else as originator of a part hands that part's stake over; completing tasks
turns held stakes into earned ones. Percentages only move when work is
done; their **worth** is the percentage × the company's latest valuation.

### Submission fields

Every **submission** — `components` (except a portfolio's root),
`originations`, `positions`, `appointments`, `tasks` and `investments` — carries the same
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
are set directly by the party doing the work, and `completed_at` by the
originator holding it when they confirm it done.

| Field | Type | Notes |
|---|---|---|
| `submitted_by` | integer | → `parties.id` |
| `replaces_id` | integer \| null | → the same model's `id`; the accepted row this one would replace |
| `score` | number \| null | the combined score, derived from its `scores` rows by the scoring mechanism (a separate concern, connected later); null until scored. Higher is better |
| `status` | text | `submitted` \| `accepted` \| `superseded` (investments and appointments add `withdrawn`; appointments add `ended`) |
| `accepted_at` | text \| null | when the authority accepted it; null while `submitted` |

### `companies`

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `slug` | text | unique; URL segment |
| `name` | text | |
| `summary` | text | |
| `created_at` | text | |

Starting a company gives its starter a 100% holding.

### `holdings`

Direct ownership of a company. Not submissions: recorded when a company
starts (trading holdings is not modelled yet).

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `company_id` | integer | → `companies.id` |
| `party_id` | integer | → `parties.id` |
| `percent` | number | of the company; a company's holdings add up to 100 |
| `created_at` | text | |

A party's **direct** ownership is their holdings less the stakes of the
portfolios they started (their allocations).

### `valuations`

What a company is worth, recorded by an owner (a party with a holding).
The latest by `as_of` prices every stake.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `company_id` | integer | → `companies.id` |
| `value` | number | rand |
| `as_of` | text | date |
| `note` | text | what changed |
| `recorded_by` | integer | → `parties.id` |
| `created_at` | text | |

### `parties`

Anyone who submits, invests or works.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `name` | text | |
| `kind` | text | `person` \| `organisation` (whether organisations are allowed is still open) |
| `created_at` | text | |

### `components`

The portfolio tree. A row with no parent is a **portfolio** (the root),
belonging to a company.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `parent_id` | integer \| null | → `components.id`; null for a root portfolio. Nesting is unconstrained |
| `kind` | text | `portfolio` \| `program` \| `project` \| `product` \| `service` \| `capability` (business capability) |
| `slug` | text | URL segment; unique, except that a replacement keeps the slug of the row it replaces (the current accepted version is the one a slug resolves to) |
| `name` | text | |
| `summary` | text | |
| `company_id` | integer \| null | → `companies.id`; set on roots only, null below |
| `stake` | number | percent: of the **company** on a root (allocated from its starter's holding), of the **parent's stake** below |
| `position` | integer | order among siblings |
| `created_at` | text | |
| + submission fields | | roots are created `accepted`; `submitted_by` is the owner who allocated the stake |

### `originations`

Who originates a component: holds its stake and accepts submissions in it.
Anyone may apply by submitting one; the originator currently holding the
component accepts. A portfolio's first origination (its starter) is created
accepted with it.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `party_id` | integer | → `parties.id`; usually `submitted_by` (self-application) |
| `created_at` | text | |
| + submission fields | | |

A component's **own originator** is the party of its latest accepted
origination (by `accepted_at`); without one, the nearest originator above
**holds** it.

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
sub-tasks. Its stake is earned by whoever completes it — an investment of
time open to anyone; salaried work is paid through positions instead.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `parent_id` | integer \| null | → `tasks.id`; null for a top-level task |
| `title` | text | |
| `description` | text | |
| `assignee_id` | integer \| null | → `parties.id`; anyone may take an open task |
| `progress` | text | `open` \| `in_progress` \| `done` (only meaningful once `status` is `accepted`) |
| `stake` | number | percent of its component's stake (0 for none); its own, not its parent task's |
| `completed_at` | text \| null | when the originator holding it confirmed it done; from then its stake is earned by `assignee_id` and the task is final |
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
- **Originator** of a component = its latest accepted origination's party,
  else the nearest above.
- **Ownership** of a company per party = direct + held + earned (see
  "Ownership — stakes"), and its **worth** at the latest valuation.

Not modelled yet, by decision: actual money transfers and payouts, pay
settlement per period, how money flows between the company and its
portfolios, trading holdings, how an investment's `equity` return turns
into a stake (it is terms only for now), how scores are produced, and the
decision/pay mechanisms that will later replace the originator's authority.

### Seeding

`ui/demo.js` writes every model from one example — Thandi owns Nkosi
Robotics, allocates 10% to the "Medium duty robotics product range" and
splits it; Pieter originates the prototype project and has earned one
task's stake — reseeding whenever `DEMO_VERSION` changes
(stored under `demo_version`).
