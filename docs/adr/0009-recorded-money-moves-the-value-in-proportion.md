# Recorded revenue, expenses and pay move the value in proportion to the projected value

_Refines ADRs 0007 and 0008._

The forecasts set a company's starting value (its estimate); after the first purchase,
purchases set it, each moving it toward its demand multiplier as far as its size
warrants. But a company that then sold its products, or overspent, kept the value of its
last purchase.

Now what is recorded in the ledger replaces the forecast for its part and year: its
`revenue` transfers the forecast's revenue, its `expense` transfers the forecast's
cost, together with the pay of its positions (worked out from appointments, since pay
isn't in the ledger yet: monthly pay for the days held) — all of it once a year is over,
at least it in the current year. The value moves by the change in the projected
value — with everything recorded, less with only what was recorded up to the latest
purchase (likely case) — in proportion: × the purchase's value ÷ the projected value at
the purchase. Both sides use today's forecasts and the purchase's year as the base, so neither a changed forecast nor the passing of time moves the value: only what
is recorded, and pay as it builds up. Earning more or spending less than forecast lifts it; earning less or
spending more lowers it. The next purchase starts from the moved value.

Money investments (loans, revenue-share funding) don't move the value: they are owed
back. Ownership is bought through purchases, which already move it by their price and
multiplier. Service payments between parts don't count either: the money stays in the
company.

## Considered options

- **Add a multiple of revenue** (as the cost-based estimate does) — rejected: it ignores
  what was expected, so revenue that merely meets the forecast would still lift the value.
- **Add revenue rand for rand** — rejected for the same reason, and it would overvalue
  money the company was already expected to earn.
- **Revenue only, costs as forecast** — rejected: a part that sells as planned but
  overspends would keep its value.
- **Expenses without pay** — rejected: a year that is over would count no salaries,
  so finished years would look more profitable than they were.
- **Let money investments add their amount** — rejected: a loan isn't worth more to
  the owners than it costs them.
- **Use the forecasts as they were at the purchase** for the change — rejected: forecasts
  accepted after the last purchase would count as zero beforehand, so anything recorded
  against them would swing the value wildly. Only the proportion (`scale`) uses them.
- **Scale by after ÷ before, both with today's forecasts** — rejected: accepting a
  more optimistic forecast raised the base and so *lowered* the value.

## Consequences

- When there were no forecasts at the latest purchase, or the projected value then was
  zero or below, the value moves by the change in rand (scale 1).
- A ledger line counts from when it was recorded, not only its date.
- Pay is counted at each position's current pay; once pay goes through the ledger,
  that replaces it. Pay builds up daily, so the value of a company with paid
  positions drifts down a little each day unless revenue comes in.
- The value is worked out on read, once per change to storage.
