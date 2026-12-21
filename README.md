# ChangeMap

Service dependency and change impact analyzer built with React, Express, Node.js and MongoDB.

## Local development

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev:local
```

The local command starts a real MongoDB process with a persistent development data directory in `server/.mongodb`. The first run downloads the MongoDB binary. Visit http://localhost:5173.

To use an existing MongoDB server, copy `server/.env.example` to `server/.env`, configure `MONGODB_URI`, and run `npm run dev`. Vite proxies API requests to port 4000.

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

See [architecture decisions](docs/ARCHITECTURE.md) and [Code0 usage](docs/AI-USAGE.md).

