# Enterprise AI Agents

Production-style AI agents for ERP and supply chain work, with the tests and design records behind them.

> **This is my current work.** These agents are built as source code with Claude Code and Oracle's AI Studio command-line tool, then tested with replay suites. My earlier agents, built in the web designer and exported as JSON, are in [erp-agents-v1](https://github.com/mitchellkunar-cmd/erp-agents-v1). The three-way match agent here replaces the version there.

The agents read and act on live business data, so the design follows a few rules:

- **The model decides less than you'd think.** Routing, paging, arithmetic and request building happen in deterministic code nodes. The LLM classifies the question and writes the answer, and it works only from data the workflow has already fetched.
- **Writes need a person.** Any action that changes data, such as placing a lot on hold or releasing an invoice for payment, goes through an approval step. Read-only agents refuse change requests.
- **Every path has a test.** Each branch has a replay test with recorded data, including empty results, multi-turn follow-ups, other languages and prompt-injection attempts.

The agents run on Oracle Fusion Cloud's AI Agent Studio. They're kept here as source files (`.wf` workflows, `.bo` business objects, `.tool` tools) and deployed with the Studio command-line tool.

## Agents

### Enterprise agents, listed on the Oracle Fusion AI Agent Marketplace

| Agent | What it does |
|---|---|
| [Supply chain planning constraints analyzer](src/workflows/supply_chain_planning_constraints_analyzer.wf) | Read-only. Explains why a supply plan is late or short by sweeping 10 constraint types (supplier capacity, resources, lead times and more) and reading every demand row in pages, about 49,000 rows on the test plan. |
| [Lot exposure assistant](src/workflows/lot_trace_assistant.wf) | Traces a lot backward to supplier lots and forward to finished lots, customers and stock, with a quantity balance check. Drafts customer notices and places holds only after a person approves. |
| [AP three-way match agent](src/workflows/ap_three_way_match_agent.wf) | Reads a supplier invoice (typed in or attached), matches each line against the purchase order and receipts within tolerance, and auto-approves clean matches. Mismatches get a report, and an AP approver decides to release or reject the invoice. |
| [Planning measure expression copilot](src/workflows/planning_measure_expression_copilot.wf) | Writes planning calculation formulas from a plain-English request, fixes syntax errors, explains what an existing formula does, and checks that every measure it references actually exists. |

**Test suites published here:**

| Agent | Cases | Latest full run | Notes |
|---|---|---|---|
| Constraints analyzer | 32, including 9 prompt-injection guardrails and 9 empty-data resilience cases | 32 of 32 passed, each also graded 5/5 by an LLM judge ([results](test-results/supply_chain_planning_constraints_analyzer.md), Oct 15, 2026) | A [data coverage contract](docs/data-coverage-contract.md) defines exactly what it reads |
| Lot exposure assistant | 46 | 46 of 46 passed ([results](test-results/lot_trace_assistant.md)) | |
| AP three-way match agent | 30: matching outcomes, tolerance bands, invoice PDF intake, guardrails | 29 passed, 1 passed with a note ([results](test-results/ap_three_way_match_agent.md)) | Manual test plan from the marketplace submission |
| Planning measure expression co-pilot | 35: create, explain, fix, measure lookup, negative and edge cases | 35 of 35 passed ([results](test-results/planning_measure_expression_copilot.md)) | Manual test plan from the marketplace submission |

The constraints analyzer and lot exposure assistant use automated replay suites. The AP agent and the co-pilot were tested with manual test plans run in the AI Agent Studio console, each listing the prompt, the expected outcome and the result.

**How replay cases are scored.** Each case is scored in two stages. Deterministic checks come first: routing, refusals, required facts and forbidden content. Then an LLM judge grades the meaning of the answer against a rubric. A case passes only if both stages pass. The constraints analyzer also went through an independent arithmetic audit: 1,369 checks tracing every figure in its briefings back to source data, with 0 mismatches.

### In development

- [Integration error reporting agent](designs/integration-error-agent/DESIGN.md) — reads a nightly integration error table, compares it with the night before, matches each error to a known root cause and writes a plain-language summary. Errors it can't match are flagged for review instead of guessed at. The prototype's report logic runs locally (`designs/integration-error-agent/proto`).

## Limitations and what I'd change

- **You can't run these outside Oracle.** The agents execute only in Oracle Fusion AI Agent Studio, so running them needs a Fusion environment. The replay suites use recorded data so the logic can be checked without one, but they still run through Oracle's command-line tool.
- **The planning measure co-pilot is English-only.** Prompts and the reference document are in English, and measures are matched on their display name, which Oracle translates on localized environments.
- **Untested: measure names with special characters.** The test plan uses Oracle's seeded measure names, none of which contain an apostrophe or non-English characters. The co-pilot's three encode steps currently pass the name through unchanged, so the next test round should add a measure with an apostrophe in its name.
- **The reference material needs refreshing each release.** The co-pilot's formula reference reflects one Oracle release, and it should be updated with each quarterly update.
- **Two kinds of test evidence.** The AP agent and the co-pilot have manual test plans rather than automated replay suites, so their results can't be rerun from this repo.

## Layout

```
src/workflows/        agent workflows (.wf)
src/businessObjects/  custom data sources the agents call (.bo)
src/tools/            tools exposed to agents (.tool)
test/workflows/       replay test cases, one folder per agent
test/console-evidence/ transcripts from manual multi-turn testing
test-results/         latest suite results per agent
docs/                 data coverage contract and release notes
designs/              designs and prototypes not yet built as workflows
```

## Running the tests

The tests run with Oracle's AI Studio command-line tool, which isn't included here. It comes from [oracle/fusion-ai-studio](https://github.com/oracle/fusion-ai-studio). With it installed in `.agents/skills/aistudio`:

```
npm run test:workflows:local
```

## Notes

- Host names, people and plan data from the systems these were built on have been replaced with placeholders. Business-object sample data comes from Oracle's public demo data set.
- The test results are exports from the test runs, with local file paths removed.

## License

This repository has no open-source license. It was built as part of client and employer work and is shared so reviewers can read and evaluate it. All rights reserved.
