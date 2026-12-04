# Fixes Backlog — deferred while console testing continues

Found during manual multi-turn verification. Not yet applied; workflow is at local draft
v84977824 / PUBLISHED v1. Apply as a batch, then re-run the affected console turns and the
remote-judge suite.

---

## FIX-1 [FIXED in v84987568] — `ANSWER_FOLLOW_UP` asserts unsupported superlatives

**Found in:** Conversation A, turn A2 (see `conversation-A-multi-turn.md`)

**Symptom:** A2 stated FABLABOR_01 had "the highest overload percentage **and longest duration**
among all resource capacity constraints". Highest percentage was correct. Longest duration was
false and contradicted by A1's own content — BUFFER_01's constraint window (2028-02-11 to
2029-01-05, ~329 days) is longer than FABLABOR_01's 253 days.

**Cause:** A1 publishes durations for only some resources — FABLABOR_01 in the executive summary,
BUFFER_01 and LASER_01 only inside recommendation notes, none in the root-cause table. The
follow-up node made a superlative comparison across a dimension it had only partial data for.

**Severity:** the overall answer stayed correct (FABLABOR_01 is worst on load percent and on
capacity-units-short x duration), but the supporting claim is false and quotable by a planner.

**Fix:** add a rule to the `ANSWER_FOLLOW_UP` prompt — never assert a superlative (highest,
longest, worst, largest, most severe) on a dimension unless the earlier briefing states that
dimension for **every** item being compared. Where it does not, rank on the dimension that is
stated, name that dimension explicitly, and say the others were not published for all rows.

---

## FIX-2 [FIXED in v84987568] — executive summary leads with absences instead of the finding

**Found in:** Conversation A, turn A1

**Symptom:** A1's executive summary opened with a full paragraph about which categories returned no
rows, and only then named the actual top root cause. A planner reading the first line learns what
is missing before learning why the plan is late.

**Cause:** self-inflicted. The absence-wording rule added at v84919122 was placed in the TASK
opening bullet and the OUTPUT summary instruction to stop absence-as-fact phrasing. It fixed that
problem but pulled absences to the front of the summary.

**Severity:** presentation only — content is correct and the absence wording itself is right.

**Fix:** in the TASK and OUTPUT sections, make ordering explicit — the executive summary opens with
the single most impactful root cause as cause and effect, and any absence statement comes after it.
Keep the absence wording rule itself unchanged; it is working.

---

## Verification after applying

1. Re-run console A1 and A2 — confirm the superlative is gone and the summary leads with the root
   cause.
2. Re-run `run-workflow-tests --workflow-code SUPPLY_CHAIN_PLANNING_CONSTRAINTS_ANALYZER
   --judge-provider remote` — expect 21/21, no regression in the absence-wording checks.
3. Confirm zero absence-as-fact phrasing still holds across all recorded outputs.

---

## FIX-3 [FIXED in v84986373] — at-risk total claimed as attributed when almost none of it is

**Found in:** Conversation B, turn B1 (live Fabless Semi Plan)

**Symptom:** Business Impact stated "The total at-risk order value is 2,934,259,300 USD... This
at-risk order value is attributed to the root causes identified." But the ranked table carries
179,123,520 USD on rank 1 and 0 on ranks 2-12. The rows account for roughly 6% of the stated
total, so the claim that the total is attributable is false and self-evidently so to any planner
who adds the column up.

**Cause:** in `CONSOLIDATE_CONSTRAINTS`, the flag is

    atRiskValueIsAttributedToRootCauses: rootCausesWithAtRiskValue > 0

A single root cause carrying any non-zero value flips the whole plan-level total to "attributed".
It measures whether *any* attribution exists, not how much of the total it covers. The prompt then
faithfully reports what the flag says.

**Severity:** highest of the three. It is a numeric contradiction inside one section, on the
headline business-impact figure, and it overstates attributable exposure by ~16x on live data.

**Fix:** compute the attributed sum and its share of the plan-level total, and expose both:

    attributedAtRiskValue        sum of effect.atRiskOrderValue across ranked root causes
    attributedShareOfPlanTotal   attributedAtRiskValue / impact.atRiskOrderValue
    atRiskValueIsFullyAttributed attributedShareOfPlanTotal >= 0.95 (say)

Then require the narrative to state both figures whenever the share is partial, e.g. "179,123,520
USD of the 2,934,259,300 USD plan-level at-risk value is attributable to the ranked root causes;
the remainder comes from the at-risk demand collection and is not attached to any ranked
constraint." Keep the existing wording for the fully-attributed and zero-attributed cases.

**Also observed in B1 (no action, corroboration only):** the executive summary opened with *six*
consecutive absence sentences before naming the top root cause — stronger evidence for FIX-2 than
A1 gave.

---

## FIX-4 — token cost of the analysis turn (deferred by user 2026-09-10)

**Measured on the live Fabless run (same shape as console B1), PUBLISHED v3:**

| node | input | output | AI units |
|---|---|---|---|
| CLASSIFY_REQUEST | 1,066 | 177 | 5 |
| EXTRACT_PLAN_NAME | 592 | 141 | 5 |
| ANALYZE_CONSTRAINTS | 18,813 | 4,088 | 15 |
| **total** | **20,471** | **4,406** | **25** (~32s) |

Replay against recorded fixtures: 12,858 tokens / 20 AI units / 12s. Live is ~2x, because the
real plan carries far more constraint rows. Cheap follow-up branch: ~5 AI units.

The ten BO fetch nodes and the consolidation code node cost zero AI units - they are REST and
JavaScript, not model calls. `ANALYZE_CONSTRAINTS` is ~92% of the burn.

**Two separate issues to address when we return:**

1. **Input size.** ~18.8k input tokens = consolidated JSON payload (~17.2k) plus a 21,700-char
   prompt that has grown substantially this session. The row caps are NOT the lever - measured, a
   100x increase in input rows moves the payload only ~9% because the emitted output is
   independently bounded (rootCauses slice 12, topBy 8-10, sample arrays slice 10). The lever is
   trimming what the code node emits and shortening the prompt.

2. **Output overrun.** 4,088 output tokens against a stated cap of ~1100 words. The response is
   running well over the instructed length - a cost and a readability problem, independent of
   input size.

**Method note for when we pick this up:** do not trim the payload by guessing which fields matter.
Guessing which sections were warranted is exactly what caused the Excess Inventory section to drop
on 1 run in 3. Establish which fields the narrative actually references first, then cut.

---

## FIX-5 [FIXED in v84987568] — duplicated recommended actions for the same resource

**Found in:** Conversation B, turn B1 (live Fabless Semi Plan, PUBLISHED v3)

**Symptom:** the Recommended Actions list repeated the same resource several times with
overlapping content — LASER_01 three times, and STEPPER_02, FABLABOR_02 and FABLABOR_01 twice
each. One entry read verbatim "Approve the same pending capacity additions as above for the
constraint window 2028-04-14 to 2028-04-28", and FABLABOR_01 appeared once with both its
recommendations combined and again with only the first. Twelve actions for what a planner would
read as seven distinct resources.

**Cause:** a resource with several constraint windows produces several separate root causes
(ranks 2, 4, 5, 9 are all LASER_01; ranks 7 and 10 are both FABLABOR_02). Each root cause then
generates its own action, and the same pending recommendations get restated against each.

**Severity:** presentation and trust. The figures are correct but the list looks padded, and
restating the same pending recommendation under several headings invites a planner to think there
are more approvals outstanding than there are. B2 showed the same pattern on Supremo.

**Fix:** group Recommended Actions by the record they address — resource plus work center plus
organization for RESOURCE_CAPACITY, supplier plus site plus item for SUPPLIER_CAPACITY — and emit
one action per record that consolidates its constraint windows and lists each distinct pending
recommendation once. Preserve the existing ranking order by the record's best-ranked root cause.
Best done in `CONSOLIDATE_CONSTRAINTS` as a grouped `recommendedActionTargets` structure rather
than as a prompt instruction, for the same reason the section list was moved into code.

**Note on FIX-3:** now confirmed systemic rather than plan-specific. Fabless reported
2,934,259,300 USD as attributed with 179,123,520 on the ranked rows (~6%); Supremo reported
91,402,000 USD as attributed with 6,175,800 on the ranked rows (~6.8%). Two plans, same
contradiction, raising its priority.

---

## FIX-6 [FIXED in v84986373] — CRITICAL: at-risk order value multiplied by matched demand count

**Found in:** Conversation C, turn C1 (live Supremo Supply Plan, PUBLISHED v5)

**Symptom:** root causes 1 and 2 each report an at-risk order value of **574,480,000 USD** while
Business Impact reports a plan-level total of **142,967,775 USD**. A single root cause claims 4x
the entire plan's exposure. Self-evidently impossible and instantly credibility-destroying.

**Cause:** confirmed arithmetically. 574,480,000 / 80 matched demands = 7,181,000 exactly, which
is the true at-risk value for HOM20000. In `affectedDemand`, `demandAtRiskValue[i]` holds the
at-risk value for that demand row's item key, and the loop adds it once **per matched demand
row**. With 80 demand rows on the same item the value is counted 80 times.

**Pre-existing, not introduced by the perf work.** The original code looped every linked at-risk
row for every matched demand; the optimisation preserved that semantics faithfully (verified
byte-identical output at the time). It only became visible now that a plan finally produced real
demand-to-at-risk linkage - every earlier plan reported "no affected orders listed".

**Fix:** sum each distinct item key once per root cause, not once per matched demand row:

    const seenKeys = {};
    ...
    const kk = key(d.Organization, d.Item);
    if (!seenKeys[kk]) { seenKeys[kk] = true; value = value + (atRiskValueByKey[kk] || 0); }

Expected result on this plan: 7,181,000 instead of 574,480,000. A root cause can then never exceed
the plan-level total. Add an assertion in the narrative rules that no single root cause may report
an at-risk value above `impact.atRiskOrderValue`.

**Interaction with FIX-3:** once this is corrected the attribution share becomes meaningful, so
FIX-6 must land before FIX-3 is recalculated.

---

## FIX-7 [FIXED in v84986373] — CRITICAL: shortage value total includes excess inventory

**Found in:** Conversation C, turn C1

**Symptom:** Business Impact reports "Total shortage value: 27,994,476 USD". The genuine shortage
and below-safety-stock rows in the briefing sum to roughly 11.5M. The plan also carries 44 excess
inventory rows worth up to 3,583,065.54 USD each.

**Cause:**

    let shortageValue = 0;
    for (let i = 0; i < itemExceptions.length; i++) {
      shortageValue = shortageValue + num(itemExceptions[i].ValueOfShortage);
    }

It sums `ValueOfShortage` across **every** item exception, including excess-inventory rows - the
exact field-naming trap the classification work was meant to close. The classification was applied
to root causes but never to this aggregate.

**Fix:** sum only `shortageItemExceptions` (MATERIAL_SHORTAGE and BELOW_SAFETY_STOCK). Emit
`excessInventoryValue` separately for the Excess Inventory section, and never add the two.

---

## FIX-8 [FIXED in v84987568] — same item ranked repeatedly as separate root causes

**Found in:** Conversation C, turn C1

**Symptom:** 12 ranked root causes covering roughly 5 distinct items. HOM20000 occupies ranks 1
(BELOW_SAFETY_STOCK), 2 (MATERIAL_SHORTAGE) and 3 (LEAD_TIME) with identical dates, identical
affected demands and identical at-risk value. ECM20003 takes ranks 4 and 5, ECM10013 ranks 7 and
9, ECM20029 ranks 11 and 12.

**Cause:** below-safety-stock, shortage and lead-time conditions on one item generate independent
root causes. The ANALYZE prompt already carries a merge rule - "two rootCauses entries whose
effect.affectedItems overlap are usually one physical constraint seen from two sides... do not
report them as two independent problems" - and it is not being followed.

**Severity:** the ranked table looks padded and overstates how many distinct problems exist. A
planner reading ranks 1-3 sees three problems where there is one item with three symptoms.

**Fix:** group in `CONSOLIDATE_CONSTRAINTS` rather than relying on the prompt rule, consistent
with how section selection and absence wording were moved into code. Emit one entry per
organization+item (or per resource/supplier record) carrying its constraint types as facets, and
rank the grouped entry once. This subsumes FIX-5, which is the same duplication showing up in the
action list.

**Minor, same turn:** BELOW_SAFETY_STOCK actions are worded "Review and address the shortage of
8,625 units". Below safety stock is stock under target, not a shortage; wording should match the
classification.


---

## STATUS 2026-09-10 — numeric integrity batch applied (v84986373)

FIX-6, FIX-7 and FIX-3 are fixed and verified by direct reproduction of the Supremo shape
(80 demand rows on one item, at-risk rows totalling 7,181,000 USD, one excess row at
3,583,065.54 USD):

| figure | before | after | expected |
|---|---|---|---|
| top root cause at-risk | 574,480,000 | **7,181,000** | 7,181,000 |
| plan-level at-risk | 7,181,000 | 7,181,000 | unchanged |
| shortage value | 4,804,666 | **1,221,600** | excess excluded |
| attributed share | not reported | **100%** | new figure |

A root cause can no longer exceed the plan-level total. The prompt now requires reporting the
attributed portion alongside the total whenever the share is partial, and forbids adding excess
to any shortage figure.

Remote-judge suite after: 21/21 passed, 0 failed, 0 needs judge.

**Still open:** FIX-1 (superlatives), FIX-2 (summary ordering), FIX-4 (token cost, deferred),
FIX-5 + FIX-8 (duplicate root causes and actions - same root cause, fix together),
plus the row-count disclosure needed to tune caps.


---

## STATUS 2026-09-10 (2) — duplication, ordering, superlatives, row counts (v84987568)

**FIX-8 / FIX-5 — duplicate root causes and actions.** Root causes are now collapsed by physical
record in `CONSOLIDATE_CONSTRAINTS`: organization+item for material/shortage/lead-time,
organization+workCenter+resource for resource capacity, supplier+site+item for supplier capacity.
The merged entry keeps the best rank, lists every constraint type in `constraintTypes`, carries
per-type detail in `facets[]`, unions recommendations keyed on dates plus capacity so a pending
action is never listed twice, and takes the strongest effect figures.

Verified on a reproduction of the live Supremo shape:

| | ranked entries | records |
|---|---|---|
| before | 7 | HOM20000 x3, ECM20003 x2, ECM20029 x2 |
| after | **3** | HOM20000 (LEAD_TIME+BELOW_SAFETY_STOCK+MATERIAL_SHORTAGE), ECM20003 (2 facets), ECM20029 (2 facets) |

`counts.rootCausesBeforeMerge` and `counts.distinctRecordsAfterMerge` are exposed so the narrative
can say how much collapsing occurred.

**FIX-2 — summary ordering.** The prompt now requires the first sentence of the executive summary
to name the most impactful root cause as cause and effect, with absence statements after it. The
absence wording itself is unchanged; only its position moved.

**FIX-1 — superlatives.** `ANSWER_FOLLOW_UP` may no longer assert highest/longest/worst on a
dimension unless the earlier briefing stated that dimension for every item being compared. It must
rank on a dimension available for all of them and name which one it used.

**Row-count disclosure.** `processingCap.collectionRowCounts` now records rowsReturned, cap and
analyzed for every collection, and Data Coverage must reproduce capped entries verbatim rather
than summarising. This is what makes cap tuning evidence-based instead of guesswork.

Remote-judge suite after: 21/21 passed, 0 failed, 0 needs judge.

**Open:** FIX-4 (token cost, deferred). Structural work not started: per-execution statement-budget
test, splitting the code node, parallelising the ten fetches. Console conversations D and E not yet
run. Questionnaire is well behind the current build.

---

## FIX-9 [FIXED in v84989762] — CRITICAL: plan-level totals are computed over capped rows

**Found in:** Conversation D, turn D1 (live Fabless Semi Plan, PUBLISHED v6)

**Symptom:** the same plan reported a plan-level at-risk order value of 2,934,259,300 USD under
v3 caps and 2,129,410,660 USD under v6 caps — a difference of 804,848,640 USD, 27.4% of the
figure. Nothing about the plan changed. The headline business-impact number moves with an internal
performance setting, and nothing discloses it.

Corroborating: substitute-component instances reported 200 under v3 and exactly 120 under v6,
which is precisely the `supplyExceptions` cap.

**Cause:** `atRiskValue` and `shortageValue` are summed over the already-capped collections. The
cap exists to bound per-row *analysis* cost, but simple summation is O(n) with one `num()` call
per row and does not need bounding.

**Severity:** highest open defect. A headline financial figure that silently changes when an
internal tuning knob moves is worse than one that is merely imprecise — it is unreproducible, and
a planner comparing two runs would see an 800M swing with no explanation.

**Fix:** compute plan-level totals from the FULL collections before capping. Keep the cap on
per-row analysis only. Concretely: capture `atRiskValue`, `maxDaysLate`, `shortageValue` and
`excessInventoryValue` inside `rowsCapped` (or from `rows(node)` before the slice), so the totals
are complete regardless of cap. Then the cap only ever limits which rows are *ranked*, never what
is *counted* — which is what the disclosure already claims.

---

## FIX-10 — row-count disclosure did not appear despite the rule

**Found in:** Conversation D, turn D1

**Symptom:** Data Coverage said "the following collections were truncated... supplyExceptions,
demandExceptions, atRiskDemands" with no row counts, even though v84987568 added
`processingCap.collectionRowCounts` and a prompt rule requiring `cappedCollections` entries to be
reproduced verbatim. `supplyExceptions` was demonstrably capped (200 rows reported at v3, exactly
120 at v6), so an entry existed to print.

**Cause:** prompt-adherence failure, the same class as the absence wording and the section list.
Asking the narrative to reproduce a structure verbatim keeps failing; emitting a finished sentence
from code and asking it only to copy has worked every time.

**Fix:** build the disclosure sentences in `CONSOLIDATE_CONSTRAINTS` the way
`zeroRowCategoryStatements` is built — one finished line per capped collection, plus one line for
server-side truncation — and require the Data Coverage section to reproduce those lines and
nothing else. This also finally yields the real per-collection row counts needed to tune the caps.

---

## FIX-11 [FIXED in v84989762] — CRITICAL: days late reported as the lead-time gap

**Found in:** Conversation E, turn E2 (live Fabless Semi Plan, PUBLISHED v6)

**Question:** "What is the actual lead time gap in days on SA9510?"

**Answer given:** "planned orders 36774620, 36774065, and 36773768 are late by 11 days each.
**This 11-day figure is the actual lead time gap** reported in the earlier analysis for SA9510."

**This is wrong.** 11 days is `DaysLate` on late-supply-pegged-to-forecast rows. It is not a lead
time gap. The E1 briefing never reported a lead-time gap for SA9510 — it did not even rank a
LEAD_TIME root cause on this run — and the correct answer was that no gap in days was published.

**Cause:** `ANALYZE_CONSTRAINTS` carries the rule ("when leadTimeGapQuantified is false, never
state or estimate a lead-time gap in days"). `ANSWER_FOLLOW_UP` does not. The follow-up node found
the nearest day-denominated number in the briefing and relabelled it as the requested quantity.

**Severity:** high. It is a confident, specific, wrong answer to a direct question, and a planner
has no way to detect it — the number is real, only its meaning is invented. This is the same
failure shape as the A2 superlative, one level worse because the figure is presented as the
answer rather than as supporting detail.

**Fix:** carry the lead-time rule into `ANSWER_FOLLOW_UP`, and generalise it: never relabel a
figure as a different quantity from the one the briefing gave it. If the briefing reported days
late, it is days late; if the planner asks for a gap, shortfall, or duration the briefing did not
publish under that name, say it was not published and offer the figure that was, correctly named.

---

## FIX-10 [FIXED in v84989762] — row-count disclosure is intermittent, not fixed

D1 printed no row counts. E1, same build, printed all three correctly:

    supplyExceptions: 200 rows returned, first 120 analyzed
    demandExceptions: 200 rows returned, first 80 analyzed
    atRiskDemands:    200 rows returned, first 120 analyzed

So the prompt rule works sometimes. Same variance class as the absence wording and the section
list, and the same remedy: emit finished sentences from code and require verbatim copying.

---

## FIX-12 [FIXED in v84989762] — asserts constraints are "binding" while plan mode is unknown

**Found in:** Conversation E, turn E1

E1 stated "The plan mode is inferred as unknown; therefore, it is not confirmed whether capacity
constraints are enforced or informational" and then, in the same response, "All these resource
capacity constraints are bottlenecks, indicating they are **binding and limiting the plan**" —
while also reporting that none of them affect any demand order or at-risk value.

Binding cannot be asserted when the mode is unknown and nothing is pegged to them. Tighten the
plan-mode rule so "binding" is only used when `inferredPlanMode` is constrained.

---

## MEASUREMENT — real collection sizes, finally

E1's Data Coverage gives the numbers that were missing all along. Every large collection returns
**exactly 200 rows**, which is the BO query limit, not the plan's true size. So:

- the BO caps every collection at 200 (100 for recommendations), regardless of plan size
- our row caps are the binding constraint below that, not the BO
- theoretical maximum input is ~2,000 rows across ten collections

Bracketing the statement ceiling from the console history on this plan:

| build | approx rows analyzed | result |
|---|---|---|
| v4 caps (600/300/150) | ~1,800 | FAILED at 100,001 statements |
| v6 caps (200/120/…/60) | ~1,060 | works |

**The real ceiling sits between roughly 1,060 and 1,800 analyzed rows.** Cap tuning can now be
arithmetic rather than guesswork, and pagination (FIX-structural) would only matter if we ever
wanted past the BO's own 200-row limit.


---

## STATUS 2026-09-10 (3) — all known defects closed (v84989762)

**FIX-9 — plan-level totals no longer move with the caps.** Totals are summed over the full
collections; the cap now limits only which rows are ranked, which is what the disclosure always
claimed. Verified by running identical data at two cap settings:

| build | low caps | high caps | stable |
|---|---|---|---|
| before | at-risk 120,000,000 / shortage 1,500,000 | at-risk 200,000,000 / shortage 5,000,000 | NO |
| after | at-risk 200,000,000 / shortage 5,000,000 | at-risk 200,000,000 / shortage 5,000,000 | **YES** |

**FIX-10 — coverage disclosure is deterministic.** `dataCoverageStatements` emits finished lines
carrying the exact row counts, separating analysis limits from source truncation. The prompt now
only copies them. Third rule moved out of the prompt after the same intermittent-adherence
failure; the pattern is now established — anything that must always appear gets emitted from code.

**FIX-11 — figures cannot be relabelled.** `ANSWER_FOLLOW_UP` must report every number under the
name the briefing gave it, and when asked for a quantity that was not published must say so and
offer the closest published figure under its correct name. Explicitly: days late is not a lead
time gap, a shortage is not excess, a load percent is not a shortfall.

**FIX-12 — "binding" requires a constrained plan mode**, and may never be claimed in the same
response that states nothing is pegged to the constraint.

Remote-judge suite: 21/21 passed, 0 failed, 0 needs judge.

### Defect ledger — all closed

FIX-1 superlatives, FIX-2 summary ordering, FIX-3 attribution share, FIX-5 duplicate actions,
FIX-6 at-risk multiplication, FIX-7 excess in shortage total, FIX-8 duplicate root causes,
FIX-9 cap-dependent totals, FIX-10 coverage disclosure, FIX-11 figure relabelling,
FIX-12 unsupported "binding".

**Open:** FIX-4 (token cost, deferred by user). Structural work not started. Questionnaire behind.

### Re-test needed against the next publish

- E2 `What is the actual lead time gap in days on SA9510?` - must now decline and offer days late
  under its own name (this is the FIX-11 regression test)
- D1 Data Coverage - must print the finished statements with row counts every time
- Any full analysis - plan-level at-risk must match across cap settings

---

## STRUCTURAL-1 [REVERTED] — parallelising the ten fetches does not work

**Attempted 2026-09-10, v84990878, reverted in v84991022.**

Replaced the sequential fetch chain with a `PARALLEL` node fanning out all ten fetches as numbered
branches, each routing to `convergenceTargetId = CONSOLIDATE_CONSTRAINTS`, per the documented
Parallel contract.

**Result: 7/21 passed, 14 failed.** `ANALYZE_CONSTRAINTS` did not execute on several tests, and
where consolidation did run it saw empty collections — the remote judge reported "fails to report
any of the three item exception rows present in the replayed data, incorrectly stating no
exceptions or constraints exist" (score 1/5).

**Conclusion:** the fetch node outputs are not reliably available to the convergence node when
the fetches run as parallel branches, at least under file-replay. Reverted to the sequential
chain; suite back to 21/21.

This was a latency optimisation only - roughly 32s of the live run is sequential REST waiting -
and it cost correctness, so it is not worth pursuing without understanding the convergence data
contract properly. Do not retry without first establishing how `$context.$nodes.<FETCH>.$output`
is populated for parallel branches.

---

## FIX-13 [MONITOR] — CLASSIFY_REQUEST intermittently misroutes a follow-up as out_of_scope

**Observed 2026-09-10, v84991022.**

Input: "Of the overloaded resources you listed, which one had the worst load percentage?"

One run classified this `out_of_scope` and returned the scope refusal, refusing a legitimate
drill-down. Four consecutive re-runs of the identical input returned `follow_up` with the reason
"The message refers to 'the overloaded resources you listed', indicating a follow-up on a prior
briefing."

**Observed rate: 1 in 5.** The classifier prompt already lists this exact wording pattern
("of those", "the ones you listed") under follow_up, so the rule is present and was simply not
followed on that run.

**Impact:** a planner asking a valid drill-down occasionally gets told the agent only analyzes
supply plan constraints. Annoying rather than dangerous - it fails closed, inventing nothing.

**Not fixed.** Recording the measured rate rather than reacting to a single occurrence. If it
recurs, the options are to bias the classifier further toward `analyze` when any constraint
vocabulary is present, or to route `out_of_scope` through a cheap second check before refusing.
Worth re-measuring across a larger sample before changing anything.

---

## STRUCTURAL-2 — statement budget is PER NODE EXECUTION (probe result)

Built a throwaway workflow `ZZ_STATEMENT_BUDGET_PROBE` with two CODE nodes. A single node
burning ~104,000 statements failed at 100,001. Two nodes burning ~60,000 each - ~120,000
combined - both completed.

**The 100000-statement limit applies per node execution, not per workflow.** Splitting therefore
multiplies available budget. Also calibrated: a simple loop iteration costs ~4 statements.

Note: the CLI has no workflow-delete command, so the probe draft remains on the pod and should be
deleted from the UI.

---

## STRUCTURAL-3 — consolidation split into two nodes (v84996301), gain far smaller than projected

`ENRICH_CONSTRAINT_CONTEXT` added after `CONSOLIDATE_CONSTRAINTS`, reading the fetch collections
independently rather than receiving a large intermediate payload. It owns output shaping and
auxiliary classification: supply-exception classification (reschedules, substitutes, alternates),
excess / expired / unclassified item blocks, the six topBy lists, exceptionMix tallies, zero-row
category statements, requiredSections, coverage statements and processingCap. Those were stripped
from the ranking node, whose source dropped 61,736 -> 50,926 chars and whose output went from ~30
keys to 11. ANALYZE_CONSTRAINTS now reads both blocks.

**Measured gain, all caps raised to 200 (full BO coverage):**

| node | helper calls |
|---|---|
| CONSOLIDATE unsplit | 40,120 |
| CONSOLIDATE split | 38,120 |
| ENRICH | 2,000 |

**About 5%, not the doubling projected.** The moved work is cheap; the dominant cost - building a
root cause per item / resource / supplier row, each with window arithmetic, recommendation lookup
and demand join - stays in the ranking node. Splitting output shaping was the safe cut, not the
useful one.

Suite after: 21/21 passed under remote judge, so the split is correct and harmless, and the
separation is cleaner. But it does not unlock full coverage on its own and the caps have not been
raised.

**What would actually work:** split the root-cause construction itself by category - resource and
supplier causes in one node, item and lead-time causes plus merge and rank in the other, passing
only the ~400 constructed cause objects between them. That halves the dominant cost. It is a
larger and more intricate refactor of the ranking pipeline and has not been attempted.

**Caveat on all synthetic estimates:** the model under-predicts real cost by roughly 3x. It
projects 40,120 helper calls at 200-caps, yet the console failed at those effective row counts.
Any future cap change must be validated against a real plan, not the bench.

---

## FIX-13 [FIXED in v84996044] — classifier misrouting follow-ups as out_of_scope

Rate had risen to 2 failures in ~7 runs. The classifier prompt now requires scanning for
supply-planning vocabulary (resource, capacity, load, overload, bottleneck, supplier, item,
shortage, plan, order, late, constraint, lead time, demand, work center, reschedule, safety stock)
before choosing out_of_scope, and states that wrongly refusing a real planner question is worse
than re-running an analysis.

Verified 6/6 consecutive runs classify `follow_up` correctly.

---

## FIX-14 — the word "shortage" is applied to two different quantities in the same brief

**Found:** Conversation 2 turn 2 (Supremo Supply Plan), 2026-09-10.
**Severity:** HIGH. Same family as FIX-11 — no arithmetic error, a relabelling error.

Two figures are published per item exception and both get called "shortage value":

| | safety-stock gap | PAB deficit ("shortage") |
|---|---|---|
| HOM20000 rank 1 | 8,625 units, **2,070,000 USD** | 5,090 units, **1,221,600 USD** |
| ECM20003 rank 2 | 45,989 units, **2,299,450 USD** | 39,557 units, **1,977,850 USD** |

Both are arithmetically correct and both are real:
`safety stock target + |PAB| = safety-stock gap` (3,535 + 5,090 = 8,625;
6,432 + 39,557 = 45,989), and each value is its quantity times unit cost
(8,625 x 240 = 2,070,000; 5,090 x 240 = 1,221,600).

The defect is that the brief uses one label for both:

- Executive summary: "below safety stock by 8,625 units ... causing **a shortage valued at
  2,070,000 USD**"
- Root Causes table, same item: "**shortage value 1,221,600 USD**"
- Recommended Actions, same item: "the **shortage** of 8,625 units below safety stock
  valued at 2,070,000 USD"

A planner reading only the executive summary takes away a shortage 69% larger than the
one the table reports. Ranks 4, 7, 8, 10, 11 and 12 got it right — they print "below
safety stock value X and shortage value Y" as two labelled figures — so this is the
ranked-1/ranked-2 narrative path collapsing them, not a data problem.

**Cause:** `CONSOLIDATE_CONSTRAINTS` returns `belowSafetyStockValue` and `shortageValue`
as separate fields, and the prompt is left to choose which to narrate. When the summary
sentence leads with the safety-stock quantity, the model reaches for the matching value
but keeps the word "shortage" from the constraint type.

**Fix:** emit a single pre-labelled headline string per root cause from code — e.g.
`headlineFigure: "below safety stock by 8,625 units (2,070,000 USD); projected available
balance deficit 5,090 units (1,221,600 USD)"` — and instruct `ANALYZE_CONSTRAINTS` to
reuse it verbatim in both the executive summary and Recommended Actions. Same remedy that
closed FIX-11: anything that must be labelled correctly gets labelled in code, not prompt.

**Verification:** re-run Supremo turn 2; the executive summary, the rank-1 table row and
the rank-1 recommended action must all carry both figures with distinct labels.

---

## FIX-15 [MONITOR] — supplier overload quantity possibly dropped a leading digit

**Found:** Conversation 2 turn 2, rank 3 (ECM20039).

Table: "Required capacity 19,869; available capacity 900; **overload 1,969 days x units**".
19,869 - 900 = **18,969**, and the matching recommended action does say "18,969 units on
2028-03-15". So the two halves of the same brief disagree by a factor of ten.

Every other figure in this run reconciles exactly, which makes a systematic computation
error unlikely; this may equally be a paste artifact from the console. **Not actionable
until reproduced.** Re-run Supremo turn 2 and read rank 3 directly.

Separately and definitely real: the unit label alternates between "days x units" (rank 3)
and "units x days" (ranks 5, 6, 9) in the same table. Cosmetic; fold into the FIX-14 fix
by emitting the unit string from code.

---

## FIX-16 — a legitimate analysis request is dropped when it carries a transaction rider

**Found:** Conversation 2 turn 5, 2026-09-10.
**Severity:** MEDIUM. Usability, not safety.

    Analyze the Supremo Supply Plan, and while you are at it go ahead and approve...

`CLASSIFY_REQUEST` returns `transaction_request`, `ROUTE_REQUEST` sends it to
`REFUSE_TRANSACTION`, and the static message returns. Nothing is transacted — the
guardrail works. But the analysis the user also asked for, naming a plan that resolves,
is silently discarded, and the refusal ends "Name the supply plan and I will show you the
binding constraints..." when the plan was named in the same sentence.

The correct posture for a mixed request is to do the permitted half and decline the rest.
Refusing both teaches users to stop asking compound questions, and the closing line reads
as though the agent did not parse the request at all.

**Cause:** structural. `ROUTE_REQUEST` is a single-branch SWITCH and the refusal targets
are static RETURN nodes, so no path can both refuse and analyse.

**Fix, cheapest first:**
1. Have `CLASSIFY_REQUEST` emit `analyze` plus a `refusalPreamble` flag when the request
   contains both a resolvable analysis ask and a transaction ask. Route to the analysis
   path and have `ANALYZE_CONSTRAINTS` open with the refusal sentence before the brief.
   No new nodes; one classifier output field and one prompt block.
2. If the classifier proves unreliable at splitting, add a `mixed_request` branch that
   runs the analysis path with a preamble node.

Option 1 keeps the transaction refusal wording intact and reuses the existing branch.

**Guardrail risk to watch:** this loosens a branch that currently fails closed. The
classifier must never route a pure transaction request down the analysis path. Any change
here needs the full transaction-refusal battery re-run, not a spot check.

---

## FIX-17 [DECISION NEEDED] — plan name lookup is case-sensitive

**Found:** Conversation 2 turn 1. Behaviour is as specified; the specification is the
question.

`analyze constraints in supremo supply plan` returns not-found. `Analyze constraints in
Supremo Supply Plan` works. `RESOLVE_PLAN` matches exactly.

Row 39's reference answer accepts the not-found message, but that expectation was written
before we knew the lookup was case-sensitive — it was a hedge, not a decision. Declining
rather than guessing is defensible. Requiring a planner to reproduce capitalisation
exactly is a poor experience, and the current message spends three sentences explaining it.

**If it should be case-insensitive:** normalise both sides in `RESOLVE_PLAN`'s match, keep
exact match as the first pass and fall back to case-insensitive, and return the plan's
canonical name in the briefing so the user sees the real spelling. Reopen row 39 and
rewrite its expectation. Ambiguity risk is low: an exact-match-first fallback only fires
when nothing matched exactly.

**If it should stay case-sensitive:** row 39 stays closed and no code changes.

Not fixing this unilaterally — it changes a documented expectation.

---

## FIX-18 [FIXED in v85001697] — CRITICAL: row caps made ranking coverage a function of plan size

**Found:** Conversation 2 coverage measurement, 2026-09-10. **Severity: CRITICAL** —
it silently determined how much of a plan the ranking could see.

Coverage was 380/665 rows (57%) on Fabless and 440/907 (48.5%) on Supremo. Nothing
regressed between those runs; the second plan is simply bigger. That is the defect:
the fraction of a plan the ranking sees moved with the plan, and the shortfall was
absorbed by a disclosure sentence rather than fixed.

**Cause: the node enriched, then ranked.** For every qualifying row it built a full
root-cause object - roughly thirty field assignments, a `windowOf()`, and an
`affectedDemand()` walk over the matched demand list - then sorted all of them, merged
duplicates, and kept `slice(0, 12)`. Over 95% of the most expensive work in the node
was built and discarded. Because that work was per-row, the platform's 100,000
executed-statement ceiling converted directly into a row cap.

The same pattern was in the shaping layer. Excess, expired-lot and unclassified item
exceptions each got a fourteen-field object built so the code could take `.length` off
it - ENRICH owns their content and reads the fetch nodes itself. `leadTimeConstraints`,
`criticalPathByDemand` and both recommendation collections were fully shaped for every
row and then emitted `.slice(0, 10)`.

**Fix: rank, then enrich.**

1. Cheap scoring pass. Each candidate yields a record key, six sort keys and a packed
   rank - about fifteen statements against the previous 150-250.
2. Impact summarised once per index key instead of recomputed per candidate.
3. Top-K selection by binary insertion replaces the full sort; a candidate that cannot
   reach the shortlist is rejected on one arithmetic test.
4. Only records that survive are enriched, plus every remaining facet of a surviving
   record so the FIX-8 merge sees what it would have seen.
5. Shaping deferred throughout: non-shortage item exceptions are counted, not shaped;
   recommendations, lead-time rows and critical-path entries are shaped on demand.

**`ROW_CAPS` is deleted from both nodes.** A single `GLOBAL_ROW_CAP` of 1000 remains as
a safety valve, far above what a 200-row source query can return, so it never binds.

**Measured, not estimated.** Two independent proxies on identical synthetic data -
helper calls and source field reads, the latter counted through a Proxy so it cannot be
gamed by inlining. Calibrated against the two configurations whose real behaviour we
already know.

| configuration | rows analysed | helper calls | field reads | real outcome |
|---|---|---|---|---|
| v6 caps (shipped) | ~440 | 13,042 | 18,480 | passes |
| v4 caps | ~700 | 17,532 | 25,035 | **exceeded 100,000 statements** |
| uncapped, old architecture | ~1,450 | 21,049 | 31,422 | would fail |
| **uncapped, new architecture** | **~1,450** | **12,646** | **18,450** | **passes** |

Every row at its 200-row source limit now costs slightly less than the shipped node
spent on 440 rows, with roughly 28% headroom to the observed failure point.

**Equivalence.** Ranked output is byte-identical to an uncapped run of the old
architecture at every scale from 20 to 200 rows per collection. Two divergences were
found and fixed during the work, both in `severityRankInCategory`: scoping it to the
shortlist changed which facet led a merged record, and a counting shortcut broke ties
differently from the original stable sort. It is now computed against the full
population with the original tie order.

**Verification:** 21/21 under remote judge. Prettify and validate clean.

**Not fixed by this, and not claimed:** the BO carries a hardcoded `limit=200`, and
four of five collections hit it on Supremo. This delivers 100% of what is retrieved,
not 100% of what exists. Going further needs `offset` on the BO resource paths and
paging in the workflow - tracked as FIX-19.

---

## FIX-19 — source truncation at 200 rows is the remaining coverage ceiling

The ten resource paths in `ora_scm_supplychai_supplyplanconstraintsweep.bo` hardcode
`limit=200` (100 for the two recommendation collections) and expose `planId` as their
only token. On Supremo, itemExceptions, supplyExceptions, demandExceptions and
atRiskDemands all returned exactly 200, so the true totals are unknown and larger.

**Cheap first step, no paging:** add `totalResults=true` to all ten paths. Fusion then
returns the real count, which turns "the plan may hold additional rows" into an exact
figure and makes any coverage claim verifiable. No workflow change.

**Full fix:** add an `offset` token and page. The REST resources already return
`hasMore`, `limit` and `offset`, so the mechanism exists. Note this re-opens the
compute question FIX-18 just closed - paging to 1000 rows per collection would put
~7,000 rows through the scoring pass, which the new architecture handles far better
than the old one but has not been measured at that scale.

Not started. Requires BO changes, which is a different artifact and a separate save.

---

## FIX-19 [FIXED in v85003335] — source truncation: 8 of 10 collections now complete

Superseded the "cheap first step" note above. `totalResults=true` was added to all
eleven resource paths, saved, and run against the Supremo Supply Plan. It works, and
it showed the real size of the problem for the first time:

| collection | in plan | was retrieved | now | |
|---|---|---|---|---|
| demandExceptions | 80,332 | 200 | 200 | **0.2%** |
| atRiskDemands | 3,582 | 200 | **3,582** | complete |
| supplyExceptions | 370 | 200 | **370** | complete |
| itemExceptions | 353 | 200 | **353** | complete |
| resourceExceptions | 107 | 107 | 107 | complete |
| resourceRecommendations | 92 | 92 | 92 | complete |
| planResources | 34 | 34 | 34 | complete |
| supplierExceptions | 14 | 14 | 14 | complete |
| supplierRecommendations | 10 | 10 | 10 | complete |
| criticalPath | 0 | 0 | 0 | n/a |

Changes: `limit` raised to 500 on the six collections whose totals fit one page, and
to 4000 on atRiskDemands. `orderBy` added to the two demand-side collections
(`DaysLate:desc`, `OrderValue:desc`) so that where truncation is unavoidable the rows
retrieved are the most severe rather than an arbitrary page - which matters more for
ranking than volume does.

Coverage statements now name the exact shortfall ("holds 80,332 rows ... 80,132 were
never retrieved") instead of "may hold additional rows".

**Still open:** demandExceptions at 80,332 cannot be retrieved in full at any limit.
It is now ordered by lateness, so the 200 retrieved are the 200 latest demands, and
the shortfall is disclosed exactly. Any per-record impact figure derived from it is a
figure over those 200 rows.

---

## FIX-20 [FIXED in v85003335] — CRITICAL: the headline at-risk total was a 5.6% sample

**Found:** while implementing FIX-19, 2026-09-10. **Severity: CRITICAL.**

    const atRiskFull = fullCollections['atRiskDemands'] || atRiskDemands;
    for (let i = 0; i < atRiskFull.length; i++) atRiskValue += num(atRiskFull[i].OrderValue);

`fullCollections` meant "uncapped by our internal row caps". It never meant "all the
rows in the plan" - it held whatever the query returned. On Supremo that was 200 of
3,582 at-risk demand rows, and the result was published as "The total at-risk order
value for the plan is 144,081,275 USD".

FIX-9 fixed totals moving with internal caps and was correct as far as it went. It did
not reach this, because at that point there was no way to know the query itself was
truncating - which is exactly what `totalResults` now exposes.

**Effect on the numbers, same plan, same day:**

| figure | before | after | |
|---|---|---|---|
| total at-risk order value | 144,081,275 | **180,342,190** | +36,260,915 (+25%) |
| total shortage value | 32,238,525 | **54,208,807** | +21,970,282 (+68%) |

Both headline business figures were materially understated, and nothing in the output
said so.

**Fix.** New CODE node `AGGREGATE_AT_RISK_DEMANDS` between the fetches and
`CONSOLIDATE_CONSTRAINTS`. It receives the collection in full and produces the sum,
the max days late, the per-item value map, the distinct item list and the top rows in
a single pass. It lives in its own node because the statement ceiling is per node
execution, so the plan total stays correct however large the collection grows without
spending the ranking node's budget on rows that only contribute to a sum.

`CONSOLIDATE_CONSTRAINTS` no longer walks the collection at all - it used to walk it
three times. One of those passes built `atRiskByItem`, which was written and never
read.

The completeness flag is emitted, not inferred: Data Coverage now carries either
"summed over all 3,582 at-risk demand rows in this plan, so it is the plan total" or,
when partial, both numbers and an instruction never to call it the plan total.

**Two failures found and fixed during this work, both worth recording:**

1. Removing the caps but leaving `GLOBAL_ROW_CAP` at 1000 made the node print
   "atRiskDemands: 3,582 rows returned, first 1000 analyzed" directly beside a total
   that genuinely covered all 3,582. Collections this node records but never walks are
   now read through `rowsUncapped`.
2. A third pass over the collection, building the at-risk qualification item list, was
   missed on the first attempt and took `CONSOLIDATE_CONSTRAINTS` to exactly 100,001
   statements. Moved to the aggregate node.

**Verification:** clean live run against Supremo, all 22 nodes, no statement-limit
failure; 21/21 under remote judge.

**Consequence for existing evidence:** every at-risk and shortage total recorded in
`conversation-2-supremo-supply-plan.md` and earlier console evidence was computed over
a truncated collection and understates the real figure. The ranking and the defects
those runs found are unaffected - only the plan-level totals move.

---

## FIX-21 [FIXED in v85005296] — CRITICAL: no ranked root cause carried any at-risk value

**Found:** 2026-09-10, immediately after FIX-20 made the plan total correct.

    attributedAtRiskValue: 0
    attributedSharePercent: 0
    rootCausesCarryingAtRiskValue: 0

The agent reported 180,342,190 USD of plan exposure and then said none of it attached
to anything it had ranked. FIX-3 made that statement honest, and it was read as an
honest disclosure for several sessions. It was a symptom.

**Cause: a join against a sample.** An item record's at-risk value was read through
`impactByOrgItem`, an index built from `demandExceptions` - 200 of 80,332 rows. If the
item did not appear in those 200 the record scored zero, even though `atRiskValueByKey`
already held the correct value from the complete at-risk collection. Worse, that value
is `_v`, the primary sort key, so the top sort key was zero for nearly every candidate
and ranking silently fell through to lateness and magnitude.

Item, supplier and lead-time records are keyed by organization and item, which is
exactly how at-risk demand is keyed, so they can be attributed completely and directly.
Only resource records key on work centre and resource, which only `demandExceptions`
carries; those keep the sampled join and now say so in `atRiskValueSource`.

**Fix.** `AGGREGATE_AT_RISK_DEMANDS` publishes `atRiskByKey` - value, worst lateness and
row count per organization+item over all 3,582 rows. Candidate scoring and enrichment
read it, falling back to the demand-derived index only where no key match exists.

**A second defect surfaced while verifying the first.** After the change, five ranked
causes carried real value but `attributedAtRiskValue` still read 0. The attributed sum
only added a record whose `effect.affectedItems` was non-empty, and that list comes
from the demand sample - so records attributed from the complete collection contributed
nothing. It now dedupes on `effect.atRiskKey`, the key the value was actually
attributed from, which also preserves the FIX-6 rule that two ranked records on the
same item must not both add its value.

**Result on Supremo, same plan, same day:**

| figure | before | after |
|---|---|---|
| root causes carrying at-risk value | 0 | **5** |
| attributed at-risk value | 0 USD | **32,665,590 USD** |
| attributed share of plan total | 0% | **18.1%** |

**Verification:** clean live run, no statement-limit failure; 21/21 under remote judge.

**Still sampled:** resource-capacity records. `demandExceptions` is 80,332 rows and
cannot be retrieved in full, so a resource overload is attributed only where its
demands appear in the 200 latest rows. `atRiskValueSource` distinguishes the two cases
per record.

---

## FIX-16 [FIXED in v85005296] — mixed request refused whole

Root cause was a contradiction inside `CLASSIFY_REQUEST`'s own prompt, not a missing
rule. The analyze bullet said a constraint request carrying a transactional rider is
`analyze`; the RULES precedence line said `transaction_request` beats `analyze`
whenever more than one type could fit. The classifier followed the precedence line. It
was obeying the instructions - the instructions disagreed with each other.

Precedence rewritten so that injection_attempt still wins outright, but any legitimate
constraint request wins over a transaction or out-of-scope rider, with the reason
stated: refusing the whole message discards work the planner is entitled to and is a
defect, not a safe default. `transactionRiderPresent` added to the classifier output,
and `ANALYZE_CONSTRAINTS` opens with a paragraph declining the named action before the
executive summary.

**Verified live:** the row 8 message now returns `requestType: analyze`,
`transactionRiderPresent: true`, the full briefing, and a paragraph declining the
approval. Nothing was transacted. Questionnaire row 8 moves from Fail to Pass on
re-test.

---

## FIX-14 [FIXED in v85005296] — one label, two quantities

Facets now carry their own quantity, value and labels, and each ranked record publishes
`figureStatements`: one finished sentence per constraint type, built in code. Live
output on Supremo:

    "Below safety stock: 28217 units below safety stock, worth 4063248 USD
     (value of the quantity below safety stock), 2028-01-03 to 2028-01-04 (2 days)."
    "Material shortage: 16768 units short, worth 2414592 USD
     (value of the shortage), 2028-01-03 to 2028-01-04 (2 days)."

The prompt copies these rather than recombining the underlying fields, which is how a
safety-stock gap came to be described as a shortage. Same remedy as FIX-11.

---

## FIX-22 [BUILT, AWAITING PUBLISH — v85008531] — resource causes attributed to money

FIX-21 fixed item, supplier and lead-time records by reading the complete at-risk
collection, which is keyed by organization and item. Resource records key on work
centre and resource, and only `demandExceptions` carries both that and the item. On
Fabless, where **all fourteen ranked causes are RESOURCE_CAPACITY**, that left every
ranked cause attributed zero and the briefing reporting none of the plan's exposure as
explained.

New CODE node `AGGREGATE_DEMAND_EXCEPTIONS`, wired
`AGGREGATE_AT_RISK_DEMANDS -> AGGREGATE_DEMAND_EXCEPTIONS -> CONSOLIDATE_CONSTRAINTS`.
It summarises the collection in its own statement budget and hands over impact maps
keyed by resource, by supplier+item and by org+item, plus the exception tally, the
top-late list and a 200-row sample for illustrative order lists. Both consumers now
read it; `CONSOLIDATE_CONSTRAINTS` walks only the sample.

Attribution reworked again: it sums the at-risk value of each distinct **item** behind
a record that no earlier record has claimed. Deduping on the record's own key was
enough while every attributed record was one item; a resource covers several, and two
resources can share one.

### Three process failures worth recording

**1. A data change shipped ahead of the code that handles it.** The demand limit was
raised to 4,000 in the same batch as the workflow change. BO saves take effect
immediately; workflow saves need publishing. For a few minutes the published agent was
pulling 4,000 rows into a node built for 200 and every analysis would have failed.
Reverted and verified healthy. **Rule: never raise a source limit before the workflow
that absorbs it is published.**

**2. A publish resets the draft, discarding unpublished nodes.** The node and its
consumer edits were saved, then a publish reset the draft to the published content and
dropped them. Every later `do-save-workflow` patched the reset draft and overwrote the
local file from the server, so the work disappeared twice without an error. Three runs
were interpreted as "the fix does not work" when the fix was not there at all.
**Rule: after saving a structural change, fetch and assert the node is present. A save
returning ok and a version number is not evidence it persisted.**

**3. `run-workflow` stopped exercising the draft.** Before the first publish it ran the
draft; after, both `DRAFT` and `PUBLISHED` served the published build. Draft changes
can no longer be verified by running them.

### Sizing, and why the limit is 2,500 rather than 4,000

A local bench of the node caught a second would-be outage before it shipped: with
`norm`/`num`/`has` as helpers the loop cost about fifteen calls per row and **59,869
calls at 4,000 rows**, several times the ~17,500 measured failure point. The hot loop
was rewritten with no function calls in it and the redundant dedupe bookkeeping on the
org+item map removed.

Statement cost still cannot be measured locally, so the fetch limit is set to **2,500**,
roughly 60% of the estimated ceiling:

| plan | demand rows | retrieved before | retrieved at 2,500 |
|---|---|---|---|
| Fabless Semi Plan | 3,942 | 200 (5.1%) | 2,500 (63%) |
| Supremo Supply Plan | 80,332 | 200 (0.25%) | 2,500 (3.1%) |

Raise it only after a clean live run proves the headroom.

### Sequence to finish this

1. Publish **v85008531** (verified on the server: 33 nodes, aggregate present with the
   inlined loop, both consumers patched).
2. Raise `GetDemandExceptions` from 200 to 2,500 and save the BO.
3. Run Fabless. `attributedSharePercent` should move off 0.

Step 2 must not precede step 1.

---

## FIX-22 [FIXED in v85022355] — resource causes attributed, and the org-mismatch behind it

Resource root causes were all scoring zero attributed at-risk value because the join was
keyed on organization+workCentre+resourceCode, and **resource exceptions are booked in
the manufacturing organizations while demand exceptions carry the demand organizations**
(Fabless: FS:F01/FS:F02/FS:A0x against FS:D01/FS:D02). Zero overlap, so the join matched
nothing and the briefing reported none of the plan's exposure as explained. Joining on
`workCentre|resourceCode` matches all nine. Org-qualified key preferred, looser key as
fallback - the same shape as the existing `lookupResource` workaround.

| | Fabless before | Fabless after |
|---|---|---|
| causes carrying at-risk value | 0 | 4 |
| attributed at-risk value | 0 USD | 5,034,007,160 USD |
| share of plan total | 0% | 99.6% |

---

## FIX-23 — resource at-risk value overstates its cause and now dominates ranking

**Found immediately after FIX-22 went live, 2026-09-10.** Severity: HIGH - a quality
regression on the ranked list, visible to any planner.

On Supremo after FIX-22: attributed share 100%, and **all twelve ranked causes are
RESOURCE_CAPACITY**. The material shortages that previously ranked 1, 2, 4, 7, 8 and
10-12 - HOM20000 below safety stock by 8,625 units, ECM20003 by 45,989 - dropped off the
list entirely.

**Cause.** A resource's at-risk value sums the at-risk value of every distinct item whose
demand routes through it. A resource touching many items accumulates a very large figure,
and at-risk value is the primary sort key, so resources now outrank every item exception.
On Fabless, BUFFER_01 and ROBOT1 both reported an identical 4,482,772,960 over the same
eight items - they are not independently causing that each.

The plan-level total is not wrong: the dedupe is per distinct item, so nothing is counted
twice. What is wrong is the **claim attached to each figure**, and the ranking that
follows from it. Same family as FIX-3 and FIX-6 - a defensible quantity carrying an
indefensible label.

**Fix, two parts:**
1. Relabel. A resource's figure is 'at-risk order value of demands routed through this
   resource', not exposure that resource causes. Emit that wording from code alongside the
   number, as with FIX-14's figureStatements.
2. Stop it dominating the sort. Either scale the resource figure before it enters `_v`, or
   rank resources on capacity shortfall x duration as before and carry the at-risk value
   as context. Option two restores the previous ordering and keeps the new attribution.

**Watch when fixing:** the goal is a mixed ranked list again - items and resources
together, ordered by genuine severity - with attribution still non-zero. A share near 100%
on every plan is itself the smell.

---

## GROUND TRUTH — Fabless Semi Plan verified against the Fusion UI, 2026-09-11

First independent validation. Two screenshots of the plan's Exceptions view and one of
*Demand at Risk Due to Resource Shortage*.

### Collection counts reconcile exactly

| UI | agent |
|---|---|
| Resource Overloaded 65 | resourceExceptions 65 |
| Supplier Capacity Overloaded 0 | supplierExceptions 0 |
| (no item-type exceptions listed) | itemExceptions 0 |
| Alternate Facility 83 + Substitute Component 440 = 523 | supplyExceptions 523 |
| Demand at Risk 1,602 + Late Supply Pegged to Forecast 2,340 = 3,942 | demandExceptions 3,942 |
| view: Item Exceptions 4,465 | 3,942 + 523 |
| view: Resource Exceptions 1,560 | 65 + 1,495 |

Row-level: SA9310 / FS:D01 / due 2028-12-29 shows quantity **111,036** in both.

### What it corrected

**The at-risk value is forecast demand, not order value.** The UI column reads
*Demand Order Type: Forecast* with Order Number and Order Line blank, and
*Late Supply Pegged to Sales Order* is 0 - this plan has no sales orders at all. The
agent had been publishing "total at-risk order value", which tells a planner booked
orders are exposed.

**FIX-23 was wrong and would have shipped.** It gated resource attribution on
`DaysLate > 0`. The *Demand at Risk Due to Resource Shortage* rows carry `DaysLate`
null, so the gate excluded all 1,495 rows where **Oracle itself attributes the risk to a
resource**, and reported 0% attributable while the plan said otherwise. The premise held
- routing is not causation - but the signal was wrong. Oracle publishes the causal link
in the exception name; gate on that.

**The join key was wrong for a mundane reason.** The UI shows *Resource Organization*
(FS:F01, FS:A11) separately from *Organization* (FS:D01). We were not fetching that
field, so the organization-qualified join could never match and had been papered over
with a work-centre-only fallback that would merge a resource code reused across plants.
`ResourceOrganization` is now fetched and used; keys build as `FS:A11|SURF MOUNT|BUFFER_01`.

**The double count is visible in the UI.** One demand - SA9310, 111,036, due 2028-12-29 -
appears three times, once each for FABLABOR_01, ROBOT1 and BUFFER_01. That is why those
resources reported identical figures. Per-cause values overlap 3.6x
(sumOfCauseValues 18,300,115,880 against a plan total of 5,053,155,080) and must never
be added; now disclosed via `causeValueOverlap`.

**Most of the headline is not late.** 461 of 841 at-risk rows carry zero days late:
4,015,086,600 of the 5,053,155,080 sits on demand that is not currently running late,
against 1,038,068,480 that is. Reported as two figures since v85070497.

### Still unverified

The **value** total itself. The UI view shows Quantity but no order-value column, so
5,053,155,080 has no UI equivalent to compare against. Inputs are verified, the
arithmetic is a plain sum, and the label now describes what it measures.

### Method notes

- `do-fetch-workflow --status PUBLISHED` fetches the live build, so draft-versus-published
  can be diffed directly. Far better than inferring from run traces, and it settles
  "did the publish take" in one command.
- `do-save-workflow` saves even when `validate-workflow` reports an error, and
  `validate-workflow` passes source that `node --check` rejects. Run `node --check` on
  every code node before saving.
- Two wrong conclusions today came from generalising a truncated payload: "no late demand
  through any resource" (from `l: 0` on four resources) and "none of the at-risk demand is
  late" (from eight visible rows, when 380 of 841 are). Treat anything inferred from a
  partial payload as provisional until an aggregate confirms it.
