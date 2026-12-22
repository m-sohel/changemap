# ChangeMap

Service dependency and change impact analyzer built with React, Express, Node.js and MongoDB.

## Problem and solution

Changes to shared services can affect downstream components through several layers of dependencies. ChangeMap lets developers model an architecture, select a proposed change and identify the services that may need verification. Each result includes the dependency distance, explanation path, risk reasons and suggested tests.

## Features

- Create architecture maps and register services with type and criticality.
- Load a ready-to-analyze e-commerce architecture with eight services and seven dependencies.
- Connect services using directed dependencies, inspect connections, and arrange nodes on an interactive graph.
- Analyze potential downstream impact with cycle-safe traversal, shortest dependency paths, and documented risk rules.
- Generate an actionable verification checklist for the target service and affected dependents.
- Browse saved analysis reports and compare results across map revisions.
- Download current and historical analysis results as readable Markdown reports.

## Technology stack

| Layer | Technology |
|---|---|
| Client | React, TypeScript, Vite, Tailwind CSS, React Flow |
| Server | Node.js, Express, TypeScript, Zod |
| Database | MongoDB and Mongoose |
| Testing | Vitest, Supertest, isolated MongoDB instances |
| Quality and CI | ESLint, Prettier, GitHub Actions |

## Demo walkthrough

1. Open ChangeMap and choose **Load demo** to create an independent e-commerce architecture.
2. Select **Authentication** and choose **Analyze service**.
3. Select a breaking change and run the analysis.
4. Inspect the graph highlights, risk reasons, shortest paths and verification checklist.
5. Open **Analysis history** to revisit the saved report or choose **Download report** to export it as Markdown.

For the demo, Authentication has one direct dependent (Payment), four indirect dependents (Order, Notification, API Gateway and Frontend), and two unaffected services (Inventory and User Database). Its estimated risk is critical.

## Screenshots

![Architecture workspace with the e-commerce demo](docs/screenshots/dependency-graph.png)

![Impact analysis with highlighted dependency paths](docs/screenshots/impact-analysis.png)

Additional views: [architecture maps](docs/screenshots/architecture-maps.png), [analysis history](docs/screenshots/analysis-history.png), and [verification checklist](docs/screenshots/verification-checklist.png).

## Local development

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev:local
```

The local command starts a real MongoDB process with a persistent development data directory in `server/.mongodb`. The first run downloads the MongoDB binary. Visit http://localhost:5173.

To use an existing MongoDB server or Atlas cluster, copy `server/.env.example` to `server/.env`, configure `MONGODB_URI` and set `MONGODB_DB_NAME=changemap`. The database name is explicitly passed to Mongoose, so multiple projects can share a cluster using separate databases. Ensure the database user can read and write `changemap`. Run `npm run dev` from the repository root. Vite proxies API requests to port 4000. MongoDB creates the application collections when they are first used.

## Verification

```sh
npm run lint
npm run format:check
npm test
npm run build
```

The health endpoint at `GET /api/health` returns 200 when MongoDB responds, or 503 otherwise.

## Architecture

The client uses Vite, React and Tailwind. The Express API connects to MongoDB through Mongoose. The graph analysis engine lives in an independent server domain module and uses breadth-first traversal of reverse dependencies to find affected services, their shortest explanation paths and deterministic risk levels.

```mermaid
flowchart LR
  Client[React workspace] --> API[Express REST API]
  API --> Services[Business services]
  Services --> Graph[Pure graph analysis engine]
  Services --> Mongo[(MongoDB maps and reports)]
```

An edge from A to B means that A depends on B. The engine follows incoming edges from the selected target. A breadth-first search records the shortest dependency distance and predecessor for each visited service, with cycle-safe traversal. Graph construction and traversal take O(V + E) time and space, plus the cost of returning all paths.

The MongoDB map embeds services and dependencies. Revision checks protect concurrent edits, and saved analysis reports contain snapshots of the graph's relevant service metadata and explanation paths.

## Code0 development experience

Code0 was used during development to implement the verification checklist, demo graph, accessible risk indicator and Markdown report formatter. The [AI usage log](docs/AI-USAGE.md) documents the prompts, implementation commits, available task records and independently verified results.

## Known limitations and future work

- Impact predictions depend on the accuracy of manually registered dependencies.
- Risk classification uses documented deterministic rules and change type provides descriptive context.
- Maps support up to 100 services and 1,000 dependencies.
- The MVP is designed for a trusted local or private workspace. Authentication, cloud discovery and live monitoring are future features.

See [architecture decisions](docs/ARCHITECTURE.md), [API reference](docs/API.md), [testing](docs/TESTING.md) and [Code0 usage](docs/AI-USAGE.md).

