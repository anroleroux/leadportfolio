# leadportfolio

**Lead Portfolio** — a project and product portfolio management platform.
A company's owner allocates a **stake** (a percentage of the company) to a
portfolio; its originator splits that stake over the portfolio's parts and
their tasks, and hands parts to other originators. Completing a task earns
its stake (unless it was done in a paid position), and every stake is worth
more as the company's value grows. No one names a price: the system **estimates**
a company's value at the start — from the **forecasts** of its parts
(each part's revenue and cost per year in a low, likely and high case,
discounted to today and added up), or, before any, from the money, time
and work put in; its first purchase is the ground truth,
every later one moves the value by its demand and size, and revenue
recorded since the latest purchase moves it in proportion to the
projected value it adds. Originators
**open** part of a component's stake to investors — at most a third of it
bought at a time — and it sells at the company's value × that component's
**demand multiplier**, falling each day no one buys and rising when they do.
Owners may **sell** what they own to anyone at the company's value; if no
one buys, the company buys it back when its budget can pay.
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
- **Company** — its value, the one headline figure (estimated — from the
  forecasts once there are any — or set by the latest sale), a chart of
  the value over time beside the projected value as it stood then (the
  likely case as a line, the low – high range shaded, which can be hidden
  to zoom in on the value; each estimate, forecast, purchase, revenue and expense that moved
  either; hover for what happened, or show it as a table), its
  projected value further down as a check (low, likely and high, per part
  with a forecast, and the value as a percent of the likely case; owners
  set the discount rate), the parts
  open to investors with their demand multipliers, who owns what
  (direct, held as originator, earned, bought) and what it is worth;
  stakes for sale (sell yours, buy someone's, or sell to the company when
  no one buys) and past sales; the company's own budget (levies in, grants
  out to parts, buy-backs); and its portfolios; an owner starts a portfolio by allocating
  part of their holding to it, and becomes its originator.
- **Portfolio → Structure** — the component tree with each part's stake,
  and for the selected component its stake and worth, its originator
  (apply to originate it), who owns its stake, investors (what is open,
  its demand multiplier and price; buy some, or open part of the stake as
  its originator), the multiplier also shown on the part in the tree,
  its forecast (revenue, cost and profit per year, and the projected value
  of it and everything below it; submit one, or suggest a change),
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
  `acting_party` (UI state, not a model). **Reset demo** beside it puts
  every model back to the seeded demo (after asking), and acts as Thandi.

A back end (Supabase or Go + Postgres) and the `stg`/`prd` builds come
later, behind `//online` markers.

## Seams

Decision and scoring mechanisms are separate concerns, connected later.
The domain calls only these functions in `ui/layout.js`; replacing their
bodies plugs a mechanism in (see `docs/adr/`):

| Function | Now |
|---|---|
| `authorityOf(componentId)` → party id | the originator holding the component: its own, else the nearest above |
| `approverOf(componentId, submitterId)` → party id | the first originator up the tree — the component's own, then each own originator above — who isn't the submitter; the originator at the top accepts their own (ADR 0005) |
| `estimateValue(companyId, at)` → { value, … } | before any purchase: the likely case of `projectValue` once any part has a forecast; else money put in + time invested + unpaid task hours × `hourlyRate` + 3 × the last 12 months' revenue; at least R100,000, as of `at` (see "Estimating a company's value") |
| `projectValue(companyId, at)` → { low, likely, high, forecasts, rate } \| null | every accepted forecast's profit per future year ÷ (1 + `discountRate`) ^ years from now, added up over the parts; null while no part has one |
| `discountRate(companyId)` → percent | the company's `discount_rate`, else 40 |
| `hourlyRate(companyId)` → rand | the average monthly pay of the company's accepted positions ÷ 173.3 h; R200 while it has none |
| `shareValue(companyId)` → rand | the latest purchase's value moved by `ledgerMove`, else the estimate |
| `ledgerMove(companyId, sale, at)` → { value, before, after, scale } | the latest purchase's value + `scale` × (the projected value with everything recorded − the one with only what was recorded up to that purchase: revenue, expenses and positions' pay; likely case, today's forecasts, discounted to the purchase's year). `scale` = the purchase's value ÷ the projected value at the purchase (the forecasts accepted by then); 1 without forecasts then or while that isn't above zero |
| `valueAt(companyId, at)` → rand | the value at a past moment: the latest purchase by then, moved by `ledgerMove` to then; else the estimate then. `valueHistory` takes it, and `projectValue` then, at every event, for the chart |
| `demandMultiplier(componentId, at)` → number | 1 when opened; × 1.1 with each purchase (restarting at 1.1 after the company's first); × 0.99 per day without one, never below 0.25 |
| `valueAfter(before, multiplier, percent, isFirst)` → rand | the first purchase: before × multiplier; later: before × multiplier ^ min(1, percent ÷ 1%) |
| `maxPurchase(componentId)` → percent | a third of what is open: the most one purchase may take |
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
docs/edge-cases.md  open cases, as tests to pass later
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
                                                    ├─< investments >── parties
                                                    └─< forecasts                 (one accepted per component)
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

Every new component gets an **originator task** worth `ORIGINATOR_STAKE`
(2%) of its stake, created accepted and completed, which no one can change
or take. The other 98% is shared by its child components, its tasks and
what its originator has **opened** to investors (an offering reserves it,
bought or not); what is left is its **free** stake.

Who owns a stake, worked out on read (only accepted rows count):

- the **originator task**'s 2% is **earned** by whoever created the
  component (its `submitted_by`) for as long as it has no originator of
  its own. The task moves to the first one accepted and stays theirs when
  someone else takes the component over. It is earned even in a paid
  position, and can't be sold while it can still move (ADR 0010);
- a **completed** task's stake belongs to whoever did it (**earned**) —
  unless they held a paid position on that component when it was
  completed: paid work earns no stake, and it stays with the holder;
- a **purchase**'s stake belongs to its buyer (**bought**);
- everything else — open tasks, what is opened but not bought, and the
  free stake — belongs to the **originator holding** it: its own originator if it
  has one, else the nearest originator above (**held**).

So the portfolio's originator owns all of it at first; accepting someone
else as originator of a part hands that part's stake over; completing tasks
and purchases turn held stakes into earned and bought ones. Their
**worth** is the percentage × the company's **value**: estimated until the
first sale, then implied by the latest sale (its price ÷ its share of the
company).

Then **sales** move what is owned outright between parties: a direct
holding sold stays direct (the buyer becomes an owner), an earned or
bought stake sold becomes the buyer's **bought** stake, and a stake the
company buys back is the company's own. Held stakes can't be sold this
way — they are sold by opening the part to investors.

### Submission fields

Every **submission** — `components` (except a portfolio's root),
`originations`, `offerings`, `positions`, `appointments`, `tasks`, `investments` and `forecasts` — carries the same
fields. Anyone may submit. Submissions are never rejected: parties
**score** them, and the scores help the **approver** select the next best
item to **accept**. The approver is always an authority *above* the
submitter, never the submitter: the component's own originator, else the
next own originator up the tree. The originator at the top stays in
control: with no one above them, they accept their own (`approverOf`,
ADRs 0003 and 0005; who checks them is an open edge case). Submissions don't necessarily compete; ones not accepted simply
stay `submitted`. Only `accepted` rows count as part of the portfolio
(budget, breakdown, who holds what).

An accepted row is never edited: a change is a new submission whose
`replaces_id` names it, and accepting the replacement marks the original
`superseded`. References to the original (a child's `parent_id`, an
appointment's `position_id`, …) are not rewritten: they are followed through
accepted replacements to the current version when read. The one exception
to "never edited" is a task's working state — `assignee_id` and `progress`
are set directly by the party doing the work, and `completed_at` by the
approver above the assignee when they confirm it done. An originator task's
`assignee_id` is set by the system when the first originator is accepted.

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
| `discount_rate` | number | percent a year that forecast profit is marked down by (see "Projected value"); 40 when a company starts; set directly by an owner |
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

A component opened to investors: how much of its stake the originator
holding it puts up. The system sets the price (see "Pricing"). Only that
originator may open it (it is their held stake that is sold); the approver
above them accepts. One accepted offering per component at a time —
opening more is a change to it (`replaces_id`), never below what is
already bought.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `stake` | number | percent of the component's stake opened in all (bought and not); reserved like a child's or a task's |
| `terms` | text | in words |
| `created_at` | text | |
| + submission fields | | `submitted_by` must be the originator holding the component; `accepted_at` starts its demand clock |

### `purchases`

An investor buying part of what is open on a component — at most a third
of it at a time — at the system's price then. Not a submission: buying is
the investor's choice. The price goes into the component's budget (a
`purchase` transfer), the stake becomes the buyer's (**bought**), the
company's value moves (see "Pricing"), and the component's multiplier
steps up.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `offering_id` | integer | → `offerings.id` |
| `party_id` | integer | → `parties.id`; the buyer, not the originator holding the component |
| `stake` | number | percent of the component's stake; at most a third of what is open |
| `percent` | number | of the company, at the time |
| `multiplier` | number | the component's demand multiplier at the time |
| `value_before` | number | rand: the company's value at the time |
| `price` | number | rand paid: `value_before` × `multiplier` × `percent` ÷ 100 |
| `value_after` | number | rand: the company's value after it (`valueAfter`); the latest purchase's is the company's value |
| `created_at` | text | orders sales: the latest sets the value; restarts the demand clock |

### Pricing

1. **Estimate** — before any purchase, `estimateValue`: see "Estimating a
   company's value" below.
2. **Demand multiplier** per component open to investors — how much the
   part is wanted: 1 when opened; × 0.99 for each day no one buys (never
   below 0.25); × 1.1 with each purchase. Each component keeps its own.
   Its price per 1% of the company = value ÷ 100 × multiplier. Shown on
   the part in the tree, in its Investors section, and on the company
   page.
3. **The company's first purchase** is ground truth: the value becomes its
   price × 100 ÷ its percent of the company (estimate × multiplier), and
   that component's multiplier restarts at 1.1 — its demand is now in the
   value.
4. **Every later purchase** moves the value toward its multiplier, as far
   as its size warrants: value × multiplier ^ (percent of the company ÷
   1%, at most 1). Buying 1% of the company or more at ×0.9 takes 10% off
   the value; buying 0.1% at ×0.9 takes about 1% off; buying in a part at
   ×1.2 lifts it.
5. **A third at a time**: one purchase takes at most a third of what is
   open on the component, so no investor buys everything at once.
6. **Sales between owners and buy-backs** go at the company value (no
   multiplier) and don't move it: they aren't tied to one component.
7. **Revenue and expenses move the value** after the latest purchase
   (`ledgerMove`): what is recorded — and positions' pay — replaces the
   forecast's revenue and cost (see "Projected value"), and the value moves by
   the change in projected value, in proportion — × the purchase's value ÷
   the projected value at the purchase, so a company bought at 90% of its
   projection moves 90% as far. Earn more or spend less than forecast and
   it rises, earn less or spend more and it falls. Both projections use
   today's forecasts and are discounted to the purchase's year, so a
   changed forecast or the passing of time doesn't move it, only what is
   recorded — and pay, which builds up day by day while a position is
   held. A ledger line counts from when it was recorded (`created_at`),
   not only its date, so revenue recorded after a purchase on the same day
   counts after it. The next purchase starts from the moved value.
   **Money investments don't move it**: a loan or revenue-share funding
   is owed back; ownership is bought through purchases, at their price.

So a part nobody wants gets cheaper every day until someone buys — and
that purchase pulls the company's value down a little; a part in demand
costs more with each purchase, and each purchase lifts the value.

### Estimating a company's value

What `estimateValue` does now, and where it could go (pick one, or blend
them, behind the same function). Either way it is the value until the
company's first purchase; after that purchases set the value and
recorded revenue and expenses move it (see "Pricing").

- **Now, once any part has an accepted forecast — projected profit**:
  the likely case of the projected value (see "Projected value"), at
  least R100,000. As of a moment, only forecasts accepted by then count.
- **Now, before any forecast — cost, work and income**, as of a moment (the first purchase
  uses the estimate at its own time):
  - money put in at risk — money investments, from the ledger;
  - time put in — accepted `time` investments at their stated value;
  - unpaid work done — the `hours` of completed tasks × `hourlyRate` (the
    company's average position pay per hour, R200 without positions).
    Work done in a paid position is left out: its pay came from money
    already counted;
  - + 3 × the last 12 months' revenue;
  - at least R100,000.
  So a company built with time, not money, is worth the work in it.
- **Income from the ledger**: replace each part's guessed past years
  with its actual revenue and costs, and fit the coming years to them
  once there are a few months of revenue.
- **Comparables**: the value per rand of revenue (or per completed task)
  of other companies on the platform once they have sales.
- **Score-weighted**: weight the work by its submissions' scores, so
  well-rated breakdowns count for more.

### `forecasts`

What a component is expected to bring in and cost, year by year — its
**own** figures, not its parts' (they carry their own). Guessed bottom-up,
part by part, and replaced with better guesses as real figures come in.
Anyone may submit one; the approver above the submitter accepts. One
accepted forecast per component — a new one is a change to it
(`replaces_id`).

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `component_id` | integer | → `components.id` |
| `years` | array | one entry per year, in order: `{ year, revenue_low, revenue_likely, revenue_high, cost_low, cost_likely, cost_high }` — rand for that calendar year. Each **case** is a whole scenario: `low` is things going badly (lower revenue, usually higher cost), `high` going well. The form fills a blank low or high with the likely figure |
| `created_at` | text | |
| + submission fields | | |

### Projected value

A forecast year's **profit** is its revenue − cost, in each case. Each
profit is **discounted** to today: this year's counts in full, next year's
÷ (1 + rate), the year after ÷ (1 + rate)², … at the company's
`discount_rate` — so at 40%, R140 next year is worth R100 today. Years
before the base year are left out.

**Recorded money replaces the forecast's**: the `revenue` transfers to a
component in a calendar year take the place of its forecast revenue for
that year, and its `expense` transfers the place of its forecast cost, in
every case — all of it once the year is over (nothing recorded is nothing
earned, or spent), at least it in the current year. A year with records
and no forecast counts just those. Service payments between parts count
for neither (the money stays in the company). **Pay** counts as cost
too: pay isn't in the ledger yet, so each accepted appointment's monthly
pay (its position's current version) is counted for the days it was held
in the year, up to today while it is open. A component's
projected value is its own forecast's plus its accepted children's; the
company's is the sum of its portfolios'. All three cases are shown; the
likely one is the estimate. Changing the discount rate re-prices every
forecast at once. Nothing beyond the last forecast year counts (no
terminal value), so a forecast that stops early undervalues a part that
keeps earning.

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
| `kind` | text | `work` \| `originator` (created by the system with every new component: accepted, completed, 2% stake, no hours; can't be changed) |
| `title` | text | |
| `description` | text | |
| `assignee_id` | integer \| null | → `parties.id`; anyone may take an open task. For an `originator` task: the component's creator, then its first originator |
| `progress` | text | `open` \| `in_progress` \| `done` (only meaningful once `status` is `accepted`) |
| `stake` | number | percent of its component's stake (0 for none); its own, not its parent task's |
| `hours` | number \| null | the work it takes, estimated by the submitter (changeable like any field); once completed outside a paid position, it counts toward the company's estimate |
| `completed_at` | text \| null | when the approver above `assignee_id` confirmed it done; from then the task is final and its stake is earned by `assignee_id`, unless they then held a paid position on the component (an `originator` task is always earned) |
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
| `return_kind` | text | `none` \| `repayment` \| `revenue_share` \| `in_kind` (ownership is bought through `purchases`, not invested for) |
| `return_rate` | number \| null | percent: interest for `repayment`, share for `revenue_share`; null otherwise |
| `return_terms` | text | the terms in words |
| `created_at` | text | |
| + submission fields | | `submitted_by` is usually `party_id`; adds `withdrawn` |

Accepting a `money` investment records an `investment` transfer into the
component's budget.

### `sales`

An owner putting what they own outright up for sale, to anyone. Not a
submission: it is their own to sell. No one names a price: a buyer takes
all of it at the company's value then (no ledger line: the money passes
between them, outside the company). If no one buys, the seller may sell it
to the company instead, at the same value, whenever the company's budget
can pay: a `buyback` transfer.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | PK |
| `company_id` | integer | → `companies.id` |
| `seller_id` | integer | → `parties.id` |
| `kind` | text | what is sold: `direct` \| `earned` \| `bought` (never more than the seller owns of it, less their other open sales) |
| `percent` | number | of the company |
| `status` | text | `open` \| `sold` \| `bought_back` \| `withdrawn` |
| `buyer_id` | integer \| null | → `parties.id`; set when `sold`, never the seller |
| `paid` | number \| null | rand: the company's value × `percent` ÷ 100 when sold or bought back |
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
| `created_at` | text | when it was recorded; it counts toward the value from the later of this and `on` |

| `kind` | From → to | Recorded by |
|---|---|---|
| `investment` | outside → a component | accepting a `money` investment |
| `purchase` | outside → a component | buying from a component open to investors |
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
| `submission_model` | text | `components` \| `originations` \| `offerings` \| `positions` \| `appointments` \| `tasks` \| `investments` \| `forecasts` |
| `submission_id` | integer | → that model's `id` |
| `party_id` | integer | → `parties.id`; the scorer. Unique with the two fields above |
| `value` | number | its meaning is the scoring mechanism's |
| `created_at` | text | |

### Derived, not stored

- **Budget** of a component (or of the company) = the sum of its ledger:
  transfers into it less transfers out of it. Pay isn't in the ledger yet:
  the screens show **pay / month** (weekly pay × 52 / 12) beside it.
- **Value** of a company (`shareValue`) = the latest purchase's
  `value_after`, moved by the revenue and expenses recorded since (`ledgerMove`);
  before the first purchase, the estimate.
- **Projected value** of a component (its own forecast and everything
  below it) and of the company, in each case — see "Projected value".
- **Demand multiplier** of a component open to investors — see "Pricing".
- **Originator** of a component = its latest accepted origination's party,
  else the nearest above.
- **Ownership** of a company per party = direct + held + earned + bought
  (see "Ownership — stakes"), after sales, and its **worth** at the
  company's value. What the company bought back is shown as its own.
- **Owners** = parties with a direct holding left, holdings plus direct
  holdings bought, less allocations and direct holdings sold. Owners
  allocate to portfolios and grant from the company budget; they are not
  in the approver chain.

Not modelled yet, by decision: actual payouts (the ledger records money,
it doesn't move it), pay settlement per period through the ledger, how
returns on investments are paid, what the company does with stakes it
bought back (see `docs/edge-cases.md` for these and other open cases), how scores are produced, and the decision/pay mechanisms that will
later replace the originators' authority.

### Seeding

`ui/demo.js` writes every model from one small example. Thandi owns Nkosi
Robotics and allocates 10% of it to one portfolio, "Medium duty
robotics", with one product under it: the MD‑1 Mobile Base (60% of the
portfolio's stake), which Pieter originates.

- **Forecasts** — both parts carry a full forecast for 2026–2031 in all
  three cases, accepted on 2026-11-05: the MD‑1 (pilots only in 2026,
  about eight units in 2027, growing to R9.7m likely revenue in 2031) and
  the portfolio's own overhead (the coordinator, cost only). At the
  company's 40% discount rate they put its starting value at R1,416,521
  (the likely case; −R1,527,321 low, R3,506,251 high). Karoo suggests a
  more optimistic MD‑1 forecast, waiting for Pieter.
- **Value over time** — R100,000 when the company starts; R505,000 the
  next day, by cost, from the money put in; R1,416,521 from the
  forecasts; Karoo buys 10% of MD‑1's stake on 2026-12-10 at demand
  ×0.98 (the first purchase: R1,386,632) and 5% more on 2026-12-15 at
  ×1.05 (R1,405,508); the first pilot MD‑1 sold on 2026-12-18 (R95,000,
  against R0 forecast for 2026) lifts it to R1,499,769.
- **Work** — positions on the MD‑1 (Pieter, Lerato) and the portfolio
  (Thandi), with a pending pay rise and Sipho applying; tasks with stakes
  and hours: Sipho earned the gearbox task's stake (unpaid), Pieter's CAD
  was done in his paid position, two alternative chassis tasks wait to be
  accepted. Money, time and an asset invested, all on the MD‑1 or the
  portfolio.
- **Ownership** — 30% of MD‑1's stake is open to investors; Sipho has put
  his earned stake (0.24% of the company) up for sale.
- **Ledger** — the investments, an expense, both purchases, the pilot
  revenue with its levy, and a grant.

Seven more parties (Naledi Khumalo, Johan Botha, Ayesha Patel, Mandla
Zulu, Riaan Smit, Fynbos Capital, Ubuntu Makers Co-op) have nothing yet,
to test with. Everything is rewritten whenever `DEMO_VERSION` changes
(stored under `demo_version`).
