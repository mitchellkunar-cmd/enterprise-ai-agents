# Data Coverage Contract
## Supply Chain Planning Constraints Analyzer

| | |
|---|---|
| Workflow code | `SUPPLY_CHAIN_PLANNING_CONSTRAINTS_ANALYZER` |
| Workflow version | Draft v87686700 (definition hash `f0179a998e9e313f`) |
| Business object | `ORA_SCM_SUPPLYCHAI_SUPPLYPLANCONSTRAINTSWEEP` |
| Contract version | 2.0 |
| Issued | 2026-10-10 |
| Supersedes | Contract 1.0 (2026-09-24, workflow version 85344442), kept as `data-coverage-contract-v1.0.md` |
| Addresses | Oracle finding F-02 (large-data coverage and limitation disclosure) |

This contract states, for the workflow version above, how many rows each source collection can return,
how many of them the analysis covers, and what the agent tells the planner when coverage is partial.
Contract 1.0 said no collection had a processing cap and that every returned row was analyzed. That
is not true of this version, and 1.0 should not be relied on.

---

## 1. Source collections

Every collection is requested with `totalResults=true`, so the plan-level row count is known
independently of how many rows a query returned. The shortfall is therefore an exact number.

| # | Collection | BO function | Source `limit` | Ordering |
|---|---|---|---|---|
| 1 | ItemExceptions | `GetItemExceptions` | 500 | source order |
| 2 | ResourceExceptions | `GetResourceExceptions` | 500 | source order |
| 3 | SupplierExceptions | `GetSupplierExceptions` | 500 | source order |
| 4 | SupplyExceptions | `GetSupplyExceptions` | 1,000 | source order |
| 5a | DemandExceptions, head | `GetDemandExceptions` | 2,000 | `DaysLate:desc` |
| 5b | DemandExceptions, every row | `GetDemandExceptionsPage` | 1,000 per page, all pages | total order on 20 columns (resource, work center, organization, item first) |
| 6 | AtRiskDemands | `GetAtRiskDemands` | 4,000 | `OrderValue:desc`, then 17 further columns (total order) |
| 7 | Critical path of late demands | `GetLateDemandCriticalPathAll` | 1,000 | source order |
| 8 | Resources (bottleneck flags) | `GetBottleneckResources` | 500 | source order |
| 9 | ResourceAvailabilityRecommendations | `GetResourceCapacityRecommendations` | 1,000 | source order |
| 10 | SupplierCapacityRecommendations | `GetSupplierCapacityRecommendations` | 1,000 | source order |
| 11 | Plan name resolution, plan settings | `ListSupplyPlans`, `GetPlanSettings` | 100 / n.a. | source order |

**The demand exception collection is read in full.** The head fetch (5a) returns the 2,000 most-late rows and
is used only for the illustrative example orders and customers. Every row of the collection is then read
by `DEMAND_PAGES_LOOP`: `MAKE_DEMAND_PAGES` plans one offset per 1,000-row page from the plan total, each page is
fetched (5b) and summarised in its own code node, and `AGGREGATE_DEMAND_EXCEPTIONS` merges the page summaries.
A page that fails is counted, and the coverage record then reports rows retrieved against the plan total. The
sort is a total order so that offset paging returns every row exactly once; an item whose rows run across a
page boundary is counted once. Pages are capped at 250 per run (250,000 rows); a plan beyond that is
disclosed as truncated at source.

Earlier versions read this collection up to 2,000 rows. On a plan with more rows (BKUP FE Supply Plan2 holds
49,058) resource attribution and the lead-time counts rested on that slice, and the ranking changed when the
whole collection was read.

## 2. Processing limits

The platform allows about 100,000 executed statements per code node. Four limits follow from it. Each is stated in
the Data Coverage section with its counts when it applies, and a ranking that rests on one is labelled partial.

| Limit | Where | Value |
|---|---|---|
| Resource and supplier records analyzed in full | `PREFILTER_CONSTRAINT_ROWS` (`KEEP`) | 20 each. In a plan that enforces capacity on bottleneck resources only, bottleneck resources come first, then at-risk value |
| Value attributed to findings from the highest-value at-risk rows | `AGGREGATE_AT_RISK_DEMANDS` (`MAP_LIMIT`) | 1,200 rows. Every row is in the plan total |
| Findings shown | `CONSOLIDATE_CONSTRAINTS` (`RANKED_OUTPUT_LIMIT`) | 12. All candidates are scored; the number not listed is stated |
| Defensive row valve | `CONSOLIDATE_CONSTRAINTS`, `ENRICH_CONSTRAINT_CONTEXT` (`GLOBAL_ROW_CAP`) | 1,000. Reachable only by a collection whose query limit exceeds 1,000 and that the valve guards (none) |

The at-risk rows and the paged demand rows are read in a fixed total order, so the same plan gives the same
rows at every cutoff and the same attributed amounts on every run.

## 3. Disclosure wording

Analysis limits and source truncation are separate conditions, disclosed separately. The wording below is the
text the agent produced on live runs (BKUP FE Supply Plan2, run `v3-final12-live`).

**3.1 Analysis limit** (the resource processing limit):

> Analysis limit: resourceExceptions: the 20 highest-priority of 86 resources with exceptions were analyzed (bottleneck resources first, because this plan enforces capacity on bottleneck resources only, then by at-risk value; 20 of the 21 bottleneck-flagged resources with exceptions were analyzed, so 1 bottleneck-flagged resource is not among them), every row of each, 103 of 486 rows. The ranking was computed over that partial view, so a more severe constraint may exist in the rows not analyzed.

**3.2 Attribution limit:**

> Attribution limit: at-risk value is attributed to findings from the 1,200 highest-value of 2,370 at-risk demand rows. Every row is in the plan total, but the smaller rows are not attributed to any finding, so the attributed figures are slightly understated.

**3.3 Ranking limit:**

> Ranking limit: 35 records carry a finding in the retrieved data. All were scored, and the 12 highest-ranked are shown; the other 23 are not listed.

**3.4 Business impact coverage:**

> Business impact coverage: the at-risk demand value is summed over all 2,370 at-risk demand rows in this plan, so it is the plan total.

When the aggregate is incomplete the agent states the covered row count against the plan total and says the
figure understates true exposure.

**3.5 Source truncation** (a collection returned fewer rows than the plan holds; `totalResults` known):

> Source truncation: the {collection} collection holds {total} rows in this plan and the query returned {returned}, so {total - returned} rows were never retrieved and are not reflected anywhere in this analysis.

If `totalResults` is not available the agent says the collection hit the source query limit and that the plan
may hold rows that were never retrieved.

**3.6 Nothing limited:**

> Analysis coverage: every row returned by every constraint collection was analyzed. The ranking was computed over the complete retrieved dataset, with no internal row limit.

The agent never asserts the absence of a condition on the basis of a truncated or empty collection. Where nothing
was returned it says no rows were returned.

## 4. Verification

| Check | Result |
|---|---|
| Replay suite (32 scenarios), judged | 32 of 32 passed (run `v3-final11`) |
| Live scenarios (6 plans), judged | 6 of 6 passed (run `v3-final12-live`) |
| Independent arithmetic audit on the saved workflow, demand pages simulated | 2,416 checks across 25 fixtures, 0 mismatches |
| Paged read equals the single-pass aggregation | Identical at page sizes 3 to 2,000, pages in any order; a planted boundary error is detected (`.debug/page/harness.js`) |
| Full read of BKUP FE Supply Plan2 | 49,058 of 49,058 rows, 50 pages, 0 failed |
| Repeat runs | Identical results on 5 consecutive runs (aggregate checksum) |

All runs used the same workflow definition (hash `f0179a998e9e313f`); the Draft version number differs
between runs only because of diagnostic saves.
