# Ownership flows down a stake tree, held by originators until earned

A company's owners allocate part of their holding to a portfolio as its stake; every
component's and task's stake is a percentage of its parent's. A completed task's stake
belongs to whoever did it; everything else belongs to the originator holding that part
(its own originator, else the nearest above), so handing a part to a new originator hands
over its stake. Ownership is worked out from this tree on read, never stored per party,
so one structure answers both "who decides here" and "who owns what". Every stake is a
percentage of the company, so its worth comes from the company's valuation, not from the
money a portfolio itself earns or spends.

## Considered options

- **Stored per-party ledger of ownership grants** — rejected for now: it duplicates the
  tree and drifts when parts are re-originated; derivation keeps one source of truth. A
  ledger becomes necessary once holdings are traded or ownership must be frozen at a date.
- **Stakes as a share of the portfolio's own profit** — rejected: it would tie ownership
  to internal accounting between portfolios rather than to the company's value.
