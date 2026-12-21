# AI-assisted development

## Code0 setup

- VS Code extension: `frigga.code0`
- [Official setup guide](https://www.frigga.cloud/docs/code0/install-and-connect)

Code0 extension installation has been verified. The developer confirmed successful account sign-in on 21 December 2026 and executed the first implementation prompt using the Code0 workspace for `m-sohel/changemap`. The interaction is recorded below.

The project foundation, graph analysis engine, REST backend and initial frontend workflows were implemented with Codex.

## Interaction log

### 1. Verification checklist generator — 21 December 2026

**Development objective** Generate actionable verification steps from a completed impact analysis.

**Prompt submitted in Code0**

```text
Implement a verification checklist generator for ChangeMap.

Create verificationChecklist.ts in server/src/domain/graph/
and verificationChecklist.test.ts in server/tests/.

Use the existing ImpactReport type to generate actionable
verification steps for the target service, directly affected
services and indirectly affected services.

Keep the function pure and type-safe. Cover isolated services,
direct dependencies and indirect dependencies with Vitest.

Run the focused tests and explain the implementation.
```

**Code0 contribution** Implemented `generateVerificationChecklist` with typed target, direct integration and indirect end-to-end steps. Indirect steps include the original dependency path. Code0 added two focused tests covering isolated and chained services and reported passing tests and TypeScript compilation.

**Independent verification and outcome** Inspected the generated source and task record, reran both focused tests successfully, and built the server. Accepted the generator and tests. Codex integrated the checklist into the API response and both current and historical report views, deriving the items from the immutable analysis snapshot. API integration tests verify the generated checklist and historical report consistency.

- [Code0 task record](../.code0/tasks/6b2928761e966c2ba1d6a7ce.md)
- Implementation commit `7050f82`

## Planned Code0 implementation activities

These activities are planned and require actual Code0 execution before they can be recorded as completed.

| Activity | Scope | Verification |
|---|---|---|
| Sample architecture | Implement a reproducible demo map with the e-commerce services and dependencies | Verify map contents and expected auth-service impact |
| Risk indicator | Implement an accessible reusable risk badge for the analysis UI | Inspect all four visible risk labels and verify integration with reports |
| Report export | Implement a downloadable analysis report using the saved report snapshot | Verify exported metadata, impact groups, paths and risk reasons |

