# CampusNav — Live Deployment Roadmap

## Phase 0 — Product lock

Deliverables:

- confirmed requirements
- architecture decision
- provider decision
- privacy model
- deployment plan

Gate:
No implementation starts until unresolved architecture decisions are documented.

## Phase 1 — Foundation

Build:

- monorepo
- Android Expo app
- Express API
- MongoDB
- shared TypeScript package
- linting
- formatting
- test framework
- environment handling
- CI baseline

Gate:
Clean checkout installs and starts successfully.

## Phase 2 — Authentication

Build:

- CHARUSAT student email registration/login
- email verification strategy
- access token
- refresh token rotation
- logout/revocation
- secure device storage
- admin role

Gate:
Login survives app restart and unauthorized requests are rejected.

## Phase 3 — Campus geographic dataset

Build:

- full campus location inventory
- buildings
- entrances
- gates
- landmarks
- pedestrian paths
- verification metadata

Gate:
Every production navigation destination has evidence and a verified status.

## Phase 4 — Map

Build:

- real map
- user location
- campus markers
- destination marker
- attribution
- map issue reporting

Gate:
Map works on physical Android devices with real GPS.

## Phase 5 — Navigation engine

Build:

- origin resolution
- destination entrance selection
- pedestrian graph
- route calculation
- distance
- ETA
- route geometry
- maneuver generation

Gate:
Real walking routes are validated physically across the campus.

## Phase 6 — Turn-by-turn

Build:

- navigation state machine
- location updates
- progress
- off-route detection
- rerouting
- arrival detection
- GPS accuracy handling

Gate:
Test routes repeatedly on campus with multiple Android devices.

## Phase 7 — Events

Build:

- event CRUD
- event list
- event details
- venue
- Navigate button
- admin approval/publish

Gate:
An admin can publish an event and a student can navigate to it.

## Phase 8 — Admin

Build:

- event management
- location verification
- user/admin management
- audit log
- moderation

## Phase 9 — Hardening

Build:

- monitoring
- crash/error tracking
- rate limits
- security headers
- backups
- health endpoint
- logging
- API documentation
- privacy policy
- terms/contact/support

## Phase 10 — CHARUSAT pilot

Run with a controlled student group.

Measure:

- successful navigation rate
- route failure rate
- GPS failure rate
- average route calculation time
- event discovery
- crash-free sessions
- incorrect destination reports

## Phase 11 — College-wide release

Release only after:

- campus data verification
- navigation field validation
- provider licensing confirmation
- security review
- backup/restore test
- Android release signing
- support process
- college stakeholder approval
