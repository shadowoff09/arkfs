# Multi-stage static binary build for ArkFS

FROM rust:alpine AS builder
RUN apk add --no-cache musl-dev
WORKDIR /app

# Build and cache dependencies
COPY Cargo.toml Cargo.lock ./
RUN mkdir src ui && \
    echo "fn main() {}" > src/main.rs && \
    touch ui/index.html && \
    cargo build --release --locked && \
    rm -rf src ui

COPY Cargo.toml Cargo.lock ./
COPY src/ ./src/
COPY ui/ ./ui/
RUN touch src/main.rs && cargo build --release --locked

FROM alpine:3.20

RUN addgroup -S -g 1000 arkfs && \
    adduser -S -u 1000 -G arkfs arkfs && \
    mkdir -p /data && \
    chown -R arkfs:arkfs /data

COPY --from=builder /app/target/release/arkfs /usr/local/bin/arkfs

ENV PORT=8080
ENV ROOT_PATH=/data
ENV PASSWORD=""

USER arkfs:arkfs
WORKDIR /data
EXPOSE 8080

ENTRYPOINT ["/usr/local/bin/arkfs"]
