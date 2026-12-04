# Local prototype — Integration Error Reporting Agent

Proves the agent's analysis and report logic before anything is built in AI Studio.
Nothing here touches a pod.

## Run

```
node run_local.js                 # Nov 16 vs Nov 13 (defaults)
```

Outputs in `out/`: `report_<date>.html` (email report), `panel.md` (side-panel summary),
`facts.json` (every computed figure), `llm_input.json` (what the LLM node would receive).

## Files

| File | Becomes in AI Studio |
|---|---|
| `agent_core.js` → `normalize`, `classify`, `buildFacts`, `groundingCheck`, `renderReportHtml`, `renderPanel`, `fallbackNarrative` | One CODE node each |
| `buildLlmInput` | Input to the LLM narrative node (Basic model) |
| `knowledge/register.json` | the customer root-cause register (static config in the workflow) |
| `sim/label_map.json` | Data set → Integration Data 1–10 labels |
| `sim/error_table.json`, `sim/process_totals.json` | **Simulated** stand-ins for the JDE error table and process totals |
| `build_sim_table.py` | Builds the simulation from the real Nov 13/16 collection logs |
| `run_local.js` | Stands in for the workflow wiring and the fetch nodes |

## Validation against the delivered Nov 16 report

| Figure | Report | Prototype |
|---|---|---|
| Considered / rejected / load rate | 1,215,652 / 39,444 / 96.8% | same |
| Nov 13 rejected / load rate | 26,800 / 97.8% | same |
| Rejected excluding the new failure | 26,828 | 26,828 |
| New: work order operation resources, ORA-08176 | 12,616 | 12,616, error detected |
| 1 Zero availability | 11,397 | 11,397 |
| 2 Routing resources | about 10,660 | 10,660 |
| 3 Items missing | about 2,370 | about 2,140 (*) |
| 4 Sourcing blank rule | about 1,940 | about 2,170 (*) |
| 5 Customers | about 155 | 156 |
| 6 Suppliers | about 115 | 117 |
| 7 Component demands | 118 | 118 |
| 8 Customer Parent | 52 (up from 22) | 52 (up from 22) |
| 9 Minor | about 20 | 17 |
| Recommended order of work | 8-step list | same order |

(*) Simulation artifact: the sourcing assignments log prints only 1,000 of 2,301 rejections,
so the 3-vs-4 split is scaled from that sample (the report used the source file). The real
error table holds every row, so this goes away. For the same reason, per-value counts from
capped logs are shown as names/shares only.

Edge cases checked: an unknown message is listed under "Not yet diagnosed" (never explained);
reversed comparison works; grounding check catches invented numbers.

## Not covered locally

- The LLM narrative itself (Basic model runs only on the pod); the templated fallback is used.
- Chat follow-up routing (cause/item/org/process cards).
- Real JDE fetch, paging/aggregation, and the process-totals source (open decisions in ../DESIGN.md).
