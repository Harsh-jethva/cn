# Agent Instructions & Architecture Directives

This directory stores system governance rules and agent specifications for CampusNav development.

## Architectural Directives

1. Strictly follow the Route -> Controller -> Service -> Model design pattern for backend services.
2. Every geographic feature must include `verificationStatus` and `verificationSource`.
3. Pedestrian routes target verified exterior building entrances (2D GeoJSON).
4. Real-time GPS location traces are processed ephemerally and never logged to database history.
5. All codebase changes must pass TypeScript strict type-checking, ESLint, Prettier formatting, and Vitest suite runs before completion.
