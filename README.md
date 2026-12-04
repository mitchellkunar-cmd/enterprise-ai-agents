# Enterprise AI Agents

Production-style AI agents for ERP and supply chain work, with the tests and design records behind them.

> **This is my current work.** These agents are built as source code with Claude Code and Oracle's AI Studio command-line tool, then tested with replay suites. My earlier agents, built in the web designer and exported as JSON, are in [aias-workflow-agents](https://github.com/mitchellkunar-cmd/aias-workflow-agents). The three-way match agent here replaces the version there.

The agents read and act on live business data, so the design follows a few rules:

- **The model decides less than you'd think.** Routing, paging, arithmetic and request building happen in deterministic code nodes. The LLM classifies the question and writes the answer, and it works only from data the workflow has already fetched.
- **Writes need a person.** Any action that changes data, such as placing a lot on hold or submitting an invoice load, goes through an approval step. Read-only agents refuse change requests.
- **Every path has a test.** Each branch has a replay test with recorded data, including empty results, multi-turn follow-ups, other languages and prompt-injection attempts.

The agents run on Oracle Fusion Cloud's AI Agent Studio. They're kept here as source files (`.wf` workflows, `.bo` business objects, `.tool` tools) and deployed with the Studio command-line tool.

## Agents

| Agent | What it does | Tests |
|---|---|---|
| [Supply chain planning constraints analyzer](src/workflows/supply_chain_planning_constraints_analyzer.wf) | Read-only. Explains why a supply plan is late or short by sweeping 10 constraint types (supplier capacity, resources, lead times and more) and reading every demand row in pages, about 49,000 rows on the test plan. | 32 replay cases, 9 of them prompt-injection guardrails. A [data coverage contract](docs/data-coverage-contract.md) defines exactly what it reads. |
| [Lot exposure assistant](src/workflows/lot_trace_assistant.wf) | Traces a lot backward to supplier lots and forward to finished lots, customers and stock, with a quantity balance check. Drafts customer notices and places holds only after a person approves. | 46 cases, all passing |
| [Claims numbering suite](src/workflows/claims_numbering_assistant.wf) | Four workflows that stop two invoice sources from issuing the same transaction numbers. They audit for duplicates, reserve the next number block, load invoice files and reconcile every reserved number. | 23 cases across the 4 workflows, all passing |
| [AP three-way match agent](src/workflows/ap_three_way_match_agent.wf) | Reads a supplier invoice (typed in or attached), matches each line against the purchase order and receipts within tolerance, and auto-approves clean matches. Mismatches get a report, and an AP approver decides to release or reject the invoice. | Not published yet |
| [Planning measure expression copilot](src/workflows/planning_measure_expression_copilot.wf) | Writes planning calculation formulas from a plain-English request, fixes syntax errors, explains what an existing formula does, and checks that every measure it references actually exists. | Not published yet |
| [Planning exceptions advisor](src/workflows/ter_planning_exceptions_advisor.wf) | Read-only. Answers questions about supply plan exceptions by turning the question into a fixed list of REST requests, so the model never builds a query itself. | Not published here: the test data came from a client system |

There is also one design in progress:

- [Integration error reporting agent](designs/integration-error-agent/DESIGN.md) — reads a nightly integration error table, compares it with the night before, matches each error to a known root cause and writes a plain-language summary. Errors it can't match are flagged for review instead of guessed at. The prototype's report logic runs locally (`designs/integration-error-agent/proto`).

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
