# ==============================================================================
# CampusNav API — Production/Staging Multi-Stage Dockerfile
# Service: @campusnav/api
# Node.js: 20-alpine
# Package Manager: pnpm 10+
# ==============================================================================

# --- Stage 1: Base Environment with pnpm ---
FROM node:20-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@12.26.0 --activate

# --- Stage 2: Dependencies and Workspace Build ---
FROM base AS builder
WORKDIR /app

# Copy root workspace manifests, configuration, and patches
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY patches/ ./patches/

# Copy package manifests for workspace dependency resolution
COPY packages/config/package.json ./packages/config/
COPY packages/shared/package.json ./packages/shared/
COPY packages/navigation/package.json ./packages/navigation/
COPY services/api/package.json ./services/api/
COPY apps/admin/package.json ./apps/admin/
COPY apps/mobile/package.json ./apps/mobile/

# Install full workspace dependencies (including TypeScript compilers)
RUN pnpm install --frozen-lockfile

# Copy TypeScript configuration and source trees
COPY tsconfig.json tsconfig.base.json ./
COPY packages/config/ ./packages/config/
COPY packages/shared/ ./packages/shared/
COPY packages/navigation/ ./packages/navigation/
COPY services/api/ ./services/api/

# Build internal packages and API service
RUN pnpm --filter @campusnav/config build && \
    pnpm --filter @campusnav/shared build && \
    pnpm --filter @campusnav/navigation build && \
    pnpm --filter @campusnav/api build

# Prune development dependencies to keep runtime lean
RUN pnpm install --prod --frozen-lockfile

# --- Stage 3: Minimal Production / Staging Runner ---
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000
ENV HOST=0.0.0.0

# Install dumb-init for PID 1 signal forwarding and curl for container healthcheck
RUN apk add --no-cache dumb-init curl

# Copy root node_modules and workspace manifests
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/package.json ./package.json
COPY --chown=node:node --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml

# Copy internal packages (package manifests and compiled dist trees)
COPY --chown=node:node --from=builder /app/packages/config/package.json ./packages/config/package.json
COPY --chown=node:node --from=builder /app/packages/config/dist ./packages/config/dist

COPY --chown=node:node --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --chown=node:node --from=builder /app/packages/shared/dist ./packages/shared/dist

COPY --chown=node:node --from=builder /app/packages/navigation/package.json ./packages/navigation/package.json
COPY --chown=node:node --from=builder /app/packages/navigation/dist ./packages/navigation/dist
COPY --chown=node:node --from=builder /app/packages/navigation/node_modules ./packages/navigation/node_modules

# Copy API service (package manifest, compiled dist output, and production node_modules)
COPY --chown=node:node --from=builder /app/services/api/package.json ./services/api/package.json
COPY --chown=node:node --from=builder /app/services/api/dist ./services/api/dist
COPY --chown=node:node --from=builder /app/services/api/node_modules ./services/api/node_modules

# Ensure root node_modules/@campusnav links resolve directly to internal packages
RUN mkdir -p /app/node_modules/@campusnav && \
    ln -sf /app/packages/config /app/node_modules/@campusnav/config && \
    ln -sf /app/packages/shared /app/node_modules/@campusnav/shared && \
    ln -sf /app/packages/navigation /app/node_modules/@campusnav/navigation

# Create and switch to non-privileged user for security
RUN chown -R node:node /app
USER node

# Copy required GIS routing assets (Planarized Graph & Facility Capability Registry)
COPY --chown=node:node tools/charusat-gis/processed/graph/planarized/ ./tools/charusat-gis/processed/graph/planarized/
COPY --chown=node:node tools/charusat-gis/output/zero-survey-audit/ ./tools/charusat-gis/output/zero-survey-audit/

EXPOSE 4000 10000

# Container healthcheck probing the unauthenticated health endpoint on active PORT
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT || 4000) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "services/api/dist/server.js"]
