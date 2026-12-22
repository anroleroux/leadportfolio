# Projected profit values the company, built up part by part

_Refines ADR 0006 (the estimate)._

A company's estimate before its first purchase was the money, time and work put in, plus
a multiple of recent revenue. That says what went in, not what will come out, and early
companies have almost no revenue history to project from.

Instead each component — a product, service, project, program or the portfolio itself —
carries a **forecast** of its own revenue and cost for each coming year, in a low, likely
and high case. A forecast is a submission: anyone may submit one, others score it, the
approver above accepts it, and a better guess replaces it as real figures come in. Each
future year's profit is discounted to today at the company's **discount rate** (one rate
per company, set by its owners, 40% to start), and the present values add up from
component to portfolio to company. Once any part has a forecast, the likely case of this
**projected value** is the estimate; before that the cost-based estimate stays. After the
first purchase the projected value is shown beside the value purchases set, as a check.

## Considered options

- **Keep the cost-based estimate** — rejected as the main method: it values effort, not
  prospects. It stays as the fallback and for reference.
- **Top-down: one forecast for the whole company** — rejected: one big guess with no
  reason behind each number. Bottom-up, each figure belongs to the part it comes from
  and to whoever knows it best.
- **One row per component per year** — rejected: a forecast would become several
  submissions to score and accept separately. One forecast holds its years.
- **A discount rate per component** — not yet: one rate per company is simpler to
  reason about; per-part risk is an open edge case.
- **Let the projection replace purchases as the value** — not decided: for now
  purchases still set the value after the first one.

## Consequences

- Negative cases are possible (a project is cost only), so a low-case company value can
  be below zero; the estimate keeps its R100,000 floor.
- No terminal value: profit after the last forecast year counts for nothing.
- Changing the discount rate re-prices every forecast, past estimates included.
