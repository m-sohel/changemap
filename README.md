# ChangeMap

Service dependency and change impact analyzer built with React, Express, Node.js and MongoDB.

## Features

- Create architecture maps and register services with type and criticality.
- Connect services using directed dependencies, inspect connections, and arrange nodes on an interactive graph.
- Analyze potential downstream impact with cycle-safe traversal, shortest dependency paths, and documented risk rules.
- Generate an actionable verification checklist for the target service and affected dependents.
- Browse saved analysis reports and compare results across map revisions.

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

See [architecture decisions](docs/ARCHITECTURE.md), [API reference](docs/API.md), [testing](docs/TESTING.md) and [Code0 usage](docs/AI-USAGE.md).

