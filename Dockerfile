# syntax=docker/dockerfile:1

# Stage 1: Build React frontend
FROM --platform=$BUILDPLATFORM node:20-alpine AS frontend
WORKDIR /app/web
ENV NODE_OPTIONS="--max-old-space-size=4096"

COPY web/package.json web/package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci || npm install

COPY web/ ./
RUN npm run build

# Stage 2: Build static Rust binary with embedded frontend
FROM rust:alpine AS builder
RUN apk add --no-cache musl-dev
WORKDIR /app

COPY Cargo.toml Cargo.lock ./
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/usr/local/cargo/git \
    mkdir -p src web/dist && \
    echo "fn main() {}" > src/main.rs && \
    touch web/dist/index.html && \
    cargo build --release --locked && \
    rm -rf src web/dist

COPY src/ ./src/
COPY --from=frontend /app/web/dist ./web/dist
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/usr/local/cargo/git \
    touch src/main.rs && cargo build --release --locked

# Stage 3: Minimal runtime image
FROM alpine:3.20

RUN addgroup -S -g 1000 arkfs && \
    adduser -S -u 1000 -G arkfs arkfs && \
    mkdir -p /data && \
    chown -R arkfs:arkfs /data

COPY --from=builder /app/target/release/arkfs /usr/local/bin/arkfs

ENV PORT=8080
ENV ROOT_PATH=/data

USER arkfs:arkfs
WORKDIR /data
EXPOSE 8080

ENTRYPOINT ["/usr/local/bin/arkfs"]
