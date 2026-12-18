# Acceptance comes from above; value comes from sales; money moves through one ledger

_Partly superseded by ADR 0005: owners are no longer in the approver chain, and investors buy thirds of a part's free stake instead of fixed offerings._

**Acceptance from above.** No one accepts their own submission. The approver is the first
party up a chain who isn't the submitter: the component's own originator, then each own
originator further up the tree, then the company's owners by holding (largest first). So
an originator's own submissions (a task, a pay change, an offering of their stake) go to
the originator above them, and a portfolio originator's go to the company's owners. The
one exception is a sole owner submitting at the top with no one above: they accept their
own, or nothing could ever start. Confirming a task done follows the same rule, with the
party who did it in place of the submitter. The rule lives in one seam, `approverOf`, so a
consensus mechanism can replace it later.

**Value from sales.** Only the originator holding a component may offer part of its stake,
at a price they set; the approver above accepts the offering, and investors decide whether
to buy. The latest purchase implies the company's value (price ÷ the offering's share of
the company), which prices every stake. No one records a valuation by hand. Ownership is
therefore no longer an investment return: investments give money back (repayment, revenue
share), offerings sell ownership.

**One ledger.** Every budget — each component's and the company's own — is the balance of
one `transfers` ledger per company. Money in (investment, purchase, revenue), out
(expense) and between budgets (a levy on revenue to the company, grants from the company,
payments for services between components). A component that earns money keeps it, less
the levy, and pays other parts for their services; the company funds parts through
grants. The levy rate is a seam (`levyRate`).

Alongside: the originator holding a component always keeps 2% of its stake
(`ORIGINATOR_STAKE`) for breaking it down, and a task done in a paid position on its
component earns no stake — that work is already remunerated.

## Considered options

- **The authority accepts their own submissions** (the previous rule) — rejected: an
  originator could give themselves stakes, pay and offerings unchecked.
- **Owners record valuations** — rejected: a number no one paid is not a value; a sale is.
- **All money goes to the company, which decides** — rejected as the only path: parts
  that earn would depend on the centre for every expense. Kept as one path (levy + grants).
- **Parts trade freely without a levy** — rejected: the company carries shared costs and
  would have no income.

## Consequences

- An offering by an originator who doesn't hold the component can't be accepted.
- A stake's worth changes only with a sale, however much work is done in between.
- Pay is not yet settled through the ledger; the screens show pay per month beside the
  budget.
