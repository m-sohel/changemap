# Architecture

ChangeMap is a modular monolith. The React client communicates with an Express API over HTTP. Mongoose persists architecture maps and analysis reports in MongoDB.

## Graph semantics

An edge A → B means that A depends on B. Impact analysis traverses reverse edges using breadth-first search, classifies services by shortest distance, and handles cycles with a visited set. The engine is independent of both HTTP and MongoDB.

The graph input contains service IDs and directed dependencies. Building the reverse adjacency list validates duplicate service IDs and identifiers, unknown dependency endpoints, self-dependencies and duplicate edges. Valid cycles are allowed. The target is marked visited before traversal.

The engine records each discovered service's minimum distance and predecessor. It constructs a path from an affected service to the target, following the original dependency direction. Equal-length paths are resolved by stored service order, consistently across reordered edges. Services unreachable from the target through reverse edges are unaffected.

The graph construction and BFS take O(V + E) time and space. Returning all paths requires additional time and space proportional to their total length. Reports contain independent snapshots of service IDs, names, types, criticality and explanation paths.

## Risk rules

Rules are applied in the following order.

| Condition | Risk |
|---|---|
| Target or affected service is critical | Critical |
| Target or affected service is high-criticality, or at least five services are affected | High |
| At least one service is affected | Medium |
| None of the preceding conditions applies | Low |

Each result includes a human-readable reason for its risk classification.

## Persistence

The graph is embedded in an architecture map document. Architecture edits use an atomic compare-and-set operation against the map revision. A service deletion removes incident edges in the same database write. Limits of 100 services and 1,000 dependencies per map bound the workload and document size.

Historical analyses are stored in a separate collection with an index on map ID and creation time. Each records the map name and revision, change description and type, and an immutable snapshot of service names, criticality, classifications, and paths. Analysis reports remain accessible after map edits or deletion.

## Scope

The MVP covers map management, service registration, dependency management, interactive visualization, impact reports, and history. Change type is descriptive metadata. Risk is a deterministic rule-based heuristic.
