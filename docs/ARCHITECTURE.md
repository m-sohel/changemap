# Architecture

ChangeMap is a modular monolith. The React client communicates with an Express API over HTTP. Mongoose persists architecture maps and analysis reports in MongoDB.

## Graph semantics

An edge A → B means that A depends on B. Impact analysis traverses reverse edges using breadth-first search, classifies services by shortest distance, and handles cycles with a visited set. The engine will be independent of both HTTP and MongoDB.

## Persistence

The graph is embedded in an architecture map document. Architecture edits will use atomic revision checks. Historical analyses will store immutable snapshots of service names, criticality, classifications, and paths so edits cannot change past results.

## Scope

The MVP covers map management, service registration, dependency management, interactive visualization, impact reports, and history. Change type is descriptive metadata. Risk is a deterministic rule-based heuristic.
