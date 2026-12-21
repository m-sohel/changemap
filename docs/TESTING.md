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
