# CampusNav Environment Strategy & Security

## Overview

CampusNav uses strict environment variable loading powered by Zod schema validation in `@campusnav/config`.

## Environment Files

- `.env.example`: Committed template showing required keys and fallback values for local development.
- `.env`: Local environment configuration (added to `.gitignore`, NEVER committed).
- Production Secrets: Passed via production cloud environment injection or secrets manager.

## Secrets Policy

- **Never commit real secrets** to Git repositories.
- `JWT_SECRET` and `JWT_REFRESH_SECRET` must be set to cryptographically random 32+ byte strings in production.
- `MONGO_URI` in production points to a secured, authenticated MongoDB cluster with TLS enabled.
