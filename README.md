# ArkFS

[![Release](https://img.shields.io/github/v/release/shadowoff09/arkfs)](https://github.com/shadowoff09/arkfs/releases/latest)
[![Build & Publish](https://github.com/shadowoff09/arkfs/actions/workflows/release.yml/badge.svg)](https://github.com/shadowoff09/arkfs/actions/workflows/release.yml)
[![Container Image](https://img.shields.io/badge/ghcr.io-arkfs-blue?logo=docker&logoColor=white)](https://github.com/shadowoff09/arkfs/pkgs/container/arkfs)
[![Image Size](https://img.shields.io/badge/image%20size-30.9%20MB-2ea44f)](https://github.com/shadowoff09/arkfs/pkgs/container/arkfs)
[![Rust](https://img.shields.io/badge/Rust-Axum%20%7C%20Tokio-DEA584?logo=rust&logoColor=black)](Cargo.toml)
[![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20TypeScript-61DAFB?logo=react&logoColor=black)](web/package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Sponsor](https://img.shields.io/badge/Sponsor-GitHub%20Sponsors-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/shadowoff09)

ArkFS is a minimalist, high-performance, single-binary web file manager written in Rust with Axum and Tokio, paired with an embedded React and TypeScript interface. Designed for containerized deployments, NAS systems, and self-hosted environments, it provides direct disk streaming, built-in OIDC SSO, rich file previews, and a low-memory runtime footprint.

![ArkFS File Explorer (Table View)](docs/screenshots/explorer-table.png)

---

## Table of Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Resource Usage](#resource-usage)
- [Quickstart](#quickstart)
- [Configuration](#configuration)
- [Reverse Proxy](#reverse-proxy)
- [OIDC Single Sign-On Setup](#oidc-single-sign-on-setup)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Building from Source](#building-from-source)
- [Contributing](#contributing)
- [License](#license)

---

## Screenshots

| Grid Cards View | Command Palette |
|---|---|
| ![Grid Cards View](docs/screenshots/explorer-grid.png) | ![Command Palette](docs/screenshots/command-palette.png) |

| Code Editor | CSV Table Preview |
|---|---|
| ![Code Editor](docs/screenshots/editor-code.png) | ![CSV Table Preview](docs/screenshots/editor-csv-preview.png) |

| Appearance & Themes | Security & Admin Policies |
|---|---|
| ![Appearance & Themes](docs/screenshots/settings-appearance.png) | ![Security & Admin Policies](docs/screenshots/settings-security.png) |

---

## Features

### Architecture & Performance
- **Single-Binary Deployment:** The React frontend is compiled and embedded directly into the Rust executable via `rust-embed`, requiring zero external runtime dependencies.
- **Minimal Footprint:** Built with size and LTO optimizations (`opt-level = "z"`, `lto = "thin"`, stripped symbols) on an Alpine Linux base image.
- **Direct Disk Streaming:** Uploads and downloads stream directly to and from disk without buffering entire files in memory, supporting large transfers with minimal RAM usage.
- **HTTP Range Streaming:** Native `206 Partial Content` (RFC 7233) support for seeking in HTML5 video and audio playback.

### File Management & Navigation
- **Multiple Explorer Layouts:** Switch between Table, Grid Cards, and Compact List views.
- **Clipboard & Batch Operations:** Cut, copy, and paste files or folders across directories, duplicate items in place, or perform batch moves, deletes, and on-the-fly `.zip` downloads.
- **Drag-and-Drop:** Drag external files or entire folders (`webkitdirectory`) from your machine to upload, or drag items internally onto folders, sidebar entries, and breadcrumb segments to move them.
- **Upload Conflict Resolution:** Interactive prompt when uploading existing filenames with options to **Overwrite**, **Keep Both**, or **Skip Existing**.
- **Trash Bin (Soft Delete):** Deleted items are moved to `.arkfs_trash` with metadata tracking so they can be restored to their original paths or permanently purged.
- **Server-Side Archives:** Compress selected files and folders into `.zip` archives or extract `.zip`, `.tar`, `.tar.gz`, and `.tgz` archives directly on the server.

### Previews, Inspection & Search
- **Embedded Code & Text Editor:** Monaco-based editor with syntax highlighting for 80+ languages and in-browser editing.
- **Markdown & Tabular Previews:** Toggle between source editing and rendered **Markdown** previews or sortable **CSV / TSV** table previews.
- **Media Viewer:** Inline image lightbox with zoom, rotation, and sibling slideshow navigation, plus native PDF, video, and audio playback.
- **Properties & Integrity Verification:** Inspect recursive folder item counts and total sizes, and compute **SHA-256** and **MD5** checksums on demand.
- **Global Search & Command Palette:** Press `Ctrl+K` (or `Cmd+K`) to search filenames recursively across the storage root, search inside text file contents (`in:<query>` or 3+ character queries), and execute quick navigation or creation commands.

### Sharing, Security & Authentication
- **Public Share Links:** Generate tokenized `/s/:token` links with configurable expiration (`1h`, `24h`, `7d`, `30d`, or never), optional password protection, maximum download limits with live counters, and scannable QR codes.
- **Authentication Modes:**
  - **OpenID Connect (OIDC / OAuth2):** Automated discovery and PKCE (`S256`) for providers such as Authentik, Keycloak, and Authelia.
  - **Local Password:** Master administrator password authentication.
  - **Dual Mode:** Offer both SSO and local password login side by side.
  - **Public Mode:** Runs without authentication when neither method is configured.
- **Runtime Settings & Admin Policies:** Configure OIDC (with live status indicator and one-click callback URL copy), local password (with show/hide toggles and disable option), server default theme/layout, **read-only mode**, **trash auto-purge retention (days)**, **max upload file size (MB)**, **session TTL (days)**, and **Sign Out All Other Sessions** (epoch-based revocation) from the web UI, persisted in `.arkfs_config.json`.
- **Personalized Preferences & Backup:** Per-user settings in the **Preferences** tab cover default sort column/direction, hidden dotfiles visibility, relative vs. absolute date format, trash confirmation prompt, and Monaco editor defaults (font size, tab size, word wrap, minimap). Export and import themes, layout, custom VSCode themes, and preferences as JSON.
- **Themes, Typography & Glass Polish:** Monochrome signature theme (`arkfs-dark` / `arkfs-light`) alongside built-in and custom imported VSCode themes (`All`, `Dark`, `Light` filters), miniature System/Light/Dark preview cards, bundled UI and code fonts (**Montserrat**, **Inter**, **Plus Jakarta Sans**, **JetBrains Mono**, **Fira Code**, **Source Code Pro**) with live selectors, and live **Glass Opacity** translucency controls. Management actions (Search, Trash Bin, Public Shares, Settings & Admin) live directly in the top bar for quick access.
- **Path Traversal Protection:** Strict canonicalization and root-boundary validation reject unauthorized path references with `403 Forbidden`. Sessions use signed, `HttpOnly`, `SameSite=Lax` cookies.

---

## Resource Usage

Measured directly inside the container using Linux kernel counters (`/proc/1/status` for `VmRSS`, peak `VmHWM`, and `Threads`; cgroup v2 `memory.stat` and `cpu.stat` for anonymous heap and CPU usage) after a clean restart.

- **Docker image size:** `30.9 MB` (Alpine multi-stage build)
- **Binary size:** `10.2 MB` (includes embedded frontend assets)

| Scenario | Current RSS | Peak RSS (`VmHWM`) | Cgroup Anon RAM | Avg CPU (1 core = 100%) | Threads | Throughput / Time |
|---|---|---|---|---|---|---|
| **Idle (fresh boot)** | 3.85 MiB | 4.00 MiB | 0.91 MiB | ~1.4%\* | 6 | — |
| **Active browsing** (100 reqs: `/api/files` + `/api/system`) | 4.10 MiB | 4.30 MiB | 1.07 MiB | 11.3% | 6 | 100 reqs in 1,415 ms |
| **Concurrent burst** (100 parallel `/api/files`) | 12.52 MiB | 13.42 MiB | 9.61 MiB | 153.6% | 94 | 100 reqs in 143 ms |
| **100 MiB upload** (`POST /api/file/upload`) | 12.48 MiB | 13.76 MiB | 9.66 MiB | 20.1% | 94 | 96.5 MiB/s (1,036 ms) |
| **100 MiB download** (`GET /api/download`) | 12.48 MiB | 13.76 MiB | 9.65 MiB | 64.0% | 94 | 19.4 MiB/s (5,166 ms) |
| **Post-transfer idle** | 5.38 MiB | 13.76 MiB | 2.34 MiB | ~1.4%\* | 94 | — |

*\*Idle CPU includes the minor overhead of reading `/proc` and `/sys/fs/cgroup` via `docker exec`. Transfers were run sequentially with `curl` over localhost against a bind-mounted volume.*

Streaming a **100 MiB** file up and down increased peak RSS (`VmHWM`) by only **0.34 MiB** (`13.42` → `13.76 MiB`) while anonymous heap stayed flat (`9.61` → `9.66 MiB`), confirming direct disk streaming without buffering entire files in memory.

---

## Quickstart

### Docker Compose (Recommended)

Create a `docker-compose.yml` file:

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
      - SESSION_SECRET=replace_with_a_64_char_random_hex_string
      - AUTH_PASSWORD=replace_with_a_strong_password
    volumes:
      - /path/to/your/files:/data
```

Generate a secure `SESSION_SECRET` and start the container:

```bash
openssl rand -hex 32
docker compose up -d
```

ArkFS will be available at `http://localhost:8080`.

### Docker CLI

```bash
docker run -d \
  --name arkfs \
  --restart unless-stopped \
  -p 8080:8080 \
  -v /path/to/your/files:/data \
  -e AUTH_PASSWORD=replace_with_a_strong_password \
  -e SESSION_SECRET=$(openssl rand -hex 32) \
  ghcr.io/shadowoff09/arkfs:latest
```

---

## Configuration

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | TCP port the HTTP server binds to. |
| `ROOT_PATH` / `ROOT_DIR` | `./data` (`/data` in Docker) | Root directory exposed by the file manager. |
| `AUTH_PASSWORD` / `PASSWORD` | *(empty)* | Local administrator password. Takes precedence over `.arkfs_config.json`. |
| `SESSION_SECRET` | *(random per boot)* | Secret key used to sign session cookies. Set a persistent 64-character hex string in production. |
| `OIDC_ISSUER_URL` | *(empty)* | OIDC provider issuer URL (e.g., `https://auth.example.com/application/o/arkfs/`). |
| `OIDC_CLIENT_ID` | *(empty)* | OAuth2 / OIDC client ID. |
| `OIDC_CLIENT_SECRET` | *(empty)* | OAuth2 / OIDC client secret. |
| `OIDC_REDIRECT_URL` | *(auto)* | Explicit OIDC callback URL (e.g., `https://files.example.com/api/auth/oidc/callback`). |
| `RUST_LOG` | `arkfs=info,tower_http=info` | Tracing filter level (`error`, `warn`, `info`, `debug`, `trace`). |

### Container Tags

Official images are published to GitHub Container Registry (`ghcr.io/shadowoff09/arkfs`):

- `latest` — Latest build from `main`.
- `vX.Y.Z` — Specific semantic version release.
- `X.Y` — Latest patch release within a minor version.
- `X` — Latest release within a major version.

---

## Reverse Proxy

For production deployments, place ArkFS behind a reverse proxy with HTTPS enabled.

### Caddy

Caddy handles automatic TLS, streaming uploads/downloads, and forwarding headers out of the box:

```caddyfile
files.example.com {
    reverse_proxy arkfs:8080 {
        # Disable request buffering for large streaming uploads
        flush_interval -1
    }
}
```

### Nginx Proxy Manager

1. Open **Hosts > Proxy Hosts > Add Proxy Host**.
2. Configure the **Details** tab:
   - **Domain Names:** `files.example.com`
   - **Scheme:** `http`
   - **Forward Hostname / IP:** `arkfs` (or your host IP)
   - **Forward Port:** `8080`
   - Enable **Block Common Exploits** and **Websockets Support**.
3. Configure the **SSL** tab with a Let's Encrypt certificate and enable **Force SSL**.
4. In the **Advanced** tab, add the following to allow large streaming uploads without hitting Nginx's default 1 MB limit or buffering full files to disk:

```nginx
client_max_body_size 0;
proxy_request_buffering off;
proxy_buffering off;
proxy_read_timeout 3600s;
proxy_send_timeout 3600s;
```

> **Note:** When using OIDC SSO behind a reverse proxy, set `OIDC_REDIRECT_URL=https://files.example.com/api/auth/oidc/callback` if auto-detection doesn't match your public URL.

---

## OIDC Single Sign-On Setup

Example configuration using **Authentik** (similar steps apply to Keycloak and Authelia):

1. **Create an OAuth2/OpenID Provider:**
   - In the Authentik Admin interface, go to **Applications > Providers > Create** and select **OAuth2/OpenID Provider**.
   - Set **Client type** to `Confidential`.
   - Add the **Redirect URI**: `https://<your-arkfs-domain>/api/auth/oidc/callback`.
   - Select a signing key and save the provider.

2. **Create an Application:**
   - Go to **Applications > Applications > Create**, assign a name and slug (e.g., `arkfs`), and bind it to the provider created above.

3. **Configure ArkFS:**
   - Copy the **Client ID**, **Client Secret**, and **OpenID Configuration Issuer URL** into your environment:

```yaml
environment:
  - OIDC_ISSUER_URL=https://auth.example.com/application/o/arkfs/
  - OIDC_CLIENT_ID=your_client_id
  - OIDC_CLIENT_SECRET=your_client_secret
  - OIDC_REDIRECT_URL=https://files.example.com/api/auth/oidc/callback
  - SESSION_SECRET=your_64_char_random_hex_string
```

4. **Restart the service:**
   - Run `docker compose up -d`. ArkFS discovers endpoints via `/.well-known/openid-configuration` and displays the SSO login option.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+K` / `Cmd+K` | Open global search & command palette |
| `Ctrl+C` / `Cmd+C` | Copy selected items |
| `Ctrl+X` / `Cmd+X` | Cut selected items |
| `Ctrl+V` / `Cmd+V` | Paste items into the current folder |
| `F2` | Rename the selected item |
| `Ctrl+S` / `Cmd+S` | Save current file in the code editor |
| `Alt+Left` / `Alt+Right` | Navigate back / forward in folder history |
| `Esc` | Clear current selection |

A full categorized reference is also available inside the app under **Settings > Shortcuts**.

---

## Building from Source

### Prerequisites
- **Rust** (stable toolchain, edition 2021)
- **Node.js** 20+ and **npm**

### Development Setup

1. **Build or run the frontend:**

```bash
cd web
npm install
npm run dev
```

For production embedding, build the static assets first (`src/main.rs` embeds `web/dist/`):

```bash
cd web
npm run build
```

2. **Run the Rust backend:**

```bash
cargo run
```

By default, the backend serves on `http://localhost:8080` and exposes `./data`. You can override these with environment variables:

```bash
PORT=8080 ROOT_PATH=./test-data AUTH_PASSWORD=admin123 cargo run
```

### Building the Docker Image Locally

```bash
docker build -t arkfs:local .
docker run -d --name arkfs -p 8080:8080 -v "$(pwd)/data:/data" -e AUTH_PASSWORD=admin123 arkfs:local
```

---

## Contributing

Contributions are welcome. To keep the codebase clean and predictable, please follow the workflow below.

### Project Structure

```text
.
├── src/
│   ├── main.rs        # Axum router, startup configuration, embedded asset serving
│   ├── auth.rs        # Password, OIDC PKCE flow, signed cookie middleware, admin settings
│   ├── config.rs      # Persistent runtime config (.arkfs_config.json) and share models
│   └── files.rs       # File operations, streaming, search, archives, trash, shares
├── web/
│   ├── src/
│   │   ├── components/  # UI modals, explorer views, command palette, navigation
│   │   ├── styles/      # Shared explorer and layout stylesheets
│   │   ├── themes/      # Custom theme extensions
│   │   ├── types/       # Shared TypeScript interfaces
│   │   └── utils/       # Formatting, font, theme, and user preference helpers
│   └── package.json
├── Dockerfile
└── Cargo.toml
```

### Guidelines

1. **Fork and Branch:** Create a descriptive feature or fix branch from `main` (e.g., `feat/webdav-support` or `fix/range-header`).
2. **Backend Standards:**
   - Ensure all new file routes validate paths through the existing root-canonicalization helpers to prevent directory traversal.
   - Keep memory usage bounded—prefer `tokio::io` streaming over reading full files into memory.
   - Run `cargo fmt` and `cargo clippy` before submitting.
3. **Frontend Standards:**
   - Use `@astryxdesign/core` components and design tokens rather than raw HTML layout elements or hardcoded color/spacing values.
   - Verify TypeScript compilation and Vite bundling with `npm run build` inside `web/`.
4. **Testing Your Changes:**
   - Verify both the backend compilation and embedded frontend bundle end-to-end (e.g., via `docker build` if testing in a container).
5. **Pull Requests:**
   - Keep PRs focused on a single concern.
   - Include a clear summary of the motivation, implementation details, and any new environment variables or configuration changes.

---

## Support

If ArkFS is useful to your homelab or team, consider supporting its development:

[![Sponsor on GitHub](https://img.shields.io/badge/Sponsor%20shadowoff09-GitHub%20Sponsors-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/shadowoff09)

---

## License

Licensed under the [MIT License](LICENSE).
