# The system prices shares: an estimate, then sales as ground truth, with a demand multiplier per component

_Refined by ADR 0007: only the company's first purchase sets the value outright and restarts its multiplier; later purchases move the value by demand and size._

_Supersedes the pricing in ADR 0005 (originator's or sellers' prices, thirds of the free
stake)._

No party names a price. A company starts at a system estimate (`estimateValue`: money put
in at risk + 3 × the last 12 months' revenue, at least R100,000). The originator holding a
component opens part of its stake to investors — an amount, not a price. Each component
open to investors has a demand multiplier: 1 when opened, × 0.99 for every day no one
buys (never below 0.25), and 1.1 against the new value after a purchase. Its price per 1%
of the company is the company's value × its multiplier. Every purchase is ground truth:
its price sets the company's value, which then prices every stake and every other
component. Sales between owners and buy-backs go at the company's value.

Buyers choose how much of what is open to buy; the originator controls how much is open,
so the stake doesn't run out unless they let it.

## Considered options

- **Originators or sellers set prices** (ADRs 0003–0005) — rejected: prices should come
  from demand, not from whoever sells.
- **Multipliers that compound on the value** (price = value × multiplier, multiplier
  keeps growing) — rejected: each purchase already moves the value by its multiplier, so
  a growing multiplier on top would double-count; after a purchase the multiplier
  restarts at 1.1 against the new value.
- **Thirds of the free stake per buyer** (ADR 0005) — dropped: the originator now opens
  an explicit amount, and buyers pick how much of it to buy.

## Consequences

- A purchase of a part nobody wanted (multiplier below 1) lowers the company's value.
- Revenue or investment after the first sale no longer moves the value; only sales do.
- The decay and step rates are guesses, kept as constants in one place.
