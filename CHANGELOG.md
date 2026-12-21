# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.4.0] - 2026-12-21

### Added
- **Typography & Live Font Selectors:** Bundled `@fontsource` fonts (`Montserrat`, `Inter`, `Plus Jakarta Sans`, `JetBrains Mono`, `Fira Code`, `Source Code Pro`) with **Montserrat** as the default UI font and live **UI Font** / **Code Editor Font** selectors in **Appearance** settings.
- **Live Glass Opacity & Blur:** Wired the **Glass Opacity** slider in **Appearance** settings to live CSS variables (`--arkfs-glass-opacity`, `--arkfs-glass-blur`, `--arkfs-backdrop-blur`) across modals, dialog backdrops, and floating docks (`SelectionDock`).
- **Theme Preview Cards & Responsive Settings:** Widened the Settings modal (`min(96vw, 1160px)`) with miniature **System**, **Light**, and **Dark** theme preview cards and responsive mobile tab navigation (`<768px`).
- **Unified Modal Header:** Added [`ModalHeader`](web/src/components/ModalHeader.tsx) for consistent, lightweight headers across all application modals.

### Changed
- **Monochrome Signature Theme:** Switched the default theme (`arkfs-dark` / `arkfs-light`) to a monochrome palette, purging blue accents from info banners, selection states, and UI controls, and updated the backend default in `src/config.rs` to `arkfs-dark`.
- **Dark-Mode Borders & Explorer Density:** Softened dark-mode input/control borders (`--color-border-control`) and compacted file / "Select All" checkboxes in the file explorer.
- **About & System Cleanup:** Removed the redundant Architecture & Runtime card from **About & System** and updated repository/release links to `shadowoff09/arkfs`.
- **Documentation & Showcase:** Refreshed all 7 screenshots in `docs/screenshots/` to reflect the updated UI.

### Fixed
- **Settings Modal Border & Glass Consistency:** Removed the inset ring from `--shadow-high` and applied an explicit `1px` border on `dialog[open]` with transparent sidebar/mobile-tab backgrounds so the rounded border wraps evenly around the entire modal.

## [0.3.0] - 2026-12-20

First tagged release of ArkFS, consolidating the full feature set built on Rust (Axum/Tokio) and React 19 with `@astryxdesign/core`.

### Added
- **Trash Bin (Soft Delete):** Moved deleted items to `.arkfs_trash` with metadata tracking, restore to original path, and manual/auto-purge retention policies.
- **Rich File Previews:** Added rendered Markdown previews, sortable CSV/TSV table previews, and enhanced inline media viewing.
- **Global Search & Content Search:** Recursive filename search and in-file text search (`in:<query>` or 3+ character queries) via the `Ctrl+K` / `Cmd+K` command palette.
- **Folder Stats & Checksums:** Recursive folder item counts/sizes and on-demand SHA-256 / MD5 checksum calculation.
- **Upload Conflict Handling & Limits:** Interactive conflict prompt (**Overwrite**, **Keep Both**, **Skip Existing**) and configurable max upload file size.
- **Admin Policies & Security:** Runtime settings for read-only mode, trash retention days, max upload size (MB), session TTL (days), and epoch-based **Sign Out All Other Sessions**.
- **Public Share Links Upgrades:** Download limits with live counters and client-side scannable QR codes alongside expiration and optional passwords.
- **Per-User Preferences & Backup:** Explorer and Monaco editor defaults (sort, dotfiles, date format, trash prompt, font size, tab size, word wrap, minimap) with JSON export/import.
- **Update Checker & Settings UI:** In-app version update checker, repository link, categorized keyboard shortcuts reference, and improved theme filtering (`All`, `Dark`, `Light`).
- **Documentation & Benchmarks:** Desktop screenshots in `docs/screenshots/`, verified container resource usage benchmarks, Caddy and Nginx Proxy Manager reverse proxy guides, badges, and GitHub Sponsors section.

### Changed
- Migrated frontend to **React 19** and the **`@astryxdesign/core`** design system.
- Consolidated management actions (Search, Trash Bin, Public Shares, Settings & Admin) into the top navigation bar.
- Polished themes, context menus, navigation, editor chrome, and dialog spacing for WCAG contrast and consistency.
- Synchronized application version dynamically from `Cargo.toml` / package metadata.
- Targeted `linux/amd64` in CI and optimized frontend bundling with `manualChunks` to reduce build time and memory usage.

### Fixed
- Corrected dialog layout spacing and header composition.
- Enabled the `disk` feature for `sysinfo` and removed unused imports/dependencies.
- Resolved CI Docker registry mirror and runner credential issues.

## [0.2.0] - Pre-tag History

### Added
- Media streaming preview with HTTP Range (`206 Partial Content`) support.
- Batch file operations, server-side archive compression/extraction (`.zip`, `.tar`, `.tar.gz`, `.tgz`), command palette, and tokenized public share links.
- In-app runtime settings, OIDC SSO configuration, multiple explorer layouts, and VSCode theme support.

### Changed
- Refactored the frontend to React + Vite with the embedded Monaco code editor.

## [0.1.0] - Initial Implementation

### Added
- Single-binary Rust (Axum + Tokio) file manager with embedded frontend (`rust-embed`).
- OpenID Connect (OIDC) SSO with PKCE, local password auth, and signed session cookies.
- Direct disk streaming uploads/downloads and path traversal protection.
- Multi-stage Alpine Dockerfile and GHCR CI/CD release workflow.

[Unreleased]: https://github.com/shadowoff09/arkfs/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/shadowoff09/arkfs/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/shadowoff09/arkfs/releases/tag/v0.3.0
