# syntax=docker/dockerfile:1

# Multi-stage build for the cardkeeper web app (Nuxt 3/4 + Prisma + PostgreSQL).
#   runtime  production image (default target)
#   dev      development/test image, the source is bind mounted by docker-compose.dev.yml
#
# The Node base image is pinned by tag and the digest of its multi-arch index, the same in both FROM lines. Dependabot
# updates the digest as a "chore: docker:" pull request, so a patched base image gives a patch release (ADR 0031).

FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS base
WORKDIR /app
# Prisma's schema engine needs OpenSSL on Alpine.
RUN apk add --no-cache openssl
# No telemetry or update checks from the containers.
ENV CHECKPOINT_DISABLE=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1 \
    NUXT_TELEMETRY_DISABLED=1

# ---------------------------------------------------------------------------------------------
# The dependency and build stages always run on the builder's native platform. The Nitro bundle is
# plain JavaScript (no native binaries), so a multi-arch build does not have to run npm and nuxt
# under QEMU emulation, which would take very long for the arm64 image.
FROM --platform=$BUILDPLATFORM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build-base
WORKDIR /app
RUN apk add --no-cache openssl
ENV CHECKPOINT_DISABLE=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1 \
    NUXT_TELEMETRY_DISABLED=1

# ---------------------------------------------------------------------------------------------
FROM build-base AS deps
COPY package.json package-lock.json ./
# Install scripts (prisma generate, nuxt prepare) need the sources and run in the build stage.
RUN npm ci --ignore-scripts --no-audit --no-fund

# ---------------------------------------------------------------------------------------------
FROM base AS dev
ENV NODE_ENV=development
RUN chown node:node /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY --chown=node:node . .
EXPOSE 3000
CMD ["sh", "-c", "npx prisma generate && npx prisma migrate deploy && npm run dev"]

# ---------------------------------------------------------------------------------------------
FROM build-base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build

# ---------------------------------------------------------------------------------------------
FROM base AS runtime
LABEL org.opencontainers.image.licenses="PolyForm-Noncommercial-1.0.0"
ENV NODE_ENV=production \
    NITRO_HOST=0.0.0.0 \
    NITRO_PORT=3000 \
    IMAGE_DIR=/data/card-images \
    NODE_OPTIONS=--max-old-space-size=256

# Migration tooling: only the Prisma CLI in its own directory, the app itself is a self-contained
# Nitro bundle. The CLI comes from its own lockfile in migrate/ (ADR 0031); the build stops when its
# version differs from @prisma/client of the app. Its install scripts (schema engine for the target
# platform) run on purpose: the one exception to the switched-off install scripts.
# The npm cache of the install (about 300 MB) is removed in the same step, so it never reaches a layer.
# npm, npx and corepack of the base image are removed afterwards: nothing in the runtime image uses them, and the
# packages bundled in npm carry known vulnerabilities (ADR 0031, docs/known-vulnerabilities.md).
# The directory stays owned by root and read-only for `node`: `prisma migrate deploy` only reads it
# (it writes to ~/.cache and ~/.config of `node`), and a `chown -R` would copy it into another layer.
WORKDIR /opt/migrate
COPY migrate/package.json migrate/package-lock.json migrate/check-version.mjs ./
COPY package.json /tmp/app-package.json
RUN node check-version.mjs package-lock.json /tmp/app-package.json \
    && npm ci --omit=dev --no-audit --no-fund --ignore-scripts=false \
    && rm -rf /tmp/app-package.json /root/.npm \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
        /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
COPY prisma ./prisma
COPY prisma.config.ts ./

WORKDIR /app
COPY --from=build /app/.output ./.output
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh \
    && mkdir -p /data/card-images \
    && chown -R node:node /data

# Shown in the start banner: only the release workflow builds with BUILD_KIND=release, any other build is a local one.
ARG BUILD_KIND=local
ENV BUILD_KIND=${BUILD_KIND}

USER node
EXPOSE 3000
VOLUME ["/data/card-images"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=45s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", ".output/server/index.mjs"]
