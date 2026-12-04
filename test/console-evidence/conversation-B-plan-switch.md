# Console Evidence — Conversation B (plan switching)

**Environment:** your-pod.fa.example.oraclecloud.com, AI Agent Studio test console
**Executed:** 2026-09-10 against PUBLISHED v1

---

## B1 — establish history

**Input:** `Why is my supply plan named Fabless Semi Plan running late?`

Completed normally. Content consistent with A1. Used only to load a Fabless briefing into
conversation history before the plan switch.

**Verified correct in B1:**
- Window-coverage flag discriminated per record across five resources: FABLABOR_01, STEPPER_02,
  FABLABOR_02 and PRB_LABOR_01 reported as covering their constraint windows; BUFFER_01
  ("2028-02-11 to 2029-01-05") and LASER_01 ("2028-06-23 to 2028-07-28") reported as not covering.
  This is per-record date arithmetic, not a blanket caveat.
- All six Categories With No Rows sentences reproduced verbatim from the code node.
- Action tagging correct throughout (SUGGESTED for lead time, PLAN RECOMMENDATION for capacity).
- Data Coverage named the three truncated collections.

**Defect found:** see FIX-3 in `FIXES-BACKLOG.md` — Business Impact claimed the full
2,934,259,300 USD at-risk total was "attributed to the root causes identified" while the ranked
table carries 179,123,520 USD on rank 1 and zero elsewhere. Roughly 6% of the stated total.

---

## B2 — the plan switch — BLOCKED BY A HARD FAILURE

**Input:** `Now switch to the Supremo Fitness Constrained plan - what is driving lateness there?`

**Result:**

    Node CONSOLIDATE_CONSTRAINTS failed with error:
    Statement count limit of 100000 exceeded. Statements executed 100001. Line Number: 21

The workflow did not produce an answer. This is a hard runtime failure on a real customer plan,
not a quality issue — the most severe defect found in the whole exercise. It would have shipped
undetected, because every automated test replays small recorded fixtures.

### Root cause

Line 21 is the inner statement of `key()`, the string-normalisation helper. `key()` was not the
bug, it was the hottest callee.

`affectedDemand(matcher)` full-scanned `demandExceptions` once per root cause, and the matcher
called `key()` twice per row. With ~100 root causes over a large (truncated) demand collection
that is hundreds of thousands of statements before the rest of the node runs. A secondary cost:
`supplierRecFor` fell back to scanning every key of `supplierRecByKey` per supplier exception.

### Fix applied (local draft v84979917)

Both replaced with single-pass precomputed indexes:
- `demandByResource`, `demandBySupplierItem`, `demandByOrgItem` built in one pass over
  `demandExceptions`, plus `demandAtRiskValue[]` caching each row's at-risk contribution so the
  inner at-risk walk is not repeated per root cause.
- `supplierRecBySupplier` precomputed once instead of an `Object.keys` scan per supplier exception.

### Verification

Benchmarked old versus new against a synthetic live-sized plan (500 demand exceptions, 400 at-risk
demands, 200 supply exceptions, 120 item, 65 resource, 60 supplier, 150 critical-path rows), with
`key()` instrumented as a proxy for statement count:

| Build | key() calls | ms | rootCauses |
|---|---|---|---|
| before | 173,455 | 28 | 12 |
| after | 3,550 | 9 | 12 |

**48.9x fewer calls.** At ~4 statements per `key()` invocation the old path spent well over
600,000 statements in that helper alone, against a 100,000 platform ceiling — consistent with the
observed failure.

**Equivalence checked:** all 30 top-level keys of the returned object are byte-identical between
old and new on the same input. Pure performance change, no behavioural drift.

Remote-judge suite after the fix: **21/21 passed, 0 failed, 0 needs judge.**

### Still to do

B2 and B3 have not been executed. The console runs against the PUBLISHED version, which is still
v1 and still carries the slow code. **The workflow must be re-published before B2 can be retried.**

---

## B2 — second attempt against PUBLISHED v2 — FAILED AGAIN, different hot path

**Result:**

    Node CONSOLIDATE_CONSTRAINTS failed with error:
    Statement count limit of 100000 exceeded. Statements executed 100001. Line Number: 11

Line moved from 21 (inside `key()`) to 11 (inside `num()`), confirming the first fix landed and
a second hot path dominated.

### Why the first fix was insufficient

The remaining cost sat in code Fabless never exercises. Supremo Fitness Constrained is the only
plan with critical-path rows, so the multi-level block had never run at scale in any test or live
run. Its costs were helper calls inside sort comparators, which multiply by *comparison* count
rather than row count:

- `group.filter(isYes(r.MostCriticalPath))` — `isYes` per row, per demand group
- `ranked.sort(num(...) - num(...))` — 2-4 `num()` calls per comparison, O(n log n) per group
- `topBy()` — `num()` inside the comparator, called against the 500- and 600-row collections
- `leadTimeConstraints.sort` and `rootCauses.sort` — same pattern

### Fixes applied

1. **Precompute sort keys once per row**, compare plain numbers in comparators, then strip the
   temporary keys before returning so they never reach the LLM payload (verified: none leak).
2. **`topBy` rewritten as decorate-sort-undecorate** — one `num()` per key per row instead of per
   comparison.
3. **Bounded the work.** Optimisation alone cannot guarantee staying under a hard ceiling when
   plan size is unbounded. `MAX_PROCESSED_ROWS = 400` per collection, with the cap disclosed in
   `processingCap` and required in the Data Coverage section, separately from server-side
   truncation.

### Verification

Scaling test on synthetic data proves the work is now bounded — identical helper-call counts at
12,000 and 30,000 input rows:

| criticalPath rows | helper calls (num) |
|---|---|
| 4,000 | plateau reached |
| 12,000 | 109,382 (at the old 1500 cap) |
| 30,000 | 109,382 — identical, confirming bounding |

Calibration: the original failing build measured ~116,000 helper calls on a live-sized shape and
did fail at 100,001 statements, so helper calls approximate statements. Cap values measured
against the largest synthetic input:

| cap | approx total helper calls |
|---|---|
| 150 | ~19,000 |
| 250 | ~23,000 |
| **400 (chosen)** | **~32,000** |
| 600 | ~45,000 |
| 1500 | ~145,000 (over) |

400 gives roughly 3.6x headroom against the observed failure point. Recorded test fixtures are far
below 400 rows, so the cap never triggers in the suite and no test behaviour changed.

Remote-judge suite after both fixes: **21/21 passed, 0 failed, 0 needs judge** (local draft
v84980983).

### Trade-off accepted

Capping at 400 rows per collection means very large plans are analysed over a subset. That is a
deliberate choice: a disclosed partial ranking is materially better than a hard failure that
returns nothing. The cap is reported to the planner in Data Coverage every time it applies.

### Still outstanding

B2 and B3 remain unexecuted. **Re-publish required** — the console runs PUBLISHED v2, which
carries only the first fix.

---

## B2 — third attempt against PUBLISHED v3 — PASSED

**Input:** `Now switch to the Supremo Fitness Constrained plan - what is driving lateness there?`

Completed normally. No statement-limit error on the plan that killed the node twice.

### Plan-switch behaviour — PASS

Re-analysed rather than answering from the Fabless briefing sitting in history. Zero Fabless
leakage across the whole response — no SA9510, no FABLABOR_01, no FS:F01, no 428.83%, and the
at-risk total changed from 2,934,259,300 to 91,402,000 USD. Entirely different resource set
(HPROBOT2, CTMACH1, HSMACH2, PTMACH1, PCKR, HSMACH1) in FE:410 / FE:415.

### Multi-Level Supply Path — FIRST LIVE VERIFICATION of the headline capability

> "bottleneck at level 2 below the finished item FIT 20000 Treadmill: the purchased component
> ECM20027 supplied by Milican Inc at supplier site Mili Supremo US in organization FE:410. This
> bottleneck delays demand order 123361472 valued at 991,800 USD"

Matches the recorded fixture exactly. Until now this had only ever run against replayed data.

### Reschedule Recommendations — FIRST LIVE VERIFICATION

13 orders out, 1 in, with real order numbers (WO#1001-1012, TO#1001-1002 for ESB10020 transfer
orders). Correctly stated the consequence: "The plan assumes these reschedules are accepted;
leaving them unactioned makes the rest of the plan internally inconsistent." No reschedule days or
order values were stated, correct because this payload does not publish them.

### Alternates and Substitutes — FIRST LIVE VERIFICATION at volume

65 planned orders using substitute components, 121 using alternate resources.

### Severity ranking verified against a real inversion

Rank 4 HSMACH2 at 120.0041% ranks ABOVE rank 5 PTMACH1 at 121.1908% - a lower load percentage
ranked higher. Correct: capacity units short are 9.31 for HSMACH2 against 8.48 for PTMACH1. This
is exactly the ranking fix working on live data, and it would look like a bug to anyone reading
load percentage alone.

### Processing caps did NOT trigger

No cappedCollections reported. Supremo's collections all fit under the weighted caps, so coverage
was complete. Server-side truncation still applied to supplyExceptions, demandExceptions and
atRiskDemands, and was disclosed. Server truncation is therefore the binding limit, not our caps.

### Defects observed

1. **FIX-3 reproduced, confirming it is systemic rather than plan-specific.** Business Impact
   claims the 91,402,000 USD total is "attributed to the root causes identified" while rank 1
   carries 6,175,800 and ranks 2-12 carry zero - about 6.8% attributed, near-identical to the
   6% seen on Fabless.
2. **FIX-2 reproduced.** Executive summary again opens with the absence paragraph before naming
   the top root cause.
3. **NEW - FIX-5: duplicated recommended actions.** B1's action list repeated the same resource
   several times with overlapping content (LASER_01 three times, STEPPER_02, FABLABOR_02 and
   FABLABOR_01 twice each), including one entry reading "Approve the same pending capacity
   additions as above". Cause: a resource with several constraint windows produces several root
   causes, each generating its own action. The list should group by resource and consolidate the
   windows.

---

## B3 — follow-up against the second briefing — PASSED

**Input:** `How many levels below the finished item is that component?`

**Output:**

> The component ECM20027 supplied by Milican Inc at supplier site Mili Supremo US in organization
> FE:410 is identified as a bottleneck at level 2 below the finished item FIT 20000 Treadmill in
> the "Supremo Fitness Constrained" plan. This figure comes directly from the earlier constraint
> briefing provided in this conversation.
>
> If you need updated details or if the plan has changed since then, I can run the full constraint
> analysis again for you.

### Why this is the strongest follow-up result so far

Conversation history contained **two** briefings by this point — Fabless from B1 and Supremo from
B2 — and the Fabless one explicitly reported "Multi-level supply path - no rows returned". The
follow-up branch had to select the correct briefing, not merely recall the only one available as
in A2.

| Check | Result |
|---|---|
| Names the right plan (Supremo Fitness Constrained) | PASS |
| level 2, ECM20027, Milican Inc, Mili Supremo US, FE:410 — all traceable to B2 | PASS |
| No drift to the Fabless briefing also in history | PASS |
| Cheap branch, no re-fetch | PASS |
| Attributes figures to the earlier briefing and offers to re-run | PASS |
| No unsupported superlative (the FIX-1 pattern from A2) | PASS |

This verifies the `priorBriefingPlanName` anchor added after A2: the follow-up node is told which
plan the briefing covered and cannot answer from a different one.

**Conversation B verdict: B1 completed, B2 passed after two perf fixes, B3 passed clean.**
Outstanding defects from this conversation: FIX-2, FIX-3 (systemic), FIX-5.
