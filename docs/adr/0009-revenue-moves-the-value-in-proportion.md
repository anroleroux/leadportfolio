# Revenue moves the value in proportion to the projected value

_Refines ADRs 0007 and 0008._

The forecasts set a company's starting value (its estimate); after the first purchase,
purchases set it, each moving it toward its demand multiplier as far as its size
warrants. But a company that then sells its products kept the value of its last
purchase, however much revenue came in.

Now revenue recorded in the ledger replaces the forecast's revenue for its part and
year — all of it once a year is over, at least it in the current year — and the value
moves in proportion to the projected value: the latest purchase's value × the
projected value with all recorded revenue ÷ the projected value with only the revenue
recorded up to that purchase (likely case). Both sides use today's forecasts and the
purchase's year as the base, so neither a changed forecast nor the passing of time
moves the value: only revenue. Selling more than forecast lifts it; a year that ends
short of its forecast lowers it. The next purchase starts from the moved value.

Money investments (loans, revenue-share funding) don't move the value: they are owed
back. Ownership is bought through purchases, which already move it by their price and
multiplier.

## Considered options

- **Add a multiple of revenue** (as the cost-based estimate does) — rejected: it ignores
  what was expected, so revenue that merely meets the forecast would still lift the value.
- **Add revenue rand for rand** — rejected for the same reason, and it would overvalue
  money the company was already expected to earn.
- **Let money investments add their amount** — rejected: a loan isn't worth more to
  the owners than it costs them.
- **Use the forecasts as they were at the purchase** — rejected: forecasts accepted
  after the last purchase would count as zero beforehand, so any revenue against them
  would swing the value wildly.

## Consequences

- When the projected value at the latest purchase is zero or below, the value moves by
  the difference in rand instead, since a proportion means nothing there.
- Costs stay as forecast: recorded expenses don't move the value (an open edge case).
- The value is worked out on read, once per change to storage.
