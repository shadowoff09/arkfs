mod auth;
mod config;
mod files;

use axum::{
    body::Body,
    http::{header, StatusCode, Uri},
    middleware,
    response::{IntoResponse, Response},
    routing::{delete, get, post},
    Router,
};
use axum_extra::extract::cookie::Key;
use mime_guess::from_path;
use rust_embed::RustEmbed;
use std::{net::SocketAddr, ops::Deref, path::PathBuf, sync::Arc};
use tokio::fs;
use tokio::sync::RwLock;
use tower_http::compression::CompressionLayer;
use tower_http::trace::TraceLayer;
use tracing::info;

#[derive(RustEmbed)]
#[folder = "web/dist/"]
struct Assets;

pub struct AppStateInner {
    pub root_dir: PathBuf,
    pub password: Option<String>,
    pub oidc: Option<auth::OidcConfig>,
    pub cookie_key: Key,
    pub http_client: reqwest::Client,
    pub settings: config::AppSettings,
    pub port: u16,
}

pub struct AppState {
    pub inner: RwLock<AppStateInner>,
}

impl Deref for AppState {
    type Target = RwLock<AppStateInner>;
    fn deref(&self) -> &Self::Target {
        &self.inner
    }
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "arkfs=info,tower_http=info".into()),
        )
        .compact()
        .init();

    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(8080);

    let raw_root = std::env::var("ROOT_PATH")
        .or_else(|_| std::env::var("ROOT_DIR"))
        .unwrap_or_else(|_| "./data".to_string());

    let root_path = PathBuf::from(&raw_root);
    if !root_path.exists() {
        fs::create_dir_all(&root_path)
            .await
            .expect("Failed to create root directory");
    }

    let root_dir = root_path
        .canonicalize()
        .expect("Failed to canonicalize root directory");

    // Load persisted runtime configuration
    let settings = config::load_settings(&root_dir).await;

    // Resolve password: env var takes precedence, fallback to persisted settings
    let password = std::env::var("AUTH_PASSWORD")
        .or_else(|_| std::env::var("PASSWORD"))
        .ok()
        .filter(|p| !p.trim().is_empty())
        .or_else(|| settings.auth.admin_password.clone());

    let http_client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .build()
        .expect("Failed to create HTTP client");

    // OIDC discovery: env vars take precedence, fallback to persisted settings
    let oidc_issuer = std::env::var("OIDC_ISSUER_URL")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .or_else(|| settings.auth.oidc_issuer_url.clone());

    let oidc_client_id = std::env::var("OIDC_CLIENT_ID")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .or_else(|| settings.auth.oidc_client_id.clone());

    let oidc_client_secret = std::env::var("OIDC_CLIENT_SECRET")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .or_else(|| settings.auth.oidc_client_secret.clone());

    let oidc_redirect_url = std::env::var("OIDC_REDIRECT_URL")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .or_else(|| settings.auth.oidc_redirect_url.clone());

    let oidc_config = if let (Some(issuer), Some(client_id), Some(client_secret)) =
        (oidc_issuer, oidc_client_id, oidc_client_secret)
    {
        info!("Discovering OIDC endpoints at {}...", issuer);
        let redirect = oidc_redirect_url
            .unwrap_or_else(|| format!("http://localhost:{}/api/auth/oidc/callback", port));
        let discovered =
            auth::discover_oidc(&http_client, &issuer, client_id, client_secret, redirect).await;
        if discovered.is_some() {
            info!("OIDC endpoints discovered successfully");
        }
        discovered
    } else {
        None
    };

    let cookie_key = auth::derive_cookie_key(std::env::var("SESSION_SECRET").ok());

    let state_inner = AppStateInner {
        root_dir: root_dir.clone(),
        password: password.clone(),
        oidc: oidc_config.clone(),
        cookie_key,
        http_client,
        settings,
        port,
    };

    let state = Arc::new(AppState {
        inner: RwLock::new(state_inner),
    });

    info!("--------------------------------------------------");
    info!("ArkFS File Browser v{}", env!("CARGO_PKG_VERSION"));
    info!("Root directory: {}", root_dir.display());
    info!(
        "Password auth:  {}",
        if password.is_some() { "Enabled" } else { "Disabled" }
    );
    info!(
        "OIDC SSO auth:  {}",
        if oidc_config.is_some() { "Enabled" } else { "Disabled" }
    );
    info!("Listening on:   http://0.0.0.0:{}", port);
    info!("--------------------------------------------------");

    let auth_routes = Router::new()
        .route("/config", get(auth::auth_config_handler))
        .route("/login", post(auth::auth_login_password_handler))
        .route("/logout", post(auth::auth_logout_handler))
        .route("/oidc/login", get(auth::auth_oidc_login_handler))
        .route("/oidc/callback", get(auth::auth_oidc_callback_handler));

    let admin_routes = Router::new()
        .route("/settings", get(auth::admin_get_settings_handler))
        .route("/oidc", post(auth::admin_update_oidc_handler))
        .route("/password", post(auth::admin_update_password_handler))
        .route("/preferences", post(auth::admin_update_preferences_handler))
        .route("/policies", post(auth::admin_update_policies_handler))
        .route("/sessions/revoke", post(auth::admin_revoke_sessions_handler));

    let file_routes = Router::new()
        .route("/files", get(files::list_files))
        .route(
            "/content",
            get(files::get_file_content).put(files::save_file_content),
        )
        .route("/upload", post(files::upload_file))
        .route("/file/upload", post(files::upload_file))
        .route("/download", get(files::download_file))
        .route("/stream", get(files::stream_file))
        .route("/mkdir", post(files::create_directory))
        .route("/rename", post(files::rename_item))
        .route("/delete", delete(files::delete_item))
        .route("/search", get(files::search_files))
        .route("/info", get(files::get_file_info))
        .route("/metrics", get(files::get_system_metrics))
        .route("/batch/delete", post(files::batch_delete))
        .route("/batch/move", post(files::batch_move))
        .route("/batch/copy", post(files::batch_copy))
        .route("/batch/zip", post(files::batch_zip))
        .route("/archive/compress", post(files::compress_to_server))
        .route("/archive/extract", post(files::extract_archive))
        .route("/trash", get(files::list_trash))
        .route("/trash/restore", post(files::restore_trash))
        .route("/trash/empty", post(files::empty_trash))
        .route("/shares", get(files::list_shares).post(files::create_share))
        .route("/shares/:token", delete(files::delete_share));

    let app = Router::new()
        .route("/s/:token", get(files::public_share_handler))
        .nest("/api/auth", auth_routes)
        .nest("/api/admin", admin_routes)
        .nest("/api", file_routes)
        .fallback(serve_embedded_asset)
        .layer(middleware::from_fn_with_state(
            state.clone(),
            auth::auth_middleware,
        ))
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

// Serve embedded UI assets with SPA fallback
async fn serve_embedded_asset(uri: Uri) -> impl IntoResponse {
    let mut path = uri.path().trim_start_matches('/').to_string();

    if path.is_empty() {
        path = "index.html".to_string();
    }

    match Assets::get(&path) {
        Some(content) => {
            let mime = from_path(&path).first_or_octet_stream();
            let cache_control = if path.starts_with("assets/") {
                "public, max-age=31536000, immutable"
            } else {
                "no-cache"
            };
            Response::builder()
                .header(header::CONTENT_TYPE, mime.as_ref())
                .header(header::CACHE_CONTROL, cache_control)
                .body(Body::from(content.data.into_owned()))
                .unwrap()
        }
        None => {
            if let Some(content) = Assets::get("index.html") {
                Response::builder()
                    .header(header::CONTENT_TYPE, "text/html; charset=utf-8")
                    .header(header::CACHE_CONTROL, "no-cache")
                    .body(Body::from(content.data.into_owned()))
                    .unwrap()
            } else {
                Response::builder()
                    .status(StatusCode::NOT_FOUND)
                    .body(Body::from("Asset not found"))
                    .unwrap()
            }
        }
    }
}
