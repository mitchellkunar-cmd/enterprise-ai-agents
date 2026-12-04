# Workflow Test Suite Result

**Status:** PASSED
**Data Source:** file
**Evaluation:** deterministic
**Started:** 2026-10-27T13:22:38.771Z
**Finished:** 2026-10-27T13:22:41.390Z
**Total:** 3
**Passed:** 3
**Failed:** 0
**Needs Judge:** 0
**Total Workflow Time:** 41 ms
**Token Data:** not emitted
**AI Units:** no-token-data (0/3 cases computed).
**JSON Report:** `.\test-reports\workflows\claims_autoinvoice_load\suite-result.json`
**Markdown Report:** `.\test-reports\workflows\claims_autoinvoice_load\suite-result.md`
**HTML Report:** `.\test-reports\workflows\claims_autoinvoice_load\suite-result.html`
**Workflow Filter:** CLAIMS_AUTOINVOICE_LOAD
**Workflow Filters:** CLAIMS_AUTOINVOICE_LOAD

## Summary

Workflow test suite passed: 3/3 passed, 0 failed, 0 needs judge.
Filters: workflowCode=CLAIMS_AUTOINVOICE_LOAD, workflowCodes=CLAIMS_AUTOINVOICE_LOAD.

**Reports:**
- Workflow suite report: [suite-result.html](.\test-reports\workflows\claims_autoinvoice_load\suite-result.html)

**Metrics:**
- AI units: no-token-data (0/3 cases computed).
- Latency: total workflow time 41 ms across 2/3 cases.

**Optimization:**
- Model optimization sweep is not applicable for this suite. No matched workflow has LLM, AGENT, or model-configurable semantic-output nodes. There is no model placement to optimize.

Tests:
1. is-valid-request-false-path | passed | A request without a number range is answered with how to ask, and nothing is rea...
2. is-submit-false-path | passed | A reconcile request skips the submit, reads Receivables from the first number up...
3. reconcile-range-not-created | passed | Reconcile path with no transactions from the first number upward: every number i...

## Detailed Cases

<details>
<summary>Show diagnostic case details</summary>

| Status | Workflow | Test | Purpose | Data | Evaluation | Deterministic | Judge | Test Data | Path | Duration | Workflow Time | Input Tokens | Output Tokens | Total Tokens | Model | AI Units | Warnings | Failure | Report |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PASSED | CLAIMS_AUTOINVOICE_LOAD | is-valid-request-false-path | Build out the load and reconcile nodes | file | deterministic | passed: 13/13 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated:  | executes LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, RETURN_INVALID; skips IS_SUBMIT, SUBMIT_IMPORT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RESULT, WAIT_FOR_LOAD | 750 ms |  |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\claims_autoinvoice_load\is-valid-request-false-path\result.html |
| PASSED | CLAIMS_AUTOINVOICE_LOAD | is-submit-false-path | Build out the load and reconcile nodes | file | deterministic | passed: 13/13 checks | skipped: evaluation-mode deterministic skips judge evaluation. | record-now: raw | executes LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, IS_SUBMIT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RESULT; skips RETURN_INVALID, SUBMIT_IMPORT, WAIT_FOR_LOAD | 952 ms | 19 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\claims_autoinvoice_load\is-submit-false-path\result.html |
| PASSED | CLAIMS_AUTOINVOICE_LOAD | reconcile-range-not-created | Build out the load and reconcile nodes | file | deterministic | passed: 11/11 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: model-generated | executes READ_LOAD_REQUEST, IS_SUBMIT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RESULT; skips SUBMIT_IMPORT, WAIT_FOR_LOAD, RETURN_INVALID | 868 ms | 22 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\claims_autoinvoice_load\reconcile-range-not-created\result.html |

</details>
