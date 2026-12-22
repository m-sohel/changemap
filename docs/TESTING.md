# Testing

## Automated checks

Run the following from the repository root.

```sh
npm run lint
npm run format:check
npm test
npm run build
```

The Vitest suite uses isolated MongoDB instances for API tests. It covers dependency traversal, cycle safety, shortest paths, risk rules, request validation, concurrent graph edits, service deletion and immutable reports. GitHub Actions runs the same automated checks on pushes and pull requests.

## Browser verification

On 21 December 2026, a headless Chromium browser was used to exercise the live React client and Express API against the local MongoDB instance.

| Workflow | Result |
|---|---|
| Create map and register three services | Passed |
| Connect checkout to payment and payment to authentication | Passed |
| Run authentication change analysis | Passed, one direct and one indirect impact |
| Inspect both explanation paths and critical risk | Passed |
| Fit all graph nodes into the visible canvas | Passed |
| Open saved analysis history and inspect the report | Passed |
| Select and edit a service after viewing a report | Passed |
| Remove a dependency, service and architecture map using the UI | Passed |
| Workspace at a 390px mobile viewport | Passed, no horizontal page overflow |
| Browser runtime error check | Passed, zero page errors |

Temporary maps and reports used during verification were removed from the development database.

## Final demonstration verification

On 22 December 2026, the complete eight-service demo ran in Chromium against the MongoDB Atlas `changemap` database. The application created an independent demo map with seven dependencies, ran an Authentication analysis and retrieved the saved report.

| Check | Result |
|---|---|
| Atlas connection and application health endpoint | Passed |
| Load demo creates eight services and seven dependencies | Passed |
| Authentication impact classifications | Passed, 1 direct, 4 indirect, 2 unaffected |
| Critical risk and visible graph highlights | Passed |
| Rendered risk indicators for low, medium, high and critical | Passed |
| Verification checklist for target and five dependents | Passed, 6 steps |
| Saved report accessible through history | Passed |
| Browser runtime errors | Passed, zero page errors |
| Full automated suite after demo integration | Passed, 40 tests |
| Download current and historical reports as Markdown | Passed, both downloaded files checked for report contents |
| Final automated suite with report export | Passed, 42 tests across eight files |
| Final lint, format and production build | Passed |

The demonstration map and report are available in the development database. The temporary export-test report was removed after verification. The README links to screenshots captured from the verified browser workflow.
