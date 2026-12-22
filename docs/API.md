# REST API

Base URL during development is `http://localhost:4000/api`. The Vite client can use relative `/api` URLs.

Successful requests return `{ "success": true, "data": ... }`. Health returns a status and database connection state. Errors use `{ "success": false, "error": { "code": "...", "message": "..." } }`; invalid Zod requests also include validation details.

## Endpoints

| Method | Path | Request body / query | Response data |
|---|---|---|---|
| GET | `/health` | | Health status |
| GET | `/maps` | | Map summaries with service and dependency counts |
| POST | `/maps` | `name`, optional `description` | New map (201) |
| POST | `/maps/demo` | | New independent e-commerce demo map (201) |
| GET | `/maps/:mapId` | | Full map |
| PATCH | `/maps/:mapId` | `revision`, `name` and/or `description` | Updated map |
| DELETE | `/maps/:mapId` | `revision` | Deleted map ID |
| POST | `/maps/:mapId/services` | `revision`, `name`, `identifier`, `type`, `criticality`, optional `description`, `position` | Updated map (201) |
| PATCH | `/maps/:mapId/services/:serviceId` | `revision`, one or more service fields | Updated map |
| DELETE | `/maps/:mapId/services/:serviceId` | `revision` | Updated map |
| POST | `/maps/:mapId/dependencies` | `revision`, `sourceServiceId`, `targetServiceId` | Updated map (201) |
| DELETE | `/maps/:mapId/dependencies/:dependencyId` | `revision` | Updated map |
| POST | `/maps/:mapId/analyses` | `revision`, `targetServiceId`, `changeType`, optional `description` | Saved report (201) |
| GET | `/maps/:mapId/analyses` | optional `limit` (1–100, default 50), `offset` (default 0) | `{ items, total, limit, offset }` |
| GET | `/analyses/:analysisId` | | Saved report |

IDs are 24-character MongoDB ObjectId strings. Service identifiers are unique within a map and normalized to lowercase hyphenated slugs. Service types are `frontend`, `backend`, `database`, `gateway`, `queue`, `external`, `cache`. Criticality values are `low`, `medium`, `high`, `critical`. Change types are `feature-update`, `bug-fix`, `breaking-change`, `configuration-change`, `dependency-upgrade`, `service-failure`, and `other`.

## Revision semantics

Maps start at revision 0. Every successful mutation increments the revision once. Provide the latest revision with each mutation or analysis request. A stale revision returns 409 with `REVISION_CONFLICT`. Fetch the current map before retrying. Service deletion and dependency cleanup occur atomically in the map document.

## Reports

Reports contain `id`, `mapId`, `mapName`, `mapRevision`, `changeType`, `description`, `createdAt`, `targetService`, `directlyAffected`, `indirectlyAffected`, `unaffected`, `riskLevel`, `riskReasons`, and `verificationChecklist`. Each affected service has a `distance` and a `dependencyPath` containing IDs and names in dependency order from the affected service to the target. The verification checklist is derived from the stored report snapshot and includes a target, direct integration and indirect end-to-end check for each involved service.

History remains available by map ID and report ID after deletion of the original map.

## Status codes

| Status | Meaning |
|---|---|
| 200 | Successful retrieval, edit or deletion |
| 201 | Resource created |
| 400 | Validation or malformed request |
| 404 | Missing resource |
| 409 | Duplicate service identifier, dependency or conflicting revision |
| 413 | Request body too large |
| 500 | Unexpected error |
| 503 | Database unavailable |
