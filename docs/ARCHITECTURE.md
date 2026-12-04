# CampusNav Architecture (CHARUSAT Live Deployment)

CampusNav is a production-grade campus navigation system tailored for the **CHARUSAT Campus**, enabling students to discover campus locations and events, view verified building entrances, and navigate via real-time pedestrian turn-by-turn routing.

## Monorepo Layout

- `apps/mobile`: Expo React Native TypeScript application targeting Android deployment.
- `apps/admin`: React Vite TypeScript web portal for campus cartographers and administrators.
- `services/api`: Node.js Express TypeScript REST API server following Route -> Controller -> Service -> Model pattern.
- `packages/shared`: Shared enums, types, and DTO contracts.
- `packages/navigation`: Pure TypeScript interfaces for pathfinding, routing engine, and maneuvers.
- `packages/config`: Centralized environment loader validated with Zod schemas.
- `data/campus`: Canonical GeoJSON datasets for CHARUSAT campus footprints, entrances, and footpaths.
- `data/seeds`: Seed data scripts for MongoDB initialization.
- `docs/`: Technical documentation and decision records.
- `.agents/`: Agent instructions and governance rules.

## Core Architectural Rules

1. **Outdoor Entrance Target**: Navigation terminates strictly at verified exterior 2D GeoJSON building entrances. Room/floor metadata is displayed as textual guidance upon arrival.
2. **Guest Mode & Student Auth**: Guests can search campus locations and browse events. Live turn-by-turn navigation requires CHARUSAT student authentication (`@charusat.edu.in`).
3. **Zero Persistent GPS History**: Real-time GPS coordinates are processed ephemerally during active navigation sessions only. No user movement traces are stored in logs or database tables.
4. **Android-First Location Prompt**: Educational permission rationale is presented before Android location dialogs (`ACCESS_FINE_LOCATION`).
5. **Network Loss Resiliency**: Active route geometry and maneuvers are cached on device. On network loss, navigation continues along cached route. If off-route without network, the app waits for connection before requesting a server reroute.
