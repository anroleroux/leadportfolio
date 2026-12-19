# Investors buy thirds of the free stake, at one share value; the top originator stays in control

_Its pricing (originators' prices, thirds of the free stake) is superseded by ADR 0006._

**Thirds of the free stake.** A component's stake is its 2% originator stake, its parts,
its tasks, and what is left: its free stake, held by its originator. The originator opens
the component to investors (an offering, accepted from above), and each purchase takes a
third of what is free at that moment. A component with 28% free sells 9.33% to its first
buyer and a third of the remaining 18.67% to the next, so it never runs out. A newly
originated part starts with 2% earned and 98% free, all its originator's until they break
it down or investors buy. This replaces offerings of a fixed stake for a fixed price.

**One share value.** A company's shares have one global value, set for now by the latest
sale of any kind (`shareValue`). Offerings and sales default to it; the seller may ask
more when demand is high or less when it is low, and a sale at that price moves the
value. Whether sellers should control that price is open; a proposed mechanism
(rand-weighted reference price, bids and asks, decaying asks, buy-back floor) is in the
README.

**The top originator stays in control.** The approver chain is originators only: the
component's own, then each own originator above. Owners are no longer in it, so buying a
direct holding gives no say over the originators. The originator at the top accepts their
own submissions. This supersedes ADR 0003's owners-in-the-chain rule.

## Considered options

- **Fixed offerings priced by the originator** (the previous rule) — rejected: the stake
  runs out, and each offering set its own price instead of one share value.
- **A fixed fraction of the original free stake per buyer** — rejected: it runs out after
  a few buyers; a fraction of what is left never does.
- **Owners check the top originator** (ADR 0003) — rejected: a small owner could overrule
  the originator. Who does check them is left open.

## Consequences

- Accepting a part or a task now competes with investors for the free stake.
- Tranches shrink with every purchase; a minimum size may be needed.
- A purchase's stake is a percent of its component's stake, so changing a parent's stake
  later changes what the buyer owns of the company.
