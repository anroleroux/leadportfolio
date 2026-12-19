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

2. **The value after the first sale ignores new money and revenue.**
    Given a company valued by a sale, when it earns a lot of revenue or takes in a large
    investment, then its value reflects it. Today only sales move it.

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
    Given the originator above breaks a part down before anyone originates it, when
    someone becomes its first originator, then whoever did the breakdown is rewarded.
    Today the newcomer earns all of the 2%.

17. **Percentages always add up to 100.** *(behaviour today: kept as a regression test)*
    Given any series of allocations, purchases, sales, buy-backs and completed tasks,
    then the company's ownership adds up to exactly 100%, despite rounding.

## Later

18. **Pay through the ledger.** Not now, by decision: pay per month is shown beside the
    budget.
19. **Two buyers at once.** Online, when two investors buy the last of what is open
    or the same sale at the same moment, then only one purchase goes through.
