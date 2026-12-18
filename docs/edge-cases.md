# Edge cases — tests to pass in the future

Each is written as the test it should become. None passes yet: each needs a decision
first. When one is decided, write the test, make it pass, and move it to the README or
an ADR.

## Value and selling

1. **A tiny sale shouldn't reset the share value.**
   Given a share value of R3.5M, when 0.001% of the company sells between two parties
   for R1,000 (implying R100M), then the share value barely moves. Today it jumps to
   R100M. See "Share value — proposed mechanism" in the README.

2. **Who controls the asking price.**
   Given a share value, when a seller asks 300% above it, then either the ask is
   allowed (sellers in control) or it is held to a band around the share value.
   Today any price is allowed.

3. **Asks that never sell come down.**
   Given an ask above the share value that sits unsold for a period, then it steps
   down toward the share value. Today it stays until withdrawn.

4. **The first share value, before any sale.**
   Given a company with no sales, when an originator opens a part to investors, then
   an estimated share value prices it. Today the originator must set a price.

5. **What the company does with stakes it bought back.**
   Given a stake the company bought back, then it becomes available again for others to
   buy, or for investors to earn through the work. Today it sits with the company.

6. **Buy-back only when there is money.** *(behaviour today: kept as a regression test)*
   Given an open sale worth more than the company budget, then "Sell to the company" is
   refused; once the budget covers it, the seller can sell to the company at any time.

## Authority

7. **Who checks the top originator.**
   Given the originator of a portfolio submits on it, then someone other than them
   accepts it — without a small owner overruling them. Today they accept their own.

8. **Owners and originators disagree.**
   Given an owner holding most of the company and a portfolio originator who isn't an
   owner, then it is clear who decides what in that portfolio. Today it is the
   originator; owners only allocate and grant.

9. **Ledger lines are unchecked.**
   Given an originator records revenue, an expense or a service payment, or an owner
   records a grant, then someone above confirms it. Today they are recorded directly.

## Stakes

10. **Free stake: investors and the breakdown compete.**
    Given a part with 28% free, when investors keep buying thirds, then the originator
    can still add parts and tasks. Today purchases shrink the room for both.

11. **Tranches get very small.**
    Given many purchases from one part, then a purchase never falls below a minimum
    size (or the part closes to investors). Today each third is smaller without limit.

12. **Changing a stake after it was bought or earned.**
    Given a buyer owns a third of MD‑1's free stake, when a change to MD‑1's stake (or
    its parent's) is accepted, then what the buyer owns of the company doesn't change.
    Today it is a percent of a percent, so it changes with the parent.

13. **The 2% for a part broken down before it had its own originator.**
    Given the originator above breaks a part down before anyone originates it, when
    someone becomes its first originator, then whoever did the breakdown is rewarded.
    Today the newcomer earns all of the 2%.

14. **Percentages always add up to 100.** *(behaviour today: kept as a regression test)*
    Given any series of allocations, purchases, sales, buy-backs and completed tasks,
    then the company's ownership adds up to exactly 100%, despite rounding.

## Later

15. **Pay through the ledger.** Not now, by decision: pay per month is shown beside the
    budget.
16. **Two buyers at once.** Online, when two investors buy the same tranche or the
    same sale at the same moment, then only one purchase goes through.
