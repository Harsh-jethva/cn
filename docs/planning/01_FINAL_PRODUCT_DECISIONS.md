# CampusNav — Final Product Decisions

## Product

CampusNav is a real Android campus-navigation application for CHARUSAT.

## Target deployment

The goal is a live deployment for CHARUSAT students, not only a classroom prototype.

## Confirmed scope

- Campus: CHARUSAT only
- Platform: Android
- Geographic coverage: full CHARUSAT campus
- Primary user: CHARUSAT student
- Authentication: CHARUSAT student email
- Events: Admin-created initially; email-based event ingestion may be added after the admin workflow is stable
- Budget: free/open-source-first
- Navigation: outdoor campus navigation for V1
- Indoor floor-by-floor navigation: deferred until the outdoor system is reliable

## Product principle

The first production release must solve one problem extremely well:

Student -> current location -> verified campus destination -> real walking route -> turn-by-turn guidance -> arrival.

## Important interpretation

"Full campus" means the complete supported outdoor pedestrian network, buildings, entrances, gates, landmarks, and walkable paths. It does not automatically mean indoor room-level navigation.

## Event model

Every event must reference a verified CampusLocation. The event screen must expose a Navigate action that uses the same navigation engine as normal place search.

## Event ingestion strategy

Phase 1:

- Admin creates/edits/publishes events.

Phase 2:

- Optional controlled email ingestion.
- Incoming emails must be parsed into a draft event.
- Nothing received by email should become a published event automatically.
- Admin reviews and approves before publication.

## Production principle

No fake GPS, route, distance, ETA, event, coordinate, verification badge, or navigation state may be presented as real data.
