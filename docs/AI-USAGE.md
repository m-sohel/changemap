# AI-assisted development

## Code0 setup

- VS Code extension: `frigga.code0`
- [Official setup guide](https://www.frigga.cloud/docs/code0/install-and-connect)

Code0 extension installation has been verified. The developer confirmed successful account sign-in on 21 December 2026 and completed four development activities using the Code0 workspace for `m-sohel/changemap`. The interactions are recorded below.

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

### 3. Accessible risk indicator — 22 December 2026

**Development objective** Give analysis risk its own reusable visual indicator with a visible label and consistent styling across reports and history.

**Prompt submitted in Code0**

```text
Create client/src/features/analysis/RiskBadge.tsx only. Export
RiskBadge({level}: {level: Criticality}) using the existing
Criticality type and formatLabel from client/src/api/types.ts.
Render a compact, accessible visible risk label for low,
medium, high and critical, with a colored indicator. Reuse the
existing status-badge, badge-{level}, critical-dot, and
critical-{level} CSS classes. Distinguish risk from service
criticality with an accessible label. Run the client TypeScript
build and explain the result. Do not edit other files.
```

**Code0 contribution** Added the requested `RiskBadge` component with visible risk text, level-specific badge and indicator classes, and an accessible risk-level label. Code0 reported successful TypeScript compilation and Vite production build. The developer confirmed this interaction; Code0 produced the component directly in the workspace.

**Independent verification and outcome** Inspected the component and independently rendered all four risk levels, checking their labels and CSS classes. Accepted the component. Codex integrated it into current analysis and saved history views, verified the browser demonstration and ran the full lint, formatting, test and build checks successfully. The integrated critical-risk indicator appears in the README screenshots.

- Implementation commit `e9f51a6`
- Integration commit `16f83a2`

### 4. Markdown analysis report export — 22 December 2026

**Development objective** Produce a portable, readable report containing the analysis results and recommended verification steps.

**Prompt submitted in Code0**

```text
Implement createAnalysisMarkdown(report: AnalysisReport): string
in client/src/features/analysis/exportReport.ts.

Include map metadata, risk reasons, affected services,
dependency paths, unaffected services and the verification
checklist.

Handle empty impact groups and add Vitest tests in
server/tests/reportExport.test.ts. Run the focused tests.
```

**Code0 contribution** Implemented the pure `createAnalysisMarkdown` formatter and two focused Vitest tests. The output includes map and analysis metadata, target service, risk level and reasons, direct and indirect impact paths, unaffected services and verification steps. Empty groups, reasons and checklist sections render as `None`. Code0 reported both tests passing, as confirmed by the developer.

**Independent verification and outcome** Reviewed the implementation and independently ran both focused tests successfully. Accepted the formatter and tests. Codex integrated the browser download action into the shared report view so current and historical reports can be downloaded as `.md` files. Chromium downloaded both report variants, and the exported files were checked for risk, metadata, dependency paths and the verification checklist. The full 42-test suite and production build also passed.

- Implementation commit `62a7db3`

