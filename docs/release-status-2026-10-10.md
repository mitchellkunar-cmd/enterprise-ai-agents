# Supply Chain Planning Constraints Analyzer: release status, 2026-10-10

Workflow `SUPPLY_CHAIN_PLANNING_CONSTRAINTS_ANALYZER` (Draft v87686700, definition hash `f0179a998e9e313f`) and its copy
`SUPPLY_CHAIN_PLANNING_CONSTRAINTS_ANALYZER_COPY`. Both are saved as Drafts; neither is published.

## What changed since the 2026-10-09 package

| Change | Why |
|---|---|
| Demand exception collection read in full, a page at a time (`MAKE_DEMAND_PAGES`, `DEMAND_PAGES_LOOP`, merge in `AGGREGATE_DEMAND_EXCEPTIONS`; BO function `GetDemandExceptionsPage`) | The old read stopped at 2,000 rows; on BKUP FE Supply Plan2 (49,058 rows) the ranking rested on 4% of the data and changed materially when all rows were read |
| Plan recommendations read up to 1,000 rows (was 100) | A plan with 336 recommendations was reported as truncated |
| Total sort order on the at-risk and paged demand queries | Rows with equal order value came back in arbitrary order, so the attributed amounts at the 1,200-row cutoff differed between runs |
| FIX-91: a code-built section the narrative omits is restored by `ASSEMBLE_ANSWER` | A live run dropped Data Coverage and with it the ranking limit |

Details, limits and the exact disclosure wording: `data-coverage-contract.md` (version 2.0). The earlier contract is kept as `data-coverage-contract-v1.0.md` and is superseded.

## Test state

| Test | Result |
|---|---|
| Replay suite, 32 scenarios (`v3-final11` judged; `v3-final14` deterministic on the final Draft) | 32 of 32 passed in both |
| Live scenarios, 6 plans (`v3-final12-live`, judged) | 6 of 6 passed |
| Independent arithmetic audit with the page loop simulated | 2,416 checks, 25 fixtures, 0 mismatches |
| Paged read versus single pass (offline) | Identical at page sizes 3 to 2,000; planted boundary error detected |
| Full read of BKUP FE Supply Plan2 | 49,058 of 49,058 rows, 50 pages, 0 failed, identical checksum on repeat runs |
| `validate-workflow` (both workflows), `validate-bo` (both) | 0 errors |
| Copy workflow `..._COPY` (Draft v87536171), 6 live plans (`v3-copy-final`) | 6 of 6 ran, 4/4 deterministic checks each, every answer a full briefing. Its nodes are identical to the main workflow's, node for node. BKUP FE and Fitness Unconstrained answers are byte-identical to the main workflow's; the others differ only in model-written advice lines (0 to 4). Not separately judged |

A live test passes its 4 deterministic checks even when the agent returns the safe "could not retrieve current constraint data" message. After a batch of live runs, check
that every saved answer starts with `## Executive` before judging it. Three runs in one batch returned the safe message because of a transient pod failure; they passed on re-run.

## Coverage limits that remain (stated in every answer that reaches them)

20 resources analyzed in full (of any number), value attributed from the 1,200 highest-value at-risk rows, 12 findings shown. These come from the platform's 100,000-statement
limit per code node: raising the resource limit to 30 or 100 makes `CONSOLIDATE_CONSTRAINTS` exceed it. Removing the limit means splitting that node into stages.

## Tooling in `.debug/page/`

| File | Use |
|---|---|
| `make_pages.js`, `page_agg.js`, `merge.js` | Source of the three page-loop code nodes |
| `build.js` | Rebuilds both workflows and the business object from the pre-paging bases. Run `do-fetch-workflow --code <code> --status DRAFT --force` first so the live Draft envelope is kept, then `node .debug/page/build.js`, then `do-save-bo` and `do-save-workflow` |
| `base-main.wf`, `base-copy.wf`, `.debug/v3/f10/bo-pre-page.bo` | The pre-paging bases `build.js` starts from |
| `harness.js` | Offline equivalence test: single pass against paged merge on recorded fixtures |
| `probe_det.sh`, `probe_keep.sh`, `try_keep.sh` | Diagnostics that patch the Draft, run one live plan, print a result and restore the build. They save the Draft several times; do not run them while a suite is running |
| `add_fixture_page.js` | Adds the `FETCH_DEMAND_PAGE` entry to replay fixtures (replay data is one response per node, so each fixture holds one page) |
| `.debug/grounding/replay.js` | Replays the code nodes locally on a fixture, simulating the page loop, for the independent audit |

Oracle package scripts: `.debug/oracle_v3_package.py` (evidence folder), `.debug/oracle_v3_update.py` (response workbook), `.debug/questionnaire_update_v3.py` (test-plan workbook).
Each reads counts from the run records and refuses to overwrite the customer's original files. Outputs are in Downloads: `SCPCA_Resubmission_Evidence_2026-10-10/`,
`...-RESPONSE 10_10.xlsx`, `...-V3 10_10.xlsx`.

## Open items

1. F-04: executed 2026-10-11 (SCM_IMPL on an accessible plan and on Baseline Supply Plan for PS, which is Private with only janina.klug listed); evidence in the package's `F-04_Evidence/`.
2. METRO: the 15 conversation rows (C01 to C15) in the test-plan workbook are carried over from the earlier run until new results are entered. The conversation file for the new run is `SCPCA_F01_Conversation_15_Turns_v3.csv` (same 15 questions; the first plan is Supremo Flow Mfg_Constrained instead of Fabless Semi Plan; expected answers rewritten from the final-version answers; built by `.debug/page/make_metro_v3.py`).
3. Publishing: nothing has been published. Run the suite against the published version after publishing.
