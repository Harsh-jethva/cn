# CampusNav — Live Product Architecture

```text
                    ┌─────────────────────┐
                    │   Android Student   │
                    │       App           │
                    └──────────┬──────────┘
                               │ HTTPS
                               ▼
                    ┌─────────────────────┐
                    │    API Gateway /    │
                    │    Express API      │
                    └──────────┬──────────┘
                               │
          ┌────────────────────┼────────────────────┐
          ▼                    ▼                    ▼
   Auth Service          Event Service       Location Service
          │                    │                    │
          └────────────────────┼────────────────────┘
                               ▼
                     Navigation Service
                               │
                    ┌──────────┴──────────┐
                    ▼                     ▼
             Campus Graph          Routing Engine
                    │                     │
                    └──────────┬──────────┘
                               ▼
                           Route JSON
                               │
                               ▼
                       Android Navigation UI

Admin Web
   │
   └────── HTTPS ──────> Admin API
                          │
                          ├── Events
                          ├── Locations
                          ├── Verification
                          └── Audit Logs

MongoDB
   ├── users
   ├── refreshTokens
   ├── events
   ├── locations
   ├── entrances
   ├── navigationNodes
   ├── navigationEdges
   └── auditLogs
```

## Core domain separation

A building is not a route.

A location can have:

- building geometry/point
- one or more entrances
- destination waypoints
- accessibility information
- verification metadata

The pedestrian network contains:

- nodes
- edges
- walkable surfaces
- restrictions
- access rules

The navigation service connects a user position to an appropriate destination entrance and then routes through the pedestrian network.

## Privacy

GPS should remain on the device during active navigation wherever possible. The backend should receive only what is required for route calculation. Persistent location history is not part of V1.
