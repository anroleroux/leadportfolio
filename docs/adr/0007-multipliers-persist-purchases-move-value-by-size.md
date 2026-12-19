# Multipliers persist; later purchases move the value by demand and size; a third at a time

_Refines ADR 0006._

Only the company's **first** purchase sets its value outright (estimate × that
component's multiplier); that component's multiplier then restarts at 1.1, since its
demand is now in the value. After that every component keeps its own multiplier as a
measure of demand: × 0.99 a day without a purchase, × 1.1 with each one.

Every later purchase moves the company's value toward its multiplier, weighted by its
size: value × multiplier ^ min(1, percent of the company ÷ 1%). A purchase of 1% of the
company or more moves it all the way; a smaller one part of the way. So a tiny purchase
at a low multiplier no longer resets the value, and a part in demand lifts it.

One purchase takes at most a third of what is open on a component, so no investor buys
everything at once.

## Considered options

- **Restart every component's multiplier at 1.1 after each purchase** (ADR 0006) —
  rejected: it throws away each part's demand history.
- **Each purchase sets the value outright** (ADR 0006) — rejected: a small purchase
  could swing the whole company's value.
- **Weight by the share of what is open** rather than of the company — rejected: the
  same 10% of a tiny part and of a large one would move the company equally.

## Consequences

- A multiplier can climb without limit while a part sells steadily; only decay checks it.
- Several purchases in a row by one investor still add up to everything open.
- Sales between owners and buy-backs don't move the value.
