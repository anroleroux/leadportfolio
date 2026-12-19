# Edge cases — tests to pass in the future

Each is written as the test it should become. None passes yet: each needs a decision
first. When one is decided, write the test, make it pass, and move it to the README or
an ADR.

## Value and pricing

1. **A tiny purchase shouldn't reset the company's value.**
   Given a company valued at R3.5M and a part whose multiplier has decayed to 0.3, when
   someone buys 0.001% of the company from it, then the value barely moves. Today that
   purchase sets the value to R1.05M. (Weight sales by size, or average over a window.)

2. **The value after the first sale ignores new money and revenue.**
   Given a company valued by a sale, when it earns a lot of revenue or takes in a large
   investment, then its value reflects it. Today only sales move it.

3. **The estimate ignores work done.**
   Given a company built with time and no money, then its estimate reflects the
   completed work. Today it is the R100,000 floor. (See "Estimating a company's value"
   in the README.)

4. **Tuning the demand multiplier.**
   Given real buying patterns, then the decay (1% a day), the step (×1.1), the floor
   (0.25) and whether the step should depend on how much was bought are set from
   evidence. Today they are guesses.

5. **Gaming the multiplier.**
   Given a party who buys a tiny amount just to reset a part's decay or to move the
   company's value, then it has little effect. Today any purchase, however small,
   restarts the clock and sets the value.

6. **Sales between owners have no demand signal.**
   Given owners selling a lot of earned or bought stake with no buyers, then the price
   they get falls. Today they always go at the company's value, and the company buys
   back at it.

7. **What the company does with stakes it bought back.**
   Given a stake the company bought back, then it becomes available again for others to
   buy, or for investors to earn through the work. Today it sits with the company.

8. **Buy-back only when there is money.** *(behaviour today: kept as a regression test)*
   Given an open sale worth more than the company budget, then "Sell to the company" is
   refused; once the budget covers it, the seller can sell to the company at any time.

## Authority

9. **Who checks the top originator.**
   Given the originator of a portfolio submits on it, then someone other than them
   accepts it — without a small owner overruling them. Today they accept their own.

10. **Owners and originators disagree.**
   Given an owner holding most of the company and a portfolio originator who isn't an
   owner, then it is clear who decides what in that portfolio. Today it is the
   originator; owners only allocate and grant.

11. **Ledger lines are unchecked.**
   Given an originator records revenue, an expense or a service payment, or an owner
   records a grant, then someone above confirms it. Today they are recorded directly.

## Stakes

12. **Opening too much to investors.**
    Given an originator who opens almost all of a part's free stake, then enough is
    left to break the part down. Today they may open all of it (only the 2% is safe).

13. **Changing a stake after it was bought or earned.**
    Given a buyer owns 10% of MD‑1's stake, when a change to MD‑1's stake (or
    its parent's) is accepted, then what the buyer owns of the company doesn't change.
    Today it is a percent of a percent, so it changes with the parent.

14. **The 2% for a part broken down before it had its own originator.**
    Given the originator above breaks a part down before anyone originates it, when
    someone becomes its first originator, then whoever did the breakdown is rewarded.
    Today the newcomer earns all of the 2%.

15. **Percentages always add up to 100.** *(behaviour today: kept as a regression test)*
    Given any series of allocations, purchases, sales, buy-backs and completed tasks,
    then the company's ownership adds up to exactly 100%, despite rounding.

## Later

16. **Pay through the ledger.** Not now, by decision: pay per month is shown beside the
    budget.
17. **Two buyers at once.** Online, when two investors buy the last of what is open
    or the same sale at the same moment, then only one purchase goes through.
