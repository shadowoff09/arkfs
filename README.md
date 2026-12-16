# ArkFS (Ark File Browser) 🚀

[![CI/CD Release](https://github.com/shadowoff09/arkfs/actions/workflows/release.yml/badge.svg)](https://github.com/shadowoff09/arkfs/actions/workflows/release.yml)
[![Container Size](https://img.shields.io/badge/image%20size-%3C%2015%20MB-blue.svg)](https://github.com/shadowoff09/arkfs/pkgs/container/arkfs)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Multi-Arch](https://img.shields.io/badge/arch-amd64%20%7C%20arm64-orange.svg)](https://github.com/shadowoff09/arkfs/pkgs/container/arkfs)

**ArkFS** is a minimalist, ultra-lightweight, and blazingly fast single-binary web file manager written in **Rust** using **Axum** and **Tokio**. It is designed to run in Docker containers as a drop-in replacement for bulky or discontinued tools (such as FileBrowser), featuring built-in **OIDC SSO (Authentik, Keycloak, Authelia)** and direct disk streaming.

---

## ⚡ Key Highlights

- **Single Binary (< 20 MB Docker Image):** Zero external runtime dependencies. Modern React 18 + TypeScript + Tailwind CSS web interface embedded directly inside the Rust executable via `rust-embed`.
- **Ultra-Low Resource Footprint:** Idles at **< 10 MB RAM**. Compiled with aggressive optimizations (`opt-level = "z"`, `lto = true`, `panic = "abort"`, and symbol stripping).
- **Multi-Architecture Support:** Ready-to-use Docker images published for both `linux/amd64` and `linux/arm64` (Raspberry Pi, Apple Silicon, AWS Graviton).
- **Direct Stream Uploads:** Zero RAM buffering. Direct disk streaming chunk-by-chunk, seamlessly supporting multi-gigabyte files without memory pressure.
- **Inline Media Preview & HTTP Range Streaming:**
  - Image lightbox with zoom, rotation, and sibling slideshow navigation.
  - HTML5 video and audio playback with RFC 7233 byte-range seeking (`206 Partial Content`).
  - Native inline PDF viewing.
- **Multi-Select Batch Operations:**
  - Select items across Table, Grid, and Compact views.
  - Batch delete, batch move, and batch on-the-fly `.zip` download stream.
- **Server-Side Archive Management:**
  - Extract `.zip`, `.tar`, `.tar.gz`, and `.tgz` archives directly on the server.
  - Compress selected files and folders into `.zip` archives directly in the folder.
- **Global Recursive Search & Command Palette (<kbd>Ctrl</kbd> + <kbd>K</kbd>):**
  - Instant recursive file and folder search across the entire storage directory.
  - Fast command execution for new items, layout switches, themes, and navigation.
- **Public Share Links:**
  - Generate temporary tokenized download links (`/s/:token`) with configurable expiry (1h, 24h, 7d, 30d, or never).
  - Optional password protection for public links.
- **Storage Metrics & File Verification:**
  - Live disk space utilization bar.
  - File inspector modal with on-demand **SHA-256** and **MD5** cryptographic checksum generation.
- **Embedded Monaco Code Editor & Theming Engine:**
  - Syntax highlighting for 80+ programming languages.
  - Multiple built-in themes (Dark, Dracula, Nord, Monokai, Cyberpunk, Light, etc.) with support for importing custom VSCode `.json` themes.
- **Multiple Explorer Layouts:** Table, Grid Cards, and Compact List views.
- **Hybrid & SSO Authentication:**
  - **OpenID Connect (OIDC / OAuth2):** Native support for Authentik, Keycloak, and Authelia with automated discovery and PKCE (S256).
  - **Local Password:** Simple master password support for standalone access.
  - **Dual Mode:** Display both "Log in with SSO" and the password prompt side by side.
  - **Public Mode:** No authentication required if neither method is configured.
  - **Hot-Reload In-App Settings:** Configure OIDC, password, and system defaults directly from the web UI with settings persisted in `.arkfs_config.json`.
- **Strict Security:** Robust path traversal protection blocking parent directory references (`../`) and unauthorized root prefixes with `403 Forbidden`. Sessions managed via signed HTTP-only cookies (`SameSite=Lax`).

---

## 🚀 Quickstart Guide

You can run ArkFS in seconds using **Docker Compose** without needing to clone or compile the repository locally.

### 1. Create a `docker-compose.yml`

```yaml
services:
  arkfs:
    image: ghcr.io/shadowoff09/arkfs:latest
    container_name: arkfs
    restart: unless-stopped
    ports:
      - "8080:8080"
    environment:
      - PORT=8080
      - ROOT_PATH=/data
      - RUST_LOG=arkfs=info
      - SESSION_SECRET=change_me_to_a_secure_random_string_with_at_least_64_chars
      - PASSWORD=mysecretpassword
    volumes:
      - /path/to/your/files:/data
```

### 2. Start the Container

```bash
docker compose up -d
```

Open your browser and navigate to `http://localhost:8080`.

---

## ⚙️ Environment Variables Reference

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | TCP port where the HTTP server listens. |
| `ROOT_PATH` / `ROOT_DIR` | `/data` | Path to the folder exposed inside the file browser. |
| `PASSWORD` / `AUTH_PASSWORD` | *(empty)* | Local administrator password. If empty, local password login is disabled. |
| `SESSION_SECRET` | *(random in-memory)* | Secret key used to sign session cookies. Recommended: 64-char random string (e.g., `openssl rand -hex 32`). |
| `OIDC_ISSUER_URL` | *(empty)* | OIDC Provider issuer URL (e.g., `https://auth.example.com/application/o/arkfs/`). |
| `OIDC_CLIENT_ID` | *(empty)* | OAuth2 / OIDC Client ID. |
| `OIDC_CLIENT_SECRET` | *(empty)* | OAuth2 / OIDC Client Secret. |
| `OIDC_REDIRECT_URL` | *(auto)* | Callback URL (e.g., `https://files.example.com/api/auth/oidc/callback`). |
| `RUST_LOG` | `arkfs=info` | Log verbosity level (`error`, `warn`, `info`, `debug`). |

---

## 🔒 Authentik SSO Setup Guide

Setting up ArkFS with Authentik takes under 2 minutes:

1. **Create an OAuth2/OpenID Provider:**
   - In Authentik Admin, navigate to **Applications** > **Providers** > **Create**.
   - Choose **OAuth2/OpenID Provider**.
   - **Name:** `ArkFS Provider`
   - **Client type:** `Confidential`
   - **Redirect URIs:** `https://<your-arkfs-domain>/api/auth/oidc/callback`
   - **Signing Key:** Select your default Authentik certificate.
   - Click **Finish**.

2. **Create an Application:**
   - In **Applications** > **Applications** > **Create**.
   - **Name:** `ArkFS`
   - **Slug:** `arkfs`
   - **Provider:** Select the provider created above.
   - Click **Create**.

3. **Configure ArkFS:**
   - Note the **Client ID**, **Client Secret**, and the **OpenID Configuration URL** (found under the provider's *Help* tab, e.g. `https://auth.example.com/application/o/arkfs/`).
   - Add these values to your `docker-compose.yml`:

```yaml
    environment:
      - OIDC_ISSUER_URL=https://auth.example.com/application/o/arkfs/
      - OIDC_CLIENT_ID=your_client_id_from_authentik
      - OIDC_CLIENT_SECRET=your_client_secret_from_authentik
      - OIDC_REDIRECT_URL=https://files.example.com/api/auth/oidc/callback
      - SESSION_SECRET=f3b140...your_generated_random_64_char_key...89c0
```

4. **Deploy & Sign In:**
   - Restart the container (`docker compose up -d`).
   - ArkFS will discover the endpoints from `/.well-known/openid-configuration` and present a **"Sign in with SSO (Authentik)"** button.

---

## 📦 Container Registry & Tags

Official container images are built automatically via GitHub Actions and published to **GitHub Container Registry (ghcr.io)**:

- `ghcr.io/shadowoff09/arkfs:latest` — Tracks the latest commit on `main`.
- `ghcr.io/shadowoff09/arkfs:v1.0.0` — Full semantic version release.
- `ghcr.io/shadowoff09/arkfs:1.0` — Minor version tracking.
- `ghcr.io/shadowoff09/arkfs:1` — Major version tracking.

---

## 📄 License

Licensed under the [MIT License](LICENSE).
