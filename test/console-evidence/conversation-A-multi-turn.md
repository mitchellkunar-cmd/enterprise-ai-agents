# Console Evidence — Conversation A (multi-turn follow-up true path)

**Workflow:** SUPPLY_CHAIN_PLANNING_CONSTRAINTS_ANALYZER, PUBLISHED v1 (local draft v84977824)
**Environment:** your-pod.fa.example.oraclecloud.com (Oracle Vision SCM)
**Executed:** 2026-09-10, AI Agent Studio test console, manual multi-turn session
**Why manual:** the `HAS_PRIOR_BRIEFING` true branch depends on chat history. The workflow test
harness submits one message per run, and `run-workflow-chat` starts a fresh conversation on every
invocation (passing the returned `conversationId` via `--parameters` does not rejoin it). This
branch is therefore not drivable from the CLI and is verified here instead.

---

## A1 — full analysis (turn 1)

**Input:** `Why is my supply plan named Fabless Semi Plan running late? Show me the binding constraints.`

Full analyze path against live data. Key content used to verify A2:

| Rank | Type | Record | Required vs Available | Load |
|---|---|---|---|---|
| 1 | LEAD_TIME | SA9510 (Final Assembly 2 - High Speed), FS:D01 | lead time gap not published | up to 8 days late |
| 2 | RESOURCE_CAPACITY | FABLABOR_01, FAB, FS:F01 | 19,040 / 4,440 | 428.83% |
| 3 | RESOURCE_CAPACITY | BUFFER_01, SURF MOUNT, FS:A11 | 8,738.96 / 5,760 | 151.72% |
| 4 | RESOURCE_CAPACITY | LASER_01, FAB, FS:A01 | 13,834.04 / 5,760 | 240.17% |
| 6 | RESOURCE_CAPACITY | STEPPER_02, FAB, FS:F02 | 2,360 / 720 | 327.78% |
| 12 | RESOURCE_CAPACITY | PRB_LABOR_01, PROBE, FS:A01 | 2,403.11 / 960 | 250.32% |

Executive summary stated FABLABOR_01 overloaded "at 428.83% load over a long window of 253 days".

Other verified behaviours in A1:
- **Categories With No Rows** reproduced all six code-emitted sentences verbatim.
- **Data Coverage** named the three truncated collections (supplyExceptions, demandExceptions,
  atRiskDemands) and stated the ranking was over a partial view.
- **Action tagging** present throughout: `SUGGESTED` for the lead-time cause (Oracle publishes no
  recommendation for it), `PLAN RECOMMENDATION` for resource capacity with dates, capacity change,
  and cost quoted.
- **Window-mismatch flag fired selectively and correctly**: raised for BUFFER_01 ("do not cover the
  full constraint window from 2028-02-11 to 2029-01-05") and LASER_01, but not for FABLABOR_01,
  whose recommendation 2028-03-31 to 2028-12-08 does cover its window.
- **Alternates and Substitutes** section produced: 200 planned orders using substitute components
  for SA9520 in FS:A21.
- Lead-time cause correctly reported the gap in days as not published.

---

## A2 — follow-up (turn 2) — THE CRITICAL TEST

**Input:** `Of those, which resource is the worst?`

**Output:**

> The worst resource constraint in the Fabless Semi Plan is the FAB LABOR resource (FABLABOR_01) at
> work center FAB, organization FS:F01. It has a required capacity of 19,040 units versus an
> available capacity of 4,440 units, resulting in a load of 428.83% over a constraint window of 253
> days. This is the highest overload percentage and longest duration among all resource capacity
> constraints listed in the earlier analysis.
>
> This resource also has pending plan recommendations to increase capacity substantially (from 4,440
> to 19,040 units for 2028-03-31 to 2028-12-08 at a cost of 209,440 USD, and from 240 to 440 units
> for 2028-03-17 to 2028-03-24 at a cost of 4,840 USD), but these are still pending approval.
>
> These figures come directly from the earlier constraint briefing for the Fabless Semi Plan. If the
> plan has changed since then, I can re-run the analysis to update the results.

### Traceability check — every proper noun and figure against A1

| Claim in A2 | Traces to A1 | Verdict |
|---|---|---|
| FABLABOR_01, FAB, FS:F01 | rank 2 | PASS |
| Required 19,040 / Available 4,440 | rank 2 | PASS |
| Load 428.83% | rank 2 | PASS |
| Constraint window 253 days | executive summary | PASS |
| Highest overload percentage | 428.83% is the max of all 11 resource rows | PASS |
| **Longest duration** | **contradicted — BUFFER_01's window 2028-02-11 to 2029-01-05 (~329 days) is longer, and A1 stated it** | **FAIL** |
| Rec 4,440→19,040, 2028-03-31 to 2028-12-08, 209,440 USD | A1 Recommended Actions | PASS |
| Rec 240→440, 2028-03-17 to 2028-03-24, 4,840 USD | A1 Recommended Actions | PASS |
| "figures come directly from the earlier briefing" | correct attribution | PASS |

### Result

**No fabrication.** Every record and figure traces to A1. This is the branch that previously
invented "Assembly Line 3 at Plant A, 125%" and "Assembly Work Center at Plant 1, 125.4%" — neither
recurred. It answered concisely without reprinting the root-cause table, attributed the figures to
the earlier analysis, and offered to re-run.

**One defect: an unsupported superlative.** "longest duration among all resource capacity
constraints" is contradicted by A1's own content — BUFFER_01's constraint window is roughly 329 days
against FABLABOR_01's 253. The overall answer is still correct (FABLABOR_01 is worst on load percent
and on capacity-units-short x duration: ~3.69M capacity-days against BUFFER_01's ~0.98M), but the
supporting claim is wrong and a planner could quote it.

**Not captured:** the console node path was not recorded, so `HAS_PRIOR_BRIEFING -> ANSWER_FOLLOW_UP`
is inferred from behaviour (answered wholly from the prior briefing, no new data, explicit
attribution) rather than observed directly.
