# Integration Error Reporting Agent — Design (draft v0.1, 2026-12-02)

Context: a manufacturer feeding JD Edwards data through Oracle Integration Cloud into Fusion Supply Planning.
Goal: mimic the `fusion-log-diagnostician` skill inside Fusion. Target output = the
`SCP_Collection_Error_Summary_<date>.docx` report (hybrid delivery).

Pod build (2026-12-02): `TER_INT_ERROR_REPORTING_AGENT` saved to a test pod as a DRAFT
(START → FETCH_SIMULATED → ANALYZE → NARRATIVE (Basic) → COMPOSE → RETURN_SUMMARY), runs end to
end on the pod. Nodes are generated from `proto/` by `proto/build_workflow.js` — edit the prototype,
not the nodes. Fetch is a simulated stub; no email node or chat follow-ups yet.

Status (2026-12-02): local prototype of the analysis + report logic works on real Nov 13/16
the customer collection data reshaped as a simulated error table — see `proto/README.md`. Nothing
built or verified on a pod. Client pod a test pod needs the pre-26D CLI; nightly trigger
should be OIC calling the workflow's REST trigger (SCHEDULE support unverified there). Items marked **[DECIDE]**
are open; **[ASSUME]** rests on the other client's mapping sheet.

---

## 1. Hybrid delivery

One **workflow agent**, two entry points, **no stored state between runs**:

| Entry point | What it returns |
|---|---|
| SCHEDULE (nightly) | Full report emailed as HTML (same sections as the .docx) |
| Chat (Fusion side panel) | Executive summary + one card per root cause; follow-ups reuse the facts already computed in this conversation |

**Stateless comparison:** the agent never remembers prior pulls. "Last night vs the night before"
is recomputed every run by reading **both nights from the JDE error table**, which already keeps
history. Same code path for both entry points, so email and panel agree.

Knowledge ≠ memory: the root-cause register, signature catalog and label map are static
configuration shipped with the workflow, not things it learned from earlier runs.

## 2. Principle (carried from the skill and the SCP advisor)

- **Code computes every number.** Counts, load rates, comparisons, top items/orgs.
- **Knowledge is looked up, not generated.** Root cause / fix / owner / how-to-confirm come
  from the root-cause register and signature catalog.
- **The LLM only writes prose** from a facts block, and a grounding check rejects any number
  not in that block (fallback = templated prose).
- **Never guess an unrecognized error.** It goes under "New this run — not yet diagnosed",
  flagged for the delivery team review.
- Basic model tier only.

## 3. Flow tree

```
WORKFLOW  TER_INT_ERR_AGENT                triggers: SCHEDULE (nightly)  +  chat (Fusion panel)
│
├─ CODE  init_run                          resolve the two runs to compare: latest night (N) and N-1
│                                          (from Creation Date / Oracle Process IDs in the table)
│
├─ ── FETCH (fresh every run, both nights) ──────────────────────────────────────────
├─ EXTERNAL REST  jde_error_aggregates     JDE data request, GROUP BY night + data set + error code
│                                          + key fields → counts. Small payload, both nights.   [DECIDE §6.2]
├─ SEQUENTIAL LOOP  fetch_detail_pages     detail rows only where needed: night N, causes whose
│   └─ EXTERNAL REST  jde_error_page       evidence needs item/org/resource lists (page cap)
├─ FOR LOOP  fetch_process_totals          considered / valid / error per process, nights N and N-1  [DECIDE §6.1]
│   └─ BO / REST  ess_job_totals
│
├─ ── ANALYZE (all CODE, deterministic) ────────────────────────────────────────────
├─ CODE  normalize                         label Integration Data 1–10 per data set; item numbers as text
├─ CODE  classify                          message → signature (catalog) → root cause (register)
│                                          benign split out; no match → NEW / UNDIAGNOSED
├─ CODE  compare                           N vs N-1 per cause & process: new / standing / up / down / resolved
├─ CODE  build_facts                       exec table, cause table, process table, per-cause evidence
│                                          → held in workflow variables for this run / conversation only
│
├─ SWITCH  entry point
│   │
│   ├─ SCHEDULE ──────────────────────────────────────────────────────────────────
│   │   ├─ LLM   write_narrative           exec paragraph + "What we found" per cause, from facts only
│   │   ├─ CODE  grounding_check           pass → LLM prose │ fail → templated prose
│   │   ├─ CODE  assemble_report           HTML in the .docx structure
│   │   ├─ EMAIL send_report
│   │   └─ RETURN
│   │
│   └─ CHAT ──────────────────────────────────────────────────────────────────────
│       ├─ CODE  panel_summary             exec summary + cause cards (no tables; ~300px panel)
│       └─ HUMAN chat loopback  ◄──────────────────────────────┐
│           ├─ LLM  route_intent           classify only        │
│           ├─ SWITCH                                            │
│           │   ├─ cause    → CODE cause_card (found/why/impact/fix/confirm)
│           │   ├─ item/org → EXTERNAL REST live lookup → CODE item_card
│           │   ├─ process  → CODE process_card                  │
│           │   └─ other    → CODE scope_reply                   │
│           ├─ LLM  phrase_answer          wording only          │
│           └────────────────────────────────────────────────────┘
│              (follow-ups reuse this conversation's facts; nothing persists after it ends)
```

## 4. Knowledge the agent carries

| Asset | Source | Size | Changes when |
|---|---|---|---|
| Data set label map | Error-table mapping sheet | ~30 data sets / 44 staging tables **[ASSUME]** | Integration mapping changes |
| Signature catalog | Skill `error_signatures.json` | 21 signatures | Consultant verifies a new message |
| **Root-cause register** (the customer) | Delivered collection reports | ~9 causes + "minor" | A new cause is diagnosed |
| Owner / where-fixed map | Register | per cause | Customer confirms owners |

Root-cause register entry (one per business cause, e.g. "Items missing from the JDE Items extract"):

```json
{
  "id": "items-missing-from-extract",
  "title": "Items missing from the JDE Items extract",
  "match": { "signatures": ["item-not-collected"], "data_sets": ["*"] },
  "where_fixed": "JDE Items extract",
  "owner": "JDE integration / item master",
  "why": "The Items extract filter leaves these items out; other extracts don't apply it.",
  "impact": { "level": "High", "text": "On-hand, POs, work orders, cost and safety stock missing for these items." },
  "fix": ["Review Items extract selection criteria...", "..."],
  "confirm": "On-hand, cost, safety stock and category rejections drop to near zero.",
  "evidence": ["distinct_items", "by_org", "top_items:6", "by_data_set"],
  "priority": 3
}
```

`evidence` tells `build_facts` which breakdowns to compute for that cause, so each
"What we found" section shows the right detail (resources for cause 2, items for cause 3...).

## 5. Report sections: who produces what

| Report section (matches the .docx) | Code | Register | LLM |
|---|---|---|---|
| Executive summary table | ✔ | | |
| Executive summary paragraph + bullets | facts | | ✔ prose |
| Summary by root cause (count, vs prev, where fixed, owner) | ✔ | ✔ | |
| Results by collection process | ✔ | | |
| New this run | ✔ counts, catalog meaning | | ✔ prose; *undiagnosed* if no match |
| Standing finding: What we found | ✔ evidence | | ✔ prose |
| Standing finding: Why / Impact / How to fix / How to confirm | | ✔ | |
| Informational warnings | ✔ | catalog `benign` | |
| Recommended order of work | ✔ ordering | ✔ priority | |

## 6. Open decisions

1. **[DECIDE] Process totals source** (considered / valid / error, job status):
   a) OIC writes a run-summary row per process (preferred: simplest for the agent), or
   b) agent reads each Fusion job via `erpintegrations` (status + log; log is a base64 zip — untested in a CODE node).
   Without one of these: no load rate, no results-by-process table, no database-error detection.
2. **[DECIDE] Aggregation on the JDE side.** Nov 16 had ~39,000 rejected rows; reading two nights
   row by row through REST paging risks the workflow runtime limit (~13.5 min seen on the SCP advisor).
   A JDE data request that returns grouped counts makes the two-night compare cheap; detail rows are
   then fetched only for the evidence lists. Need to confirm what the Orchestrator can aggregate.
   (Replaces the earlier snapshot-BO idea: the agent is stateless.)
2a. **Error-table history retention** must cover at least N-1 (preferably 7+ nights) — it is the
   agent's only "memory". "Open for 6 nights" style statements need that many nights in the table.
3. **[DECIDE] Panel host**: agentic app panel vs Ask Oracle plugin.
4. **[DECIDE] Email**: recipients, send time, PROD only or also TEST (never mixed — skill rule).
5. Transfer orders: needs FROM_ORGANIZATION_CODE in the error table to resolve the source-org trap.
6. "No rows for a data set" ≠ "loaded clean" unless 6.1 gives run-level status.
7. Source-file findings (file record counts, yield sent as 100) stay a consultant task;
   the agent reports them as NEW and sizes them.

## 7. Not in the agent (consultant loop)

Unrecognized messages → the delivery team runs `fusion-log-diagnostician` → verified cause added to the
register / catalog → next night it's a standing cause with full fix text.
