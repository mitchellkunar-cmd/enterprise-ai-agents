# Workflow Test Suite Result

**Status:** PASSED
**Data Source:** file
**Evaluation:** deterministic
**Started:** 2026-10-26T17:56:18.897Z
**Finished:** 2026-10-26T17:56:21.358Z
**Total:** 3
**Passed:** 3
**Failed:** 0
**Needs Judge:** 0
**Total Workflow Time:** 131 ms
**Token Data:** not emitted
**AI Units:** no-token-data (0/3 cases computed).
**JSON Report:** `.\test-reports\workflows\claims_trx_number_controller\suite-result.json`
**Markdown Report:** `.\test-reports\workflows\claims_trx_number_controller\suite-result.md`
**HTML Report:** `.\test-reports\workflows\claims_trx_number_controller\suite-result.html`
**Workflow Filter:** CLAIMS_TRX_NUMBER_CONTROLLER
**Workflow Filters:** CLAIMS_TRX_NUMBER_CONTROLLER

## Summary

Workflow test suite passed: 3/3 passed, 0 failed, 0 needs judge.
Filters: workflowCode=CLAIMS_TRX_NUMBER_CONTROLLER, workflowCodes=CLAIMS_TRX_NUMBER_CONTROLLER.

**Reports:**
- Workflow suite report: [suite-result.html](.\test-reports\workflows\claims_trx_number_controller\suite-result.html)

**Metrics:**
- AI units: no-token-data (0/3 cases computed).
- Latency: total workflow time 131 ms across 3/3 cases.

**Optimization:**
- Model optimization sweep is not applicable for this suite. No matched workflow has LLM, AGENT, or model-configurable semantic-output nodes. There is no model placement to optimize.

Tests:
1. claims-trx-number-controller-primary-path | passed | Ask for the next Claims number; both highest-number lookups run and the reply gi...
2. find-highest-invoice-empty-data | passed | No Claims invoice numbers exist; the highest C- number is a Claims credit memo, ...
3. find-highest-credit-memo-empty-data | passed | No Claims credit memo numbers exist; the highest C- number is a Claims invoice, ...

## Detailed Cases

<details>
<summary>Show diagnostic case details</summary>

| Status | Workflow | Test | Purpose | Data | Evaluation | Deterministic | Judge | Test Data | Path | Duration | Workflow Time | Input Tokens | Output Tokens | Total Tokens | Model | AI Units | Warnings | Failure | Report |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PASSED | CLAIMS_TRX_NUMBER_CONTROLLER | claims-trx-number-controller-primary-path | Start building the Claims transaction number controller | file | deterministic | passed: 7/7 checks | skipped: evaluation-mode deterministic skips judge evaluation. | record-now: raw, raw | executes PARSE_REQUEST, FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS | 819 ms | 43 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\claims_trx_number_controller\claims-trx-number-controller-primary-path\result.html |
| PASSED | CLAIMS_TRX_NUMBER_CONTROLLER | find-highest-invoice-empty-data | Start building the Claims transaction number controller | file | deterministic | passed: 6/6 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: model-generated, model-generated | executes FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS | 819 ms | 36 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\claims_trx_number_controller\find-highest-invoice-empty-data\result.html |
| PASSED | CLAIMS_TRX_NUMBER_CONTROLLER | find-highest-credit-memo-empty-data | Start building the Claims transaction number controller | file | deterministic | passed: 5/5 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: model-generated, model-generated | executes FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS | 776 ms | 52 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\claims_trx_number_controller\find-highest-credit-memo-empty-data\result.html |

</details>
