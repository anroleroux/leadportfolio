# The 2% originator stake is a task, created with the part

_Refines the 2% originator stake in ADRs 0003 to 0005._

Every new component gets an originator task worth 2% of its stake, created accepted and
completed. Whoever created the component earns it. When the component's first originator is
accepted, the task and its stake move to them; it never moves again, whoever takes the
component over later. If no one ever originates the part, its creator keeps the 2%.

## Considered options

- **A fixed 2% in the ownership calculation** (the previous rule) — replaced: it was
  invisible among the tasks, and a part without an originator left it with the one above.
- **Paying out only once the breakdown is confirmed done** — not chosen: the 2% has always
  been earned at once, and nothing would mark a breakdown as finished.

## Consequences

- A paid position doesn't cancel the originator task, unlike other tasks.
- A creator can't sell the 2% while the part has no originator, as it may still move.
- The first originator gets the 2% even if the creator did the breakdown.
