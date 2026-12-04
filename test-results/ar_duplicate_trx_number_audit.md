# Workflow Test Suite Result

**Status:** PASSED
**Data Source:** file
**Evaluation:** deterministic
**Started:** 2026-10-26T18:13:08.258Z
**Finished:** 2026-10-26T18:13:24.808Z
**Total:** 4
**Passed:** 4
**Failed:** 0
**Needs Judge:** 0
**Total Workflow Time:** 443 ms
**Token Data:** not emitted
**AI Units:** no-token-data (0/4 cases computed).
**JSON Report:** `.\test-reports\workflows\ar_duplicate_trx_number_audit\suite-result.json`
**Markdown Report:** `.\test-reports\workflows\ar_duplicate_trx_number_audit\suite-result.md`
**HTML Report:** `.\test-reports\workflows\ar_duplicate_trx_number_audit\suite-result.html`
**Workflow Filter:** AR_DUPLICATE_TRX_NUMBER_AUDIT
**Workflow Filters:** AR_DUPLICATE_TRX_NUMBER_AUDIT

## Summary

Workflow test suite passed: 4/4 passed, 0 failed, 0 needs judge.
Filters: workflowCode=AR_DUPLICATE_TRX_NUMBER_AUDIT, workflowCodes=AR_DUPLICATE_TRX_NUMBER_AUDIT.

**Reports:**
- Workflow suite report: [suite-result.html](.\test-reports\workflows\ar_duplicate_trx_number_audit\suite-result.html)

**Metrics:**
- AI units: no-token-data (0/4 cases computed).
- Latency: total workflow time 443 ms across 4/4 cases.

**Optimization:**
- Model optimization sweep is not applicable for this suite. No matched workflow has LLM, AGENT, or model-configurable semantic-output nodes. There is no model placement to optimize.

Tests:
1. ar-duplicate-trx-number-audit-primary-path | passed | Count both collections, read every planned page in a sequential loop (capped per...
2. count-credit-memos-empty-data | passed | No credit memos exist: no credit memo pages are planned and only invoices are sc...
3. count-invoices-empty-data | passed | No invoices match the creation-date filter: only credit memo pages are planned a...
4. fetch-page-empty-data | passed | Every planned page comes back empty although rows were counted: the report must ...

## Detailed Cases

<details>
<summary>Show diagnostic case details</summary>

| Status | Workflow | Test | Purpose | Data | Evaluation | Deterministic | Judge | Test Data | Path | Duration | Workflow Time | Input Tokens | Output Tokens | Total Tokens | Model | AI Units | Warnings | Failure | Report |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PASSED | AR_DUPLICATE_TRX_NUMBER_AUDIT | ar-duplicate-trx-number-audit-primary-path | Start building the duplicate transaction number audit | file | deterministic | passed: 10/10 checks | skipped: evaluation-mode deterministic skips judge evaluation. | record-now: model-compacted, model-compacted, model-compacted | executes READ_REQUEST, COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, BUILD_REPORT, RETURN_REPORT | 1968 ms | 71 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\ar_duplicate_trx_number_audit\ar-duplicate-trx-number-audit-primary-path\result.html |
| PASSED | AR_DUPLICATE_TRX_NUMBER_AUDIT | count-credit-memos-empty-data | Start building the duplicate transaction number audit | file | deterministic | passed: 11/11 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: model-generated, model-compacted, model-compacted | executes COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, BUILD_REPORT, RETURN_REPORT | 8707 ms | 61 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\ar_duplicate_trx_number_audit\count-credit-memos-empty-data\result.html |
| PASSED | AR_DUPLICATE_TRX_NUMBER_AUDIT | count-invoices-empty-data | Start building the duplicate transaction number audit | file | deterministic | passed: 8/8 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: model-compacted, model-generated, model-compacted | executes COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, BUILD_REPORT, RETURN_REPORT | 3381 ms | 203 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\ar_duplicate_trx_number_audit\count-invoices-empty-data\result.html |
| PASSED | AR_DUPLICATE_TRX_NUMBER_AUDIT | fetch-page-empty-data | Start building the duplicate transaction number audit | file | deterministic | passed: 5/5 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: model-compacted, model-compacted, model-generated | executes FETCH_PAGE, SCAN_PAGE, SAVE_AUDIT | 2396 ms | 108 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\ar_duplicate_trx_number_audit\fetch-page-empty-data\result.html |

</details>
