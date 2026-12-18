# leadportfolio

**Lead Portfolio** — a project and product portfolio management platform.
A company's owner allocates a **stake** (a percentage of the company) to a
portfolio; its originator splits that stake over the portfolio's parts and
their tasks, and hands parts to other originators. Completing a task earns
its stake (unless it was done in a paid position), and every stake is worth
more as the company's value grows. Originators may **offer** part of a stake
for sale at a price they set, and owners may **sell** what they own to
anyone; the latest sale sets the company's value. If no one buys, the
company buys the stake back at its value, when its budget can pay.
People can also **invest** money, time or assets on agreed terms, or **work**
in salaried positions. Money moves through one **ledger** per company.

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
- **Company** — its value (implied by the latest sale), who owns what
  (direct, held as originator, earned, bought) and what it is worth;
  stakes for sale (sell yours, buy someone's, or sell to the company when
  no one buys) and past sales; the company's own budget (levies in, grants
  out to parts, buy-backs); and its portfolios; an owner starts a portfolio by allocating
  part of their holding to it, and becomes its originator.
- **Portfolio → Structure** — the component tree with each part's stake,
  and for the selected component its stake and worth, its originator
  (apply to originate it), who owns its stake, offerings (buy one),
  positions (apply), tasks (each with a stake: anyone takes an open one and
  moves it on; the authority above the one who did it confirms it done, and
  its stake is earned — unless they did it in a paid position), investments,
  and its budget ledger (revenue, expenses, paying another part for a
  service). Anything not yet
  accepted is shown in place, tagged with its score; every row can be
  submitted to, and accepted rows take a "Suggest a change".
- **Portfolio → Submissions** — everything not yet accepted, highest score
  first. Anyone but the submitter scores 1–5 (one score each, changeable);
  only the approver — the authority above the submitter — sees **Accept**.
  A change shows its field-by-field diff.
- **Acting as** (header) — there is no sign-in offline: pick any party, or
  add a new one, to see the app as them. Stored in localStorage
  `acting_party` (UI state, not a model).

A back end (Supabase or Go + Postgres) and the `stg`/`prd` builds come
later, behind `//online` markers.

## Seams

Decision and scoring mechanisms are separate concerns, connected later.
The domain calls only these functions in `ui/layout.js`; replacing their
bodies plugs a mechanism in (see `docs/adr/`):

| Function | Now |
|---|---|
| `authorityOf(componentId)` → party id | the originator holding the component: its own, else the nearest above |
| `approverOf(componentId, submitterId)` → party id | the first party up the chain — the component's own originator, each own originator above, then the company's owners by direct holding (largest first) — who isn't the submitter; a sole owner at the top accepts their own (ADR 0003) |
| `combineScores(scores)` → number \| null | the sum of the individual values |
| `levyRate(companyId)` → fraction | 0.15 of every revenue, to the company's budget |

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
| `c/<companies.slug>` | A company: value, ownership, budget, portfolios |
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
           ├─< sales >── parties                   (owners selling what they own)
           ├─< transfers                           (the ledger: every budget's money)
           └─< components (company_id: roots only) ─┬─< components (parent_id: the tree)
                                                    ├─< originations >── parties
                                                    ├─< offerings ──< purchases >── parties
                                                    ├─< positions ──< appointments >── parties
                                                    ├─< tasks ──< tasks (parent_id: breakdown)
                                                    └─< investments >── parties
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

Of every component's stake, `ORIGINATOR_STAKE` (2%) is reserved for
breaking it down — like a task that no one else can take — and can't be
given out. The other 98% is shared by its child components, its tasks and
its offerings.

Who owns a stake, worked out on read (only accepted rows count):

- the **2% originator stake** is **earned** by the component's first
  originator (its earliest accepted origination), and stays theirs when
  someone else takes the component over; until it has an own originator
  it is **held** by the one holding it;
- a **completed** task's stake belongs to whoever did it (**earned**) —
  unless they held a paid position on that component when it was
  completed: paid work earns no stake, and it stays with the holder;
- a **bought** offering's stake belongs to its buyer (**bought**);
- everything else — open tasks, unsold offerings and whatever is not given
  out — belongs to the **originator holding** it: its own originator if it
  has one, else the nearest originator above (**held**).

So the portfolio's originator owns all of it at first; accepting someone
else as originator of a part hands that part's stake over; completing tasks
and selling offerings turn held stakes into earned and bought ones. Their
**worth** is the percentage × the company's **value**, which is implied by
the latest sale: its price ÷ its share of the company.

Then **sales** move what is owned outright between parties: a direct
holding sold stays direct (the buyer becomes an owner), an earned or
bought stake sold becomes the buyer's **bought** stake, and a stake the
company buys back is the company's own. Held stakes can't be sold this
way — they are sold through offerings.

### Submission fields

Every **submission** — `components` (except a portfolio's root),
`originations`, `offerings`, `positions`, `appointments`, `tasks` and `investments` — carries the same
fields. Anyone may submit. Submissions are never rejected: parties
**score** them, and the scores help the **approver** select the next best
item to **accept**. The approver is always an authority *above* the
submitter, never the submitter: the component's own originator, else the
next own originator up the tree, else the company's owners (largest holding
first). Only a sole owner submitting at the top, with no one above, accepts
their own (`approverOf`, ADR 0003). Submissions don't necessarily compete; ones not accepted simply
stay `submitted`. Only `accepted` rows count as part of the portfolio
(budget, breakdown, who holds what).

An accepted row is never edited: a change is a new submission whose
`replaces_id` names it, and accepting the replacement marks the original
`superseded`. References to the original (a child's `parent_id`, an
appointment's `position_id`, …) are not rewritten: they are followed through
accepted replacements to the current version when read. The one exception
to "never edited" is a task's working state — `assignee_id` and `progress`
are set directly by the party doing the work, and `completed_at` by the
approver above the assignee when they confirm it done.

| Field | Type | Notes |
|---|---|---|
| `submitted_by` | integer | → `parties.id` |
| `replaces_id` | integer \| null | → the same model's `id`; the accepted row this one would replace |
| `score` | number \| null | the combined score, derived from its `scores` rows by the scoring mechanism (a separate concern, connected later); null until scored. Higher is better |
| `status` | text | `submitted` \| `accepted` \| `superseded` (investments and appointments add `withdrawn`; appointments add `ended`) |
| `accepted_at` | text \| null | when the approver accepted it; null while `submitted` |
| `accepted_by` | integer \| null | → `parties.id`; the approver who accepted it; null while `submitted` |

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

Who originates a component: holds its stake and accepts others'
submissions in it. Anyone may apply by submitting one; the approver above
the applicant accepts. A portfolio's first origination (its starter) is created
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

### `offerings`

Part of a component's stake put up for sale. Only the originator holding
the component may offer (it is their stake that is sold), and they set the
price; the approver above them accepts the offering before it can be
bought. Investors choose whether to buy.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `stake` | number | percent of the component's stake; counts against its 98% like a child's or a task's |
| `price` | number | rand, for the whole offering |
| `terms` | text | in words |
| `created_at` | text | |
| + submission fields | | `submitted_by` must be the originator holding the component |

An accepted offering with no purchase is **open**.

### `purchases`

An investor buying an accepted offering, whole. Not a submission: buying is
the investor's choice. The price goes into the component's budget (a
`purchase` transfer), the stake becomes the buyer's (**bought**), and the
latest purchase sets the company's value.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `offering_id` | integer | → `offerings.id`; unique (one purchase per offering) |
| `party_id` | integer | → `parties.id`; the buyer, not the offering's submitter |
| `created_at` | text | orders sales: the latest sets the value |

### `positions`

An ongoing paid role on a component, settled each pay period. Work done
by a party while appointed to a position on the task's component earns no
stake.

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
| `completed_at` | text \| null | when the approver above `assignee_id` confirmed it done; from then the task is final and its stake is earned by `assignee_id`, unless they then held a paid position on the component |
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
| `return_kind` | text | `none` \| `repayment` \| `revenue_share` \| `in_kind` (ownership is bought through `offerings`, not invested for) |
| `return_rate` | number \| null | percent: interest for `repayment`, share for `revenue_share`; null otherwise |
| `return_terms` | text | the terms in words |
| `created_at` | text | |
| + submission fields | | `submitted_by` is usually `party_id`; adds `withdrawn` |

Accepting a `money` investment records an `investment` transfer into the
component's budget.

### `sales`

An owner putting what they own outright up for sale, at an asking price,
to anyone. Not a submission: it is their own to sell. A buyer takes all of
it at the asking price (no ledger line: the money passes between them,
outside the company), and that price sets the company's value. If no one
buys, the seller may sell it to the company instead, at the company's
current value, if the company's budget can pay: a `buyback` transfer.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `company_id` | integer | → `companies.id` |
| `seller_id` | integer | → `parties.id` |
| `kind` | text | what is sold: `direct` \| `earned` \| `bought` (never more than the seller owns of it, less their other open sales) |
| `percent` | number | of the company |
| `price` | number | rand, asked for all of it |
| `status` | text | `open` \| `sold` \| `bought_back` \| `withdrawn` |
| `buyer_id` | integer \| null | → `parties.id`; set when `sold`, never the seller |
| `paid` | number \| null | rand: `price` when sold, the value-based amount when bought back |
| `closed_at` | text \| null | when sold, bought back or withdrawn |
| `created_at` | text | |

### `transfers`

The ledger: every movement of money into, out of and between budgets, one
ledger per company. Each component has a budget and so does the company
itself (`null` for a component id below). Rows are recorded directly, not
submitted, and never edited.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `company_id` | integer | → `companies.id` |
| `kind` | text | see below |
| `amount` | number | rand, positive |
| `from_component_id` | integer \| null | → `components.id`; the budget paying, null for the company's own (or from outside) |
| `to_component_id` | integer \| null | → `components.id`; the budget receiving, null for the company's own (or going outside) |
| `party_id` | integer \| null | → `parties.id`; the outside party, when there is one (investor, buyer) |
| `source_model` | text \| null | the row that caused it: `investments`, `purchases`, `sales` (a buy-back) or `transfers` (a levy's revenue) |
| `source_id` | integer \| null | → that model's `id` |
| `description` | text | |
| `on` | text | date |
| `recorded_by` | integer | → `parties.id` |
| `created_at` | text | |

| `kind` | From → to | Recorded by |
|---|---|---|
| `investment` | outside → a component | accepting a `money` investment |
| `purchase` | outside → a component | buying an offering |
| `revenue` | outside → a component | the originator holding it |
| `levy` | a component → the company | automatically with each revenue, `levyRate` of it |
| `grant` | the company → a component | an owner |
| `service` | a component → another component | the originator holding the payer, for work done |
| `expense` | a component → outside | the originator holding it |
| `buyback` | the company → outside | a seller selling to the company |

### `scores`

Every individual score a party gives a submission — all kept, so a scoring
mechanism can recombine them later. Scores are anonymous to other parties:
`party_id` is for one-party-one-score and audit, never shown.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `submission_model` | text | `components` \| `originations` \| `offerings` \| `positions` \| `appointments` \| `tasks` \| `investments` |
| `submission_id` | integer | → that model's `id` |
| `party_id` | integer | → `parties.id`; the scorer. Unique with the two fields above |
| `value` | number | its meaning is the scoring mechanism's |
| `created_at` | text | |

### Derived, not stored

- **Budget** of a component (or of the company) = the sum of its ledger:
  transfers into it less transfers out of it. Pay isn't in the ledger yet:
  the screens show **pay / month** (weekly pay × 52 / 12) beside it.
- **Value** of a company = the latest sale's price × 100 ÷ its percent of
  the company — a purchase of an offering or a `sold` sale (a buy-back
  pays the value, so sets none); none until the first sale.
- **Originator** of a component = its latest accepted origination's party,
  else the nearest above.
- **Ownership** of a company per party = direct + held + earned + bought
  (see "Ownership — stakes"), after sales, and its **worth** at the
  company's value. What the company bought back is shown as its own.
- **Owners** = parties with a direct holding left, holdings plus direct
  holdings bought, less allocations and direct holdings sold.

Not modelled yet, by decision: actual payouts (the ledger records money,
it doesn't move it), pay settlement per period through the ledger, how
returns on investments are paid, what the company does with stakes it
bought back, how scores are produced, and the decision/pay mechanisms that will
later replace the originators' authority.

### Seeding

`ui/demo.js` writes every model from one example — Thandi owns Nkosi
Robotics, allocates 10% to the "Medium duty robotics product range" and
splits it; Pieter originates the prototype project, Sipho has earned one
task's stake, Lerato's firmware was done in her paid position, Karoo bought
an offered 20% of MD‑1 (setting the value at R3.5M), Sipho has put his
earned stake up for sale (the company can't buy it back yet), and the
ledger holds
investments, a grant, a service payment, an expense and a revenue with its
levy — reseeding whenever `DEMO_VERSION` changes
(stored under `demo_version`).
