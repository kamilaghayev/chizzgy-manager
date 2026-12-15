# syntax=docker/dockerfile:1.7
# The Orbit server image.
# The web and Go stages run on the build machine; Go cross-compiles for TARGETARCH, so an arm64 image needs no arm host.
FROM --platform=$BUILDPLATFORM oven/bun:1.4.4-alpine AS web
WORKDIR /src
COPY package.json bun.lock bunfig.toml ./
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
COPY packages/api/package.json packages/api/
COPY packages/editor/package.json packages/editor/
COPY packages/database/package.json packages/database/
RUN bun install --frozen-lockfile --filter web
COPY packages/api/ packages/api/
COPY packages/editor/ packages/editor/
COPY packages/database/ packages/database/
COPY apps/web/ apps/web/
WORKDIR /src/apps/web
RUN bun run build

# The Go version of go.mod. The module download is its own layer: it changes only with go.mod and go.sum.
FROM --platform=$BUILDPLATFORM golang:1.27.3-alpine3.23 AS server
WORKDIR /src
COPY go.mod go.sum ./
COPY server/third_party/ server/third_party/
RUN go mod download
COPY server/ server/
# The files that the Go packages outside server/ embed.
COPY apps/server/migrations/ apps/server/migrations/
COPY packages/api/embed.go packages/api/
COPY packages/api/src/generated/openapi.json packages/api/src/generated/
COPY apps/web/embed.go apps/web/embed_none.go apps/web/
COPY apps/web/package.json apps/web/package.json
COPY --from=web /src/apps/web/dist/ apps/web/dist/
# Version string embedded in the binary (Admin → General). Prefer --build-arg ORBIT_VERSION;
# if unset (Coolify often omits it), fall back to apps/web/package.json.
ARG ORBIT_VERSION TARGETOS TARGETARCH
RUN --mount=type=cache,target=/root/.cache/go-build \
    VERSION="${ORBIT_VERSION:-$(sed -n 's/^  "version": "\([^"]*\)",$/\1/p' apps/web/package.json | head -n 1)}" \
    && test -n "$VERSION" || { echo 'Set --build-arg ORBIT_VERSION or apps/web/package.json version' >&2; exit 1; } \
    && CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -tags webdist \
      -ldflags "-s -w -X main.version=$VERSION" -o /orbit ./server/cmd/orbit

FROM alpine:3.23
RUN apk add --no-cache bash ca-certificates tzdata postgresql-client sqlite \
    && mkdir -p /var/lib/orbit /var/backups/orbit \
    && chown -R 65532:65532 /var/lib/orbit /var/backups/orbit
COPY --from=server /orbit /orbit
# No ORBIT_TRUSTED_PROXIES default: production refuses to start until it lists the reverse proxy addresses.
# The HEALTHCHECK works without it: the health probes answer over plain HTTP.
ENV ORBIT_ENV=production \
    ORBIT_BIND=0.0.0.0 \
    ORBIT_DATABASE_PATH=/var/lib/orbit/orbit.sqlite \
    ORBIT_ATTACHMENTS_PATH=/var/lib/orbit/attachments \
    ORBIT_BACKUPS_PATH=/var/backups/orbit
USER 65532:65532
VOLUME ["/var/lib/orbit", "/var/backups/orbit"]
EXPOSE 8080 2525
HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=10 CMD ["/orbit", "healthcheck"]
ENTRYPOINT ["/orbit"]
CMD ["serve"]
