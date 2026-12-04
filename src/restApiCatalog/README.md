# Supply Chain Planning REST API Catalog

Confirmed real, accessible Oracle Fusion Cloud SCM REST resources for user `SCM_IMPL`
on `your-pod.fa.example.oraclecloud.com`, version `11.13.18.05`.

## How this was built

1. Authenticated as `SCM_IMPL` (Basic Auth, dev-mode) against the connected pod.
2. Called the whole-catalog `describe` endpoint (`/fscmRestApi/resources/11.13.18.05/describe`).
   This turned out to be **misleading**: the resource names it appeared to reference
   (`supplyPlans`, `planMessages`, `utilizationMeters`, etc.) were nested inside a
   `dataSecurities.children` metadata block — a security-policy reference list covering
   resources across all Oracle modules, **not** proof of actual access. That whole-catalog
   response also omitted well-known real resources (e.g. `items`), confirming it isn't a
   reliable access list.
3. Verified each candidate resource for real by calling **its own** `/describe` endpoint
   directly (e.g. `/fscmRestApi/resources/11.13.18.05/supplyPlans/describe`). All 8 top-level
   resources below returned `200 OK` with real field/schema data — this is the actual proof
   of access, not the whole-catalog dump.
4. Extracted every attribute (`name`, `type`, `precision`, `mandatory`, `updatable`,
   `queryable`, `description`) per resource into
   [supply-chain-planning-rest-catalog.json](supply-chain-planning-rest-catalog.json).

## Confirmed-accessible resources

### Top-level

| Resource | Path | Fields |
|---|---|---|
| `supplyPlans` | `/fscmRestApi/resources/11.13.18.05/supplyPlans` | 87 |
| `supplyChainPlans` | `/fscmRestApi/resources/11.13.18.05/supplyChainPlans` | 34 |
| `demandPlans` | `/fscmRestApi/resources/11.13.18.05/demandPlans` | 50 |
| `plans` | `/fscmRestApi/resources/11.13.18.05/plans` | 60 |
| `planInputs` | `/fscmRestApi/resources/11.13.18.05/planInputs` | 2 |
| `planMessages` | `/fscmRestApi/resources/11.13.18.05/planMessages` | 23 |
| `utilizationMeters` | `/fscmRestApi/resources/11.13.18.05/utilizationMeters` | 47 |
| `exceptionSets` | `/fscmRestApi/resources/11.13.18.05/exceptionSets` | 8 |

### Child resources of `supplyPlans/{id}/child/...`

| Resource | Fields | Relevance |
|---|---|---|
| `SupplyExceptions` | 101 | **Exceptions** — order-based exceptions for supplies |
| `DemandExceptions` | 100 | **Exceptions** — order-based exceptions for demands |
| `ItemExceptions` | 31 | **Exceptions** — item-level exceptions |
| `ResourceExceptions` | 25 | **Exceptions** — resource-level exceptions |
| `SupplierExceptions` | 32 | **Exceptions** — supplier-level exceptions |
| `ResourceAvailabilityRecommendations` | 23 | **Resource capacity** — recommended resource availability changes |
| `ResourceRequirements` | 74 | **Resource capacity** — resource load/requirement detail |
| `Resources` | 44 | **Resource capacity** — resource master/capacity data for the plan |
| `SupplierCapacityRecommendations` | 27 | **Resource capacity** — supplier capacity recommendations |
| `PlanningDemands` | 179 | **Supply/demand detail** — demand pivot rows |
| `PlanningSupplies` | 255 | **Supply/demand detail** — supply pivot rows |
| `ChangedDemands` | 129 | Supply/demand detail — demand deltas |
| `ChangedSupplies` | 117 | Supply/demand detail — supply deltas |
| `AtRiskDemands` | 70 | Supply/demand detail — at-risk demand lines |
| `AnalyzingLateDemands` | 45 | Supply/demand detail — late demand analysis |

### Child resources of `supplyChainPlans/{id}/child/...`

| Resource | Fields | Relevance |
|---|---|---|
| `MeasureBasedExceptions` | 107 | **Exceptions** — measure-driven exceptions at the plan level |
| `PlanningTables` | 5 | Plan-level planning table metadata |

## Mapping to this project's placeholder Business Objects

Our three placeholder BOs (`src/businessObjects/ora_scm_supplychai_*.bo`) currently use
guessed `HCM_SEARCH` resource paths that do not exist on this pod. The real replacements,
now confirmed accessible, are:

- `ORA_SCM_SUPPLYCHAI_PLANNINGEXCEPTIONS` → `supplyPlans/{id}/child/SupplyExceptions`
  (or `DemandExceptions` / `ItemExceptions` / `ResourceExceptions` / `SupplierExceptions`
  / `MeasureBasedExceptions` depending on which exception category the planner needs)
- `ORA_SCM_SUPPLYCHAI_RESOURCECAPACITYUTILIZATION` → `supplyPlans/{id}/child/ResourceRequirements`
  or `supplyPlans/{id}/child/Resources` (both carry capacity/load fields; `utilizationMeters`
  is a separate top-level candidate worth comparing)
- `ORA_SCM_SUPPLYCHAI_SUPPLYDEMANDDETAILS` → `supplyPlans/{id}/child/PlanningDemands` and
  `supplyPlans/{id}/child/PlanningSupplies`

These are child resources of `supplyPlans` (they require a parent plan `PlanId`), which
matches how the workflow already scopes calls by `planName`/plan.

## Not yet done

I have **not** converted the placeholder BOs to these real resources yet — that's a
separate follow-up step (rebuilding each `.bo` as `ADF_BC` against the correct child
resource path and picking the right field set for the workflow's `outputSpecification`).
This catalog is the evidence base for making those decisions.
