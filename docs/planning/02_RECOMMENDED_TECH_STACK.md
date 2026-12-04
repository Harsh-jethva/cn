# CampusNav — Recommended Technical Stack

## Mobile

- Expo + React Native + TypeScript
- Android-first
- expo-location for device GPS
- expo-secure-store for authentication credentials
- React Navigation
- TanStack Query for server state
- Zod for runtime validation

## Map

Recommended direction:

- MapLibre React Native for map rendering
- Use a real tile/style provider rather than OSM's public tile servers as a production tile backend
- Keep the tile/style provider behind configuration so it can be changed without rewriting the application

MapLibre React Native currently supports Expo/React Native and Android, but it requires native build configuration and cannot be used directly in Expo Go. A development/release build is required.

## Map provider

For the free-first pilot, evaluate MapTiler or Stadia Maps against current licensing and usage limits.

Important:

- OSM data is free, but OSM Foundation tile servers are not a general production tile service.
- The app must show OSM attribution when OSM-derived data/tiles require it.
- Do not build offline tile downloading around OSM Foundation servers.
- Provider licensing must be checked before the college-wide release.

## Backend

- Node.js
- Express
- TypeScript
- Zod
- Mongoose
- MongoDB
- JWT access tokens
- Rotating/revocable refresh tokens
- Pino structured logging
- Helmet
- CORS
- Rate limiting

## Navigation

Recommended architecture:

1. Verified CHARUSAT campus pedestrian graph is the authoritative navigation layer.
2. A routing engine such as Valhalla may be used for graph/routing infrastructure.
3. Campus-specific entrances, restricted areas, shortcuts, gates and walkways must be represented explicitly.
4. Do not use straight-line geometry as a route.
5. Routing provider must be replaceable behind a NavigationService interface.

## Admin

Separate web admin application:

- React + TypeScript
- Location/event management
- Event approval
- Location verification
- Basic user/admin audit log

## Deployment

Pilot:

- Cloud-hosted API
- Managed MongoDB
- HTTPS
- Android APK/AAB

Production:

- CI/CD
- health checks
- monitoring
- error tracking
- database backups
- secrets manager/environment secrets
- domain/API TLS
