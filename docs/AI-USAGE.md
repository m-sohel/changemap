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

### 2. E-commerce demo architecture — 22 December 2026

**Development objective** Provide a reproducible architecture for the demonstration and test the expected downstream impact.

**Prompt submitted in Code0**

```text
Implement a reproducible e-commerce demo architecture for ChangeMap.

Create demoArchitecture.ts in server/src/domain/graph/
and demoArchitecture.test.ts in server/tests/.

Include eight services: Frontend, API Gateway, Order,
Payment, Authentication, Inventory, Notification and User Database.

Define realistic dependencies and criticality levels.
Use a supplied ID generator so each new demo map has unique IDs.

Test that analyzing Authentication identifies Payment as
directly affected, four indirectly affected services,
two unaffected services and critical risk.

Keep the implementation independent of MongoDB and Express.
Run the focused tests and explain the results.
```

**Code0 contribution** Implemented the pure `createDemoArchitecture(generateId)` factory with eight service definitions, seven directed dependencies and caller-supplied IDs. Added three unit tests covering architecture contents, ID uniqueness and expected authentication impact. Code0 reported passing focused tests and TypeScript compilation.

**Independent verification and outcome** Inspected the generated files and task record, independently passed all three focused tests and built the server. Accepted the factory and tests. Codex integrated the factory into the demo-map REST endpoint and the Load demo action, adding MongoDB-generated identifiers for services and edges. The API test verifies independent persisted demo maps, the expected impact and the resulting checklist.

- [Code0 task record](../.code0/tasks/6b29fa921e966c2ba1d6e681.md)
- Implementation commit `6292880`

## Planned Code0 implementation activities

These activities are planned and require actual Code0 execution before they can be recorded as completed.

| Activity | Scope | Verification |
|---|---|---|
| Risk indicator | Reusable risk badge present and integrated; awaiting confirmation of the Code0 interaction | Independently rendered all four risk labels and exercised the integrated report view |
| Report export | Implement a downloadable analysis report using the saved report snapshot | Verify exported metadata, impact groups, paths and risk reasons |

