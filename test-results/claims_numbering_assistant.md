# Workflow Test Suite Result

**Status:** PASSED
**Data Source:** file
**Evaluation:** per-test values
**Started:** 2026-10-28T15:59:07.005Z
**Finished:** 2026-10-28T16:07:54.450Z
**Total:** 13
**Passed:** 13
**Failed:** 0
**Needs Judge:** 0
**Total Workflow Time:** 18175 ms
**Token Data:** observed for 12/13 cases
**Input Tokens:** 9122
**Output Tokens:** 539
**Total Tokens:** 9661
**AI Units:** 60 total (12 token units, 12/13 cases computed).
**Total AI Units:** 60
**JSON Report:** `.\test-reports\workflows\claims_numbering_assistant\suite-result.json`
**Markdown Report:** `.\test-reports\workflows\claims_numbering_assistant\suite-result.md`
**HTML Report:** `.\test-reports\workflows\claims_numbering_assistant\suite-result.html`
**Workflow Filter:** CLAIMS_NUMBERING_ASSISTANT
**Workflow Filters:** CLAIMS_NUMBERING_ASSISTANT

## Summary

Workflow test suite passed: 13/13 passed, 0 failed, 0 needs judge.
Filters: workflowCode=CLAIMS_NUMBERING_ASSISTANT, workflowCodes=CLAIMS_NUMBERING_ASSISTANT.

**Reports:**
- Workflow suite report: [suite-result.html](.\test-reports\workflows\claims_numbering_assistant\suite-result.html)

**Metrics:**
- AI units: 60 total (12 token units, 12/13 cases computed).
- Latency: total workflow time 18.1s across 12/12 model-backed cases.

**Optimization:**
- Model optimization is available for this workflow. 12 passing tests exercise model-backed nodes.
- Next action: Run node-level model optimization sweep.
- Suggested prompt: Run the model optimization sweep for this workflow and summarize the best model placement per LLM node.
- Creates a fresh node-level sweep, runs every candidate profile, judges results, and generates the sweep report.
- The sweep reports recommendations only. Applying model changes requires a separate approval.
- Workflow-wide model comparison is also available.
- Suggested prompt: Run a workflow-level model optimization sweep.

Tests:
1. claims-numbering-assistant-primary-path | passed | A chat question about duplicated Claims and Admin numbers is classified as an au...
2. is-chat-message-true-path | passed | A plain-language chat message goes through the classifier, which reads it as a d...
3. is-chat-message-false-path | passed | An integration JSON request skips the classifier and runs the duplicate audit wi...
4. route-request-audit-path | passed | ROUTE_REQUEST takes the audit branch for an explicit audit request with a creati...
5. route-request-controller-path | passed | ROUTE_REQUEST takes the controller branch for a reservation; the block starts ab...
6. route-request-answer-path | passed | A chat request to delete an invoice is classified out of scope and answered dire...
7. count-credit-memos-empty-data | passed | No credit memos exist: no credit memo pages are planned and the audit still repo...
8. count-invoices-empty-data | passed | No invoices match the creation-date filter: only credit memo pages are planned a...
9. find-highest-invoice-empty-data | passed | No Claims invoice numbers exist; the highest C- number is a Claims credit memo, ...
10. find-highest-credit-memo-empty-data | passed | No Claims credit memo numbers exist; the highest C- number is a Claims invoice, ...
11. is-valid-request-false-path | passed | A reconcile range given backwards is rejected by the load branch with the reason...
12. is-submit-false-path | passed | A chat reconcile request skips the submit, reads Receivables from the first numb...
13. fetch-page-empty-data | passed | Every planned page comes back empty although rows were counted: the report must ...

## Detailed Cases

<details>
<summary>Show diagnostic case details</summary>

| Status | Workflow | Test | Purpose | Data | Evaluation | Deterministic | Judge | Test Data | Path | Duration | Workflow Time | Input Tokens | Output Tokens | Total Tokens | Model | AI Units | Warnings | Failure | Report |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | claims-numbering-assistant-primary-path | Combine the audit, controller, load and chat front end into one agent | file | hybrid | passed: 32/32 checks | passed: score 4/5 | record-now: raw, model-compacted, model-compacted, model-generated, model-generated, model-generated, model-generated | executes DETECT_REQUEST, IS_CHAT_MESSAGE, CLASSIFY_REQUEST, PREPARE_REQUEST, ROUTE_REQUEST, READ_REQUEST, COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, BUILD_REPORT, RETURN_REPORT; skips PARSE_REQUEST, FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS, LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, IS_SUBMIT, SUBMIT_IMPORT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RECONCILIATION, WAIT_FOR_LOAD, RETURN_INVALID, RETURN_ANSWER | 5809 ms | 1475 ms | 766 | 51 | 817 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\claims-numbering-assistant-primary-path\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | is-chat-message-true-path | Combine the audit, controller, load and chat front end into one agent | file | hybrid | passed: 35/35 checks | passed: score 4/5 | record-now: model-compacted, raw, model-compacted, model-generated, model-generated, model-generated, model-generated | executes DETECT_REQUEST, IS_CHAT_MESSAGE, CLASSIFY_REQUEST, PREPARE_REQUEST, ROUTE_REQUEST, READ_REQUEST, COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, FETCH_PAGE, SCAN_PAGE, SAVE_AUDIT, BUILD_REPORT, RETURN_REPORT; skips PARSE_REQUEST, FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS, LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, IS_SUBMIT, SUBMIT_IMPORT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RECONCILIATION, WAIT_FOR_LOAD, RETURN_INVALID, RETURN_ANSWER | 6135 ms | 2076 ms | 767 | 51 | 818 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\is-chat-message-true-path\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | is-chat-message-false-path | Combine the audit, controller, load and chat front end into one agent | file | deterministic | passed: 40/40 checks | skipped: evaluation-mode deterministic skips judge evaluation. | record-now: model-compacted, raw, model-compacted, model-generated, model-generated, model-generated, model-generated | executes DETECT_REQUEST, IS_CHAT_MESSAGE, PREPARE_REQUEST, ROUTE_REQUEST, READ_REQUEST, COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, FETCH_PAGE, SCAN_PAGE, SAVE_AUDIT, BUILD_REPORT, RETURN_REPORT; skips CLASSIFY_REQUEST, PARSE_REQUEST, FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS, LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, IS_SUBMIT, SUBMIT_IMPORT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RECONCILIATION, WAIT_FOR_LOAD, RETURN_INVALID, RETURN_ANSWER | 6591 ms | 48 ms |  |  |  |  | no-token-data |  |  | .\test-reports\workflows\claims_numbering_assistant\is-chat-message-false-path\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | route-request-audit-path | Combine the audit, controller, load and chat front end into one agent | file | hybrid | passed: 35/35 checks | passed: score 4/5 | record-now: model-compacted, raw, model-compacted, model-generated, model-generated, model-generated, model-generated | executes DETECT_REQUEST, IS_CHAT_MESSAGE, CLASSIFY_REQUEST, PREPARE_REQUEST, ROUTE_REQUEST, READ_REQUEST, COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, FETCH_PAGE, SCAN_PAGE, SAVE_AUDIT, BUILD_REPORT, RETURN_REPORT; skips PARSE_REQUEST, FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS, LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, IS_SUBMIT, SUBMIT_IMPORT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RECONCILIATION, WAIT_FOR_LOAD, RETURN_INVALID, RETURN_ANSWER | 5734 ms | 1398 ms | 763 | 34 | 797 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\route-request-audit-path\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | route-request-controller-path | Combine the audit, controller, load and chat front end into one agent | file | hybrid | passed: 35/35 checks | passed: score 5/5 | record-now: raw, raw | executes DETECT_REQUEST, IS_CHAT_MESSAGE, CLASSIFY_REQUEST, PREPARE_REQUEST, ROUTE_REQUEST, PARSE_REQUEST, FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS; skips READ_REQUEST, COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, FETCH_PAGE, SCAN_PAGE, SAVE_AUDIT, BUILD_REPORT, RETURN_REPORT, LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, IS_SUBMIT, SUBMIT_IMPORT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RECONCILIATION, WAIT_FOR_LOAD, RETURN_INVALID, RETURN_ANSWER | 4876 ms | 1664 ms | 755 | 27 | 782 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\route-request-controller-path\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | route-request-answer-path | Add an LLM chat front end | file | hybrid | passed: 35/35 checks | passed: score 5/5 | record-now:  | executes DETECT_REQUEST, IS_CHAT_MESSAGE, CLASSIFY_REQUEST, PREPARE_REQUEST, ROUTE_REQUEST, RETURN_ANSWER; skips READ_REQUEST, COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, FETCH_PAGE, SCAN_PAGE, SAVE_AUDIT, BUILD_REPORT, RETURN_REPORT, PARSE_REQUEST, FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS, LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, IS_SUBMIT, SUBMIT_IMPORT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RECONCILIATION, WAIT_FOR_LOAD, RETURN_INVALID | 11642 ms | 1083 ms | 754 | 29 | 783 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\route-request-answer-path\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | count-credit-memos-empty-data | Combine the audit, controller, load and chat front end into one agent | file | deterministic | passed: 9/9 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: raw, model-generated, model-compacted, model-generated, model-generated, model-generated, model-generated | executes COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, BUILD_REPORT, RETURN_REPORT | 6102 ms | 1719 ms | 766 | 59 | 825 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\count-credit-memos-empty-data\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | count-invoices-empty-data | Combine the audit, controller, load and chat front end into one agent | file | deterministic | passed: 8/8 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: model-generated, model-compacted, model-compacted, model-generated, model-generated, model-generated, model-generated | executes COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, BUILD_REPORT, RETURN_REPORT | 6304 ms | 1591 ms | 766 | 51 | 817 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\count-invoices-empty-data\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | find-highest-invoice-empty-data | Combine the audit, controller, load and chat front end into one agent | file | deterministic | passed: 6/6 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: raw, model-compacted, model-compacted, model-generated, model-generated, model-generated, model-generated | executes FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS | 5001 ms | 1421 ms | 751 | 39 | 790 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\find-highest-invoice-empty-data\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | find-highest-credit-memo-empty-data | Combine the audit, controller, load and chat front end into one agent | file | deterministic | passed: 5/5 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: raw, model-compacted, model-compacted, model-generated, model-generated, model-generated, model-generated | executes FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS | 6177 ms | 1598 ms | 752 | 40 | 792 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\find-highest-credit-memo-empty-data\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | is-valid-request-false-path | Combine the audit, controller, load and chat front end into one agent | file | hybrid | passed: 35/35 checks | passed: score 5/5 | record-now:  | executes DETECT_REQUEST, IS_CHAT_MESSAGE, CLASSIFY_REQUEST, PREPARE_REQUEST, ROUTE_REQUEST, LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, RETURN_INVALID; skips READ_REQUEST, COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, FETCH_PAGE, SCAN_PAGE, SAVE_AUDIT, BUILD_REPORT, RETURN_REPORT, PARSE_REQUEST, FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS, RETURN_ANSWER, IS_SUBMIT, SUBMIT_IMPORT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RECONCILIATION, WAIT_FOR_LOAD | 4618 ms | 1591 ms | 759 | 61 | 820 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\is-valid-request-false-path\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | is-submit-false-path | Combine the audit, controller, load and chat front end into one agent | file | hybrid | passed: 35/35 checks | passed: score 5/5 | record-now: raw | executes DETECT_REQUEST, IS_CHAT_MESSAGE, CLASSIFY_REQUEST, PREPARE_REQUEST, ROUTE_REQUEST, LOAD_SETTINGS, READ_LOAD_REQUEST, IS_VALID_REQUEST, IS_SUBMIT, CHECK_CREATED, RECONCILE, LOAD_COMPLETE, RETURN_RECONCILIATION; skips READ_REQUEST, COUNT_CREDIT_MEMOS, COUNT_INVOICES, INIT_AUDIT, SET_INITIAL_AUDIT, READ_ALL_PAGES, FETCH_PAGE, SCAN_PAGE, SAVE_AUDIT, BUILD_REPORT, RETURN_REPORT, PARSE_REQUEST, FIND_HIGHEST_INVOICE, FIND_HIGHEST_CREDIT_MEMO, ASSIGN_NUMBERS, RETURN_NUMBERS, RETURN_ANSWER, RETURN_INVALID, SUBMIT_IMPORT, WAIT_FOR_LOAD | 4355 ms | 1182 ms | 757 | 38 | 795 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\is-submit-false-path\result.html |
| PASSED | CLAIMS_NUMBERING_ASSISTANT | fetch-page-empty-data | Combine the audit, controller, load and chat front end into one agent | file | deterministic | passed: 5/5 checks | skipped: evaluation-mode deterministic skips judge evaluation. | model-generated: raw, model-compacted, model-generated, model-generated, model-generated, model-generated, model-generated | executes FETCH_PAGE, SCAN_PAGE, SAVE_AUDIT | 5712 ms | 1329 ms | 766 | 59 | 825 | oci-agent/openai.gpt-5.6-luna | 5 |  |  | .\test-reports\workflows\claims_numbering_assistant\fetch-page-empty-data\result.html |

</details>
