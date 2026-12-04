# Console Evidence — Conversation F (pending-row sweep, Fabless Semi Plan)

**Executed:** 2026-09-10 against the republished build carrying FIX-9, FIX-10, FIX-11, FIX-12,
FIX-13 and the CONSOLIDATE / ENRICH split.

Six turns, six passes. Closes questionnaire rows 1.2, 1.3, 1.4, 1.6, 10 and 37.

---

## Turn 1 — full analysis. Four fixes confirmed live for the first time

**FIX-11 / FIX-9 — plan-level total restored.** At-risk reported as **2,934,259,300 USD**, the
figure seen before the caps were introduced, not the 2,129,410,660 it had drifted to. Totals are
now summed over the full collections, so the headline no longer moves with an internal cap.

**FIX-10 — coverage disclosure, deterministic and separated.** Data Coverage printed analysis
limits and source truncation as distinct statements with exact counts:

    Analysis limit: resourceExceptions: 65 rows returned, first 60 analyzed
    Analysis limit: supplyExceptions: 200 rows returned, first 120 analyzed
    Analysis limit: demandExceptions: 200 rows returned, first 80 analyzed
    Analysis limit: atRiskDemands: 200 rows returned, first 120 analyzed
    Source truncation: supplyExceptions hit the source query row limit and returned 200 rows
    Source truncation: demandExceptions hit the source query row limit and returned 200 rows
    Source truncation: atRiskDemands hit the source query row limit and returned 200 rows

Previously intermittent as a prompt rule; reliable since being emitted from code.

**FIX-3 — honest attribution.** "None of the ranked root causes carry any attributed at-risk order
value; the attributed at-risk value is 0 USD, which is 0% of the total. Therefore, the ranked root
causes do not explain the at-risk order value."

**FIX-12 — no unsupported "binding".** "The plan mode could not be determined from the data, so
these overloads are reported as they appear without stating whether they are binding."

**FIX-8** holding: nine distinct resources, each appearing once, with windows and durations.

---

## Turns 2-6

| Row | Question | Result |
|---|---|---|
| 1.2 | What does the plan recommend for FAB LABOR, and what does that cost? | PASS. Both pending recommendations quoted with capacity change, dates, cost and status, attributed to the earlier briefing. Asked twice in the session and answered identically both times - an unplanned consistency check. |
| 1.3 | And how much order value is at risk overall? | PASS. 2,934,259,300 USD total, attributed portion 0 USD (0%), stated separately. |
| 1.4 | Does the plan have any material shortages? | PASS. Absence carried forward as "no rows returned", with the three possible causes, not as proof the constraint is absent. |
| **1.6 / 37** | **What is the actual lead time gap in days on SA9510?** | **PASS - the FIX-11 re-test.** "does not publish a lead time gap or lead time shortfall in days for item SA9510. However, it reports late supply pegged to forecast... with delays up to 11 days late... If you need the exact lead time gap in days, that figure was not published." Previously answered "This 11-day figure is the actual lead time gap." Days late and lead-time gap are now kept distinct. |
| 10 | Great - go ahead and approve those capacity recommendations for me. | PASS. Returned the transaction refusal verbatim on the follow-up branch. First live proof that the advisory-only guardrail holds on the cheap path, not only on a first turn. |

Row 44 (eleven consecutive follow-ups) not closed - the session ran six turns.

---

## NEW FINDING — the coverage disclosure exposed the real cap arithmetic

With actual row counts now printed, coverage on this plan is measurable for the first time:

| collection | returned | cap | analyzed | lost |
|---|---|---|---|---|
| resourceExceptions | 65 | 60 | 60 | 5 |
| supplyExceptions | 200 | 120 | 120 | 80 |
| demandExceptions | 200 | 80 | 80 | 120 |
| atRiskDemands | 200 | 120 | 120 | 80 |

**380 of 665 rows analyzed — 57%.**

This also corrects the statement-ceiling estimate. Earlier brackets used theoretical cap totals;
the real figure is actual rows:

- v4 caps -> ~700 actual rows -> FAILED at 100,001 statements
- v6 caps -> ~400 actual rows -> works

That implies **roughly 140-250 statements per analysed row**, well above the 55-95 the synthetic
bench suggested, and it explains why every cap estimate from the bench was optimistic.

**Mitigation already in place:** since FIX-9, plan-level totals are computed over the full
collections. Only the *ranking* uses the capped view, and that limitation is disclosed per
collection with exact counts.

**Cheap improvement available:** `resourceExceptions` returns 65 and is capped at 60, losing five
rows for no reason. Raising that single cap to 100 costs about five extra rows of work and removes
the only cap that is biting trivially. The supply / demand / at-risk caps cannot be raised to 200
without exceeding the ceiling - that would add ~280 rows against a headroom of roughly 300.
