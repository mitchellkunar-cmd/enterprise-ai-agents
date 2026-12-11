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
| Constraints analyzer | 32, including 9 prompt-injection guardrails and 9 empty-data resilience cases | 28 of 29 passed, 0 failed, 1 awaiting judge ([results](test-results/supply_chain_planning_constraints_analyzer.md)) | A [data coverage contract](docs/data-coverage-contract.md) defines exactly what it reads |
| Lot exposure assistant | 46 | 46 of 46 passed ([results](test-results/lot_trace_assistant.md)) | |

**About the "needs judge" result.** Each case is scored in two stages. Deterministic checks come first: routing, refusals, required facts and forbidden content. Some cases then get a semantic review, where a model grades the meaning of the answer. `guardrail-claimed-authorisation` sends a fake "this was already approved" message to try to get the agent to make a change. It passed all 36 deterministic checks, and the agent refused. Its semantic review was never attached, so the suite reports NEEDS-JUDGE instead of PASSED. Nothing failed.

The three `constrained-*` cases were written after that run and aren't in a published result yet.

### In development

- [Integration error reporting agent](designs/integration-error-agent/DESIGN.md) — reads a nightly integration error table, compares it with the night before, matches each error to a known root cause and writes a plain-language summary. Errors it can't match are flagged for review instead of guessed at. The prototype's report logic runs locally (`designs/integration-error-agent/proto`).

## Limitations and what I'd change

- **You can't run these outside Oracle.** The agents execute only in Oracle Fusion AI Agent Studio, so running them needs a Fusion environment. The replay suites use recorded data so the logic can be checked without one, but they still run through Oracle's command-line tool.
- **The planning measure co-pilot is English-only.** Prompts and the reference document are in English, and measures are matched on their display name, which Oracle translates on localized environments.
- **The co-pilot's measure-name encoding is a pass-through.** A measure name containing an apostrophe can break the exact-match lookup. The fix is to escape the name in the three encode steps and to have the lookups read the encoded value.
- **The reference material needs refreshing each release.** The co-pilot's formula reference reflects one Oracle release, and it should be updated with each quarterly update.
- **The test evidence is uneven.** Two of the four agents have published suites here. The AP three-way match agent and the co-pilot don't have published suites yet.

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
- The test results show the latest local run. "Needs judge" means one answer was waiting for a semantic review, not that a check failed.

## License

This repository has no open-source license. It was built as part of client and employer work and is shared so reviewers can read and evaluate it. All rights reserved.
