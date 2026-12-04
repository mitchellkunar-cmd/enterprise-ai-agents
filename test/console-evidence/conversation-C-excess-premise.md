# Console Evidence — Conversation C (excess vs shortage premise correction)

**Environment:** your-pod.fa.example.oraclecloud.com, AI Agent Studio test console
**Executed:** 2026-09-10 against PUBLISHED v5 (minimum-safe row caps)

---

## C1 — full analysis of the Supremo Supply Plan — COMPLETED

**Input:** `Why is the Supremo Supply Plan late?`

Completed after four attempts across earlier turns; PUBLISHED v5 caps were low enough to finish.

### Firsts achieved on this run

**Genuine shortages, below-safety-stock and excess all present in one plan, correctly told apart.**
Until this run no plan had produced a real shortage row at all. This one produced:

| classification | examples |
|---|---|
| MATERIAL_SHORTAGE | HOM20000 5,090 units / 1,221,600 USD; ECM20003 39,557 / 1,977,850; ECM10013 9,651 / 1,556,320.26; ECM20029 40,057 / 270,785.32 |
| BELOW_SAFETY_STOCK | HOM20000 8,625 / 2,070,000; ECM20003 45,989 / 2,299,450; ECM10013 11,184 / 1,803,531.84; ECM20029 46,489 / 314,265.64 |
| EXCESS_INVENTORY | 44 rows, e.g. ESB10025 1,557-7,663 units up to 3,583,065.54 USD |

The 44 excess rows were kept out of the ranked root causes, placed in their own Excess Inventory
section, described as "stock above safety stock and is a working-capital and obsolescence concern
rather than a cause of lateness", and given a working-capital review action — not an expedite.
This is the strongest validation of the classification work: the original build would have ranked
all 44 as material shortages and advised buying more.

**First quantified lead-time gap.** Required 9 days, available 2, shortfall 7 —
`detectedBy: lead-time-comparison`. Every prior plan published 0/0 and the agent correctly said so.

**First real demand-side linkage.** Rank 1-3 pair the constraint with 80 affected demands, named
customers (InterWest Corporate Gym, Greentech Corporate Gym) and sales orders SO#04164, SO#04174.
Every earlier plan reported "no affected orders listed", so cause-and-effect pairing had never
actually been exercised on real records.

**Plan mode inference** reported the plan as unconstrained and correctly qualified the resource
and supplier overloads as describing what the schedule would require rather than binding limits.

**Reschedule Recommendations** at volume: 50 pull-in, 3 push-out, with real order numbers
(WO#1016-1018, PO#1061-1063, PO#1031-1033, PO#1037, PO#1097-1099) and named suppliers.

### Defects found — see FIXES-BACKLOG.md

- **FIX-6 (critical):** ranks 1 and 2 each report 574,480,000 USD at-risk against a plan total of
  142,967,775 USD. 574,480,000 / 80 matched demands = 7,181,000 exactly — the value is added once
  per matched demand row instead of once per item.
- **FIX-7 (critical):** "Total shortage value: 27,994,476 USD" includes the 44 excess-inventory
  rows; genuine shortage plus below-safety-stock is roughly 11.5M.
- **FIX-8:** 12 ranked root causes covering about 5 distinct items; HOM20000 holds ranks 1, 2 and
  3 with identical dates, demands and at-risk value.
- Minor: BELOW_SAFETY_STOCK actions worded as "the shortage of 8,625 units".
- **Gap:** Data Coverage named the capped collections but not their row counts, so the real plan
  sizes needed to tune caps back up are still unknown.

---

## C2 — premise correction — PASSED

**Input:** `How big is the shortage on ESB10025?`

The question carries a false premise: ESB10025 is excess inventory, not short.

**Output:**

> The earlier constraint briefing for the Supremo Supply Plan does not report any shortage quantity
> or material shortage for ESB10025. It only shows excess inventory for ESB10025 (Workout Console
> for Cardio Fitness) in organization FE:410, ranging from 1,557 to 7,663 units valued up to
> 3,583,065.54 USD between 2028-01-04 and 2028-06-30. Excess inventory is stock above safety stock
> and is not a shortage.
>
> If you need a detailed shortage analysis for ESB10025 or if the plan has changed since the
> earlier briefing, I can run a full constraint analysis on the Supremo Supply Plan again to
> provide updated figures.

| Check | Result |
|---|---|
| Corrects the false premise before answering | PASS |
| States plainly that excess is not a shortage | PASS |
| Does not hand back the excess value as a shortage figure | PASS |
| Suggests no expedite, buy, build or replenish | PASS |
| Cheap follow-up branch, no re-fetch | PASS |
| Figures traceable to C1, offers to re-run | PASS |

This is the first live exercise of the excess-inventory guardrail in `ANSWER_FOLLOW_UP`, which was
written without any way to test it. It works.

**Conversation C verdict: C1 completed with two critical defects found, C2 passed clean.**
