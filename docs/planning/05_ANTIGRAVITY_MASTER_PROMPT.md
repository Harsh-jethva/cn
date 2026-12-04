# CampusNav — Antigravity Master Prompt

Use this as the first `/plan` prompt in a completely empty repository.

```text
/plan

We are building CampusNav completely from scratch.

CampusNav is a real Android application intended for live deployment at CHARUSAT University.

Do NOT reuse or copy an existing CampusNav/CampsNav implementation.

PRODUCT:
CampusNav helps CHARUSAT students find campus locations and navigate to them using their real device location and a real pedestrian route.

CONFIRMED DECISIONS:
- CHARUSAT only
- Android only
- Full campus outdoor coverage
- CHARUSAT student email authentication
- Admin can create and publish events
- Future option: controlled event ingestion from university/department email
- Free/open-source-first
- Goal is live college deployment, not merely a demo

V1 USER JOURNEY:
1. Student opens app.
2. Student signs in using CHARUSAT student email.
3. App requests location permission.
4. Student searches a campus destination.
5. App shows verified destination information.
6. Student taps Navigate.
7. App obtains live GPS position.
8. Backend/navigation layer calculates a real pedestrian route.
9. App displays route on a real map.
10. App gives turn-by-turn instructions.
11. App detects meaningful off-route movement and recalculates.
12. App detects arrival.
13. Student can repeat the same flow from an event.

EVENT USER JOURNEY:
1. Admin creates event.
2. Event references a verified campus location.
3. Admin publishes event.
4. Student sees event.
5. Student opens event.
6. Student taps Navigate.
7. Same navigation engine is used.

ARCHITECTURE:
- Mobile: Expo + React Native + TypeScript
- Backend: Node.js + Express + TypeScript
- Database: MongoDB + Mongoose
- GeoJSON for geographic data
- expo-location for GPS
- expo-secure-store for credentials
- MapLibre-compatible map renderer
- Real pedestrian routing
- Separate admin web application
- Shared TypeScript types and validation

IMPORTANT NAVIGATION RULES:
- A building point is not a route.
- A building entrance is different from a building center.
- A destination waypoint is different from an entrance.
- A pedestrian graph is different from a campus reference map.
- Never draw straight lines and call them walking navigation.
- Never fabricate coordinates.
- Never fabricate distance or ETA.
- Never mark unverified geographic data as verified.
- GPS accuracy must be considered.
- Navigation must support off-route detection and rerouting.

PRIVACY:
- Do not store continuous GPS history in V1.
- Keep location processing on-device where possible.
- Only send location data to backend when needed for routing.
- Do not collect unnecessary personal data.

AUTH:
- Student email verification.
- Short-lived access tokens.
- Rotating/revocable refresh tokens.
- Secure device storage.
- Admin role authorization.
- No secrets in source code.

EVENTS:
- Admin-created events first.
- Email ingestion is a later controlled pipeline.
- Email-derived events must become drafts.
- Admin approval is required before publication.

MAP:
- Evaluate MapLibre with a suitable production tile provider.
- Do not use OSM public tile servers as an unlimited production tile backend.
- Keep map provider configurable.
- Include correct attribution.

Before coding:
1. Audit the empty repository.
2. Create the monorepo structure.
3. Define database schema.
4. Define API boundaries.
5. Define navigation interfaces.
6. Define campus data schema.
7. Define authentication flow.
8. Define deployment architecture.
9. Define test strategy.
10. Identify unresolved decisions.

Do not implement the whole product at once.
Break the work into independently testable phases.
At the end of the plan, provide:
- milestones
- dependencies
- risks
- acceptance criteria
- exact implementation order

Do not invent missing product decisions.
Ask only the questions that materially affect implementation.
```
