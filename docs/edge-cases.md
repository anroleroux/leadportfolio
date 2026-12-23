# Edge cases — tests to pass in the future

Each is written as the test it should become. None passes yet: each needs a decision
first. When one is decided, write the test, make it pass, and move it to the README or
an ADR.

## Value and pricing

1. **A tiny purchase barely moves the value.** *(behaviour today: kept as a regression test)*
    Given a company valued at R3.5M by an earlier purchase and a part at ×0.3, when
    someone buys 0.001% of the company from it, then the value moves by about 0.1%
    (× 0.3 ^ 0.001). Still open: the company's *first* purchase sets the value outright,
    however small it is.

2. **Recorded money moves the value, but not all of it is recorded.**
    Given a company valued by a purchase, when it records revenue or expenses, then its
    value moves in proportion to the projected value (ADR 0009). Still open: pay is
    worked out from appointments at the position's current pay, not from what was
    paid (pay isn't in the ledger), so a pay change re-prices past years; an
    originator can leave expenses unrecorded; and a projected value near zero at the
    latest purchase makes the proportion swing hard. Money investments don't move the
    value, by decision.

3. **Work in the estimate is self-reported.**
    Given task hours estimated by their submitter and time investments valued by their
    investor, then inflated figures don't inflate the estimate. Today both count as
    entered (scoring and acceptance are the only check), hours are estimates rather
    than hours actually worked, and the hourly rate is an average of the company's own
    position pay.

4. **Tuning the demand multiplier.**
    Given real buying patterns, then the decay (1% a day), the step (×1.1), the floor
    (0.25), the size that moves the value all the way (1% of the company) and whether
    the step should depend on how much was bought are set from evidence. Today they are
    guesses.

5. **A multiplier with no ceiling.**
    Given a part that sells every day, then its multiplier levels off. Today it grows
    ×1.1 per purchase, held back only by the 1% daily decay.

6. **A third at a time, but many times.**
    Given one investor buying a third, then a third of the rest, and so on, then they
    still can't end up with nearly everything open in one sitting. Today nothing stops
    repeated purchases (a limit per investor, or a waiting time, would).

7. **Gaming the multiplier.**
    Given a party who buys a tiny amount just to lift a part's multiplier by ×1.1 and
    restart its decay, then it has little effect. Today any purchase, however small,
    steps the multiplier up fully (only its effect on the value is weighted by size).

8. **Sales between owners have no demand signal.**
    Given owners selling a lot of earned or bought stake with no buyers, then the price
    they get falls. Today they always go at the company's value, and the company buys
    back at it.

9. **What the company does with stakes it bought back.**
    Given a stake the company bought back, then it becomes available again for others to
    buy, or for investors to earn through the work. Today it sits with the company.

10. **Buy-back only when there is money.** *(behaviour today: kept as a regression test)*
    Given an open sale worth more than the company budget, then "Sell to the company" is
    refused; once the budget covers it, the seller can sell to the company at any time.

## Authority

11. **Who checks the top originator.**
    Given the originator of a portfolio submits on it, then someone other than them
    accepts it — without a small owner overruling them. Today they accept their own.

12. **Owners and originators disagree.**
    Given an owner holding most of the company and a portfolio originator who isn't an
    owner, then it is clear who decides what in that portfolio. Today it is the
    originator; owners only allocate and grant.

13. **Ledger lines are unchecked.**
    Given an originator records revenue, an expense or a service payment, or an owner
    records a grant, then someone above confirms it. Today they are recorded directly.

## Stakes

14. **Opening too much to investors.**
    Given an originator who opens almost all of a part's free stake, then enough is
    left to break the part down. Today they may open all of it (only the 2% is safe).

15. **Changing a stake after it was bought or earned.**
    Given a buyer owns 10% of MD‑1's stake, when a change to MD‑1's stake (or
    its parent's) is accepted, then what the buyer owns of the company doesn't change.
    Today it is a percent of a percent, so it changes with the parent.

16. **The 2% for a part broken down before it had its own originator.**
    *(decided, ADR 0010: kept as a regression test)*
    Given a part without its own originator, then whoever created it earns the 2%; when
    someone becomes its first originator, then the 2% moves to them; when someone else
    takes over later, then it stays with the first originator.

17. **Percentages always add up to 100.** *(behaviour today: kept as a regression test)*
    Given any series of allocations, purchases, sales, buy-backs and completed tasks,
    then the company's ownership adds up to exactly 100%, despite rounding.

## Projections

18. **Nothing after the last forecast year.**
    Given a product that keeps earning after its five forecast years, then its value
    after them counts (a terminal value). Today the projection stops at the last year,
    so long-lived products are undervalued.

19. **Forecasts are guesses, checked only by scores.**
    Given an optimistic forecast, then the projected value doesn't simply follow it.
    Today the approver's acceptance and others' scores are the only check; nothing yet
    compares a forecast with the revenue and costs that later reach the ledger.

20. **Purchases and projections disagree.**
    Given purchases have valued the company at well under (or over) its likely
    projected value, then something reconciles the two. Today the projection is the
    estimate only until the first purchase; after it, only recorded revenue, expenses and pay carry
    through, in proportion, and a better forecast moves nothing.

21. **One discount rate for every part.**
    Given a proven service and an untried product in one company, then the riskier
    part's profit is marked down more. Today one rate applies to all, and changing it
    re-prices past estimates too.

22. **Shared costs counted twice, or not at all.**
    Given a project that builds a product, then its cost is in one forecast only.
    Today each part forecasts its own figures and nothing checks the split.

## Later

23. **Pay through the ledger.** Not now, by decision: pay per month is shown beside the
    budget.
24. **Two buyers at once.** Online, when two investors buy the last of what is open
    or the same sale at the same moment, then only one purchase goes through.
