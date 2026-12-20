use axum::{
    body::Body,
    extract::{Query, State},
    http::{header, HeaderMap, Method, StatusCode},
    middleware::Next,
    response::{IntoResponse, Redirect, Response},
    Json,
};
use axum_extra::extract::cookie::{Cookie, Key, SameSite, SignedCookieJar};
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use rand::RngCore;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::sync::Arc;
use tracing::error;

use crate::config::save_settings;
use crate::AppState;

pub const SESSION_COOKIE: &str = "arkfs_session";
const OIDC_STATE_COOKIE: &str = "arkfs_oidc_state";
const OIDC_VERIFIER_COOKIE: &str = "arkfs_oidc_verifier";

#[derive(Clone, Debug, Deserialize)]
pub struct OidcDiscovery {
    pub authorization_endpoint: String,
    pub token_endpoint: String,
    #[serde(default)]
    pub userinfo_endpoint: Option<String>,
}

#[derive(Clone)]
pub struct OidcConfig {
    pub issuer_url: String,
    pub client_id: String,
    pub client_secret: String,
    pub redirect_url: String,
    pub discovery: OidcDiscovery,
}

#[derive(Serialize)]
pub struct AuthConfigResponse {
    pub oidc_enabled: bool,
    pub password_enabled: bool,
    pub authenticated: bool,
    pub username: Option<String>,
    pub is_admin: bool,
    pub default_theme: String,
    pub default_layout: String,
    pub read_only: bool,
    pub max_upload_mb: Option<u64>,
}

#[derive(Deserialize)]
pub struct LoginPasswordRequest {
    pub password: String,
}

#[derive(Deserialize)]
pub struct OidcCallbackQuery {
    pub code: Option<String>,
    pub state: Option<String>,
    pub error: Option<String>,
    pub error_description: Option<String>,
}

#[derive(Deserialize)]
struct TokenResponse {
    #[allow(dead_code)]
    access_token: Option<String>,
    id_token: Option<String>,
    #[allow(dead_code)]
    token_type: Option<String>,
}

#[derive(Serialize)]
pub struct AdminSettingsResponse {
    pub oidc_issuer_url: Option<String>,
    pub oidc_client_id: Option<String>,
    pub oidc_redirect_url: Option<String>,
    pub oidc_configured: bool,
    pub password_configured: bool,
    pub default_theme: String,
    pub default_layout: String,
    pub read_only: bool,
    pub trash_retention_days: Option<u64>,
    pub max_upload_mb: Option<u64>,
    pub session_ttl_days: u64,
}

#[derive(Deserialize)]
pub struct UpdateOidcRequest {
    pub issuer_url: String,
    pub client_id: String,
    pub client_secret: Option<String>,
    pub redirect_url: Option<String>,
}

#[derive(Deserialize)]
pub struct UpdatePasswordRequest {
    pub new_password: String,
}

#[derive(Deserialize)]
pub struct UpdatePreferencesRequest {
    pub default_theme: Option<String>,
    pub default_layout: Option<String>,
}

#[derive(Deserialize)]
pub struct UpdatePoliciesRequest {
    pub read_only: Option<bool>,
    pub trash_retention_days: Option<Option<u64>>,
    pub max_upload_mb: Option<Option<u64>>,
    pub session_ttl_days: Option<u64>,
}

fn parse_session_cookie(val: &str, current_epoch: u64) -> Option<String> {
    if val.is_empty() {
        return None;
    }
    if let Some((epoch_str, user)) = val.split_once(':') {
        if let Ok(epoch) = epoch_str.parse::<u64>() {
            if epoch == current_epoch && !user.is_empty() {
                return Some(user.to_string());
            }
        }
        None
    } else if current_epoch == 0 {
        Some(val.to_string())
    } else {
        None
    }
}

fn format_session_cookie(epoch: u64, user: &str) -> String {
    format!("{}:{}", epoch, user)
}

pub fn derive_cookie_key(secret: Option<String>) -> Key {
    if let Some(secret) = secret {
        if secret.len() >= 64 {
            Key::from(secret.as_bytes())
        } else {
            let mut hasher = Sha256::new();
            hasher.update(secret.as_bytes());
            let hash = hasher.finalize();
            let mut key_bytes = [0u8; 64];
            key_bytes[..32].copy_from_slice(&hash);
            key_bytes[32..].copy_from_slice(&hash);
            Key::from(&key_bytes)
        }
    } else {
        Key::generate()
    }
}

pub async fn discover_oidc(
    http_client: &reqwest::Client,
    issuer: &str,
    client_id: String,
    client_secret: String,
    redirect_url: String,
) -> Option<OidcConfig> {
    let clean_issuer = issuer.trim_end_matches('/');
    let discovery_url = format!("{}/.well-known/openid-configuration", clean_issuer);

    match http_client.get(&discovery_url).send().await {
        Ok(resp) if resp.status().is_success() => match resp.json::<OidcDiscovery>().await {
            Ok(discovery) => Some(OidcConfig {
                issuer_url: clean_issuer.to_string(),
                client_id,
                client_secret,
                redirect_url,
                discovery,
            }),
            Err(e) => {
                error!("Failed to parse openid-configuration: {}", e);
                None
            }
        },
        Ok(resp) => {
            error!("OIDC discovery returned HTTP {}", resp.status());
            None
        }
        Err(e) => {
            error!("Failed to reach OIDC_ISSUER_URL ({}): {}", discovery_url, e);
            None
        }
    }
}

fn generate_random_token(len: usize) -> String {
    let mut bytes = vec![0u8; len];
    rand::thread_rng().fill_bytes(&mut bytes);
    URL_SAFE_NO_PAD.encode(&bytes)
}

// Authentication middleware
pub async fn auth_middleware(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    req: axum::extract::Request,
    next: Next,
) -> Response {
    let path = req.uri().path().to_string();
    let method = req.method().clone();

    // Check if auth is configured
    let state_lock = state.read().await;
    let auth_required = state_lock.password.is_some() || state_lock.oidc.is_some();
    let cookie_key = state_lock.cookie_key.clone();
    let expected_password = state_lock.password.clone();
    let read_only = state_lock.settings.read_only;
    let session_epoch = state_lock.settings.session_epoch;
    drop(state_lock);

    if read_only
        && path.starts_with("/api/")
        && !path.starts_with("/api/auth/")
        && !path.starts_with("/api/admin/")
        && path != "/api/batch/zip"
        && matches!(method, Method::POST | Method::PUT | Method::DELETE | Method::PATCH)
    {
        return Response::builder()
            .status(StatusCode::FORBIDDEN)
            .header(header::CONTENT_TYPE, "application/json")
            .body(Body::from(r#"{"error":"Instance is in read-only mode"}"#))
            .unwrap();
    }

    if !auth_required {
        return next.run(req).await;
    }

    if path.starts_with("/api/auth/") || path.starts_with("/s/") || !path.starts_with("/api/") {
        return next.run(req).await;
    }

    let jar = SignedCookieJar::from_headers(&headers, cookie_key);
    if let Some(cookie) = jar.get(SESSION_COOKIE) {
        if parse_session_cookie(cookie.value(), session_epoch).is_some() {
            return next.run(req).await;
        }
    }

    if let Some(expected_pass) = &expected_password {
        if let Some(auth_val) = headers.get("X-Password").and_then(|h| h.to_str().ok()) {
            if auth_val == expected_pass {
                return next.run(req).await;
            }
        }

        if let Some(auth_header) = headers.get(header::AUTHORIZATION).and_then(|h| h.to_str().ok()) {
            if let Some(bearer) = auth_header.strip_prefix("Bearer ") {
                if bearer == expected_pass {
                    return next.run(req).await;
                }
            } else if let Some(basic) = auth_header.strip_prefix("Basic ") {
                if let Ok(decoded) = URL_SAFE_NO_PAD
                    .decode(basic)
                    .or_else(|_| base64::engine::general_purpose::STANDARD.decode(basic))
                {
                    if let Ok(text) = String::from_utf8(decoded) {
                        let pass = text.split_once(':').map(|(_, p)| p).unwrap_or(&text);
                        if pass == expected_pass {
                            return next.run(req).await;
                        }
                    }
                }
            }
        }
    }

    Response::builder()
        .status(StatusCode::UNAUTHORIZED)
        .header(header::CONTENT_TYPE, "application/json")
        .body(Body::from(r#"{"error":"Unauthorized"}"#))
        .unwrap()
}

pub async fn auth_config_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Json<AuthConfigResponse> {
    let state_lock = state.read().await;
    let jar = SignedCookieJar::from_headers(&headers, state_lock.cookie_key.clone());
    let session_epoch = state_lock.settings.session_epoch;
    let mut authenticated = false;
    let mut username = None;

    if let Some(cookie) = jar.get(SESSION_COOKIE) {
        if let Some(user) = parse_session_cookie(cookie.value(), session_epoch) {
            authenticated = true;
            username = Some(user);
        }
    }

    if state_lock.password.is_none() && state_lock.oidc.is_none() {
        authenticated = true;
        username = Some("public".to_string());
    }

    let is_admin = authenticated;
    let default_theme = state_lock.settings.default_theme.clone();
    let default_layout = state_lock.settings.default_layout.clone();
    let read_only = state_lock.settings.read_only;
    let max_upload_mb = state_lock.settings.max_upload_mb;

    Json(AuthConfigResponse {
        oidc_enabled: state_lock.oidc.is_some(),
        password_enabled: state_lock.password.is_some(),
        authenticated,
        username,
        is_admin,
        default_theme,
        default_layout,
        read_only,
        max_upload_mb,
    })
}

pub async fn auth_login_password_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(payload): Json<LoginPasswordRequest>,
) -> Result<(SignedCookieJar, StatusCode), (StatusCode, &'static str)> {
    let state_lock = state.read().await;
    let expected = state_lock
        .password
        .clone()
        .ok_or((StatusCode::BAD_REQUEST, "Password auth not enabled"))?;
    let cookie_key = state_lock.cookie_key.clone();
    let session_ttl_days = state_lock.settings.session_ttl_days.max(1) as i64;
    let session_epoch = state_lock.settings.session_epoch;
    drop(state_lock);

    if payload.password == expected {
        let jar = SignedCookieJar::from_headers(&headers, cookie_key);
        let mut cookie = Cookie::new(SESSION_COOKIE, format_session_cookie(session_epoch, "admin"));
        cookie.set_path("/");
        cookie.set_http_only(true);
        cookie.set_same_site(SameSite::Lax);
        cookie.set_max_age(time::Duration::days(session_ttl_days));

        Ok((jar.add(cookie), StatusCode::OK))
    } else {
        Err((StatusCode::UNAUTHORIZED, "Invalid password"))
    }
}

pub async fn auth_logout_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> (SignedCookieJar, StatusCode) {
    let state_lock = state.read().await;
    let jar = SignedCookieJar::from_headers(&headers, state_lock.cookie_key.clone());
    drop(state_lock);

    let mut cookie = Cookie::new(SESSION_COOKIE, "");
    cookie.set_path("/");
    cookie.set_http_only(true);
    cookie.set_same_site(SameSite::Lax);
    cookie.set_max_age(time::Duration::seconds(0));

    (jar.remove(cookie), StatusCode::OK)
}

// OIDC authorization redirect with PKCE (S256)
pub async fn auth_oidc_login_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Result<(SignedCookieJar, Redirect), (StatusCode, &'static str)> {
    let state_lock = state.read().await;
    let oidc = state_lock
        .oidc
        .clone()
        .ok_or((StatusCode::BAD_REQUEST, "OIDC not configured"))?;
    let cookie_key = state_lock.cookie_key.clone();
    drop(state_lock);

    let state_param = generate_random_token(32);
    let code_verifier = generate_random_token(48);

    let mut hasher = Sha256::new();
    hasher.update(code_verifier.as_bytes());
    let code_challenge = URL_SAFE_NO_PAD.encode(hasher.finalize());

    let auth_url = format!(
        "{}?response_type=code&client_id={}&redirect_uri={}&scope=openid%20profile%20email&state={}&code_challenge={}&code_challenge_method=S256",
        oidc.discovery.authorization_endpoint,
        urlencoding::encode(&oidc.client_id),
        urlencoding::encode(&oidc.redirect_url),
        urlencoding::encode(&state_param),
        urlencoding::encode(&code_challenge),
    );

    let jar = SignedCookieJar::from_headers(&headers, cookie_key);

    let mut c_state = Cookie::new(OIDC_STATE_COOKIE, state_param);
    c_state.set_path("/");
    c_state.set_http_only(true);
    c_state.set_same_site(SameSite::Lax);
    c_state.set_max_age(time::Duration::minutes(5));

    let mut c_verifier = Cookie::new(OIDC_VERIFIER_COOKIE, code_verifier);
    c_verifier.set_path("/");
    c_verifier.set_http_only(true);
    c_verifier.set_same_site(SameSite::Lax);
    c_verifier.set_max_age(time::Duration::minutes(5));

    let updated_jar = jar.add(c_state).add(c_verifier);

    Ok((updated_jar, Redirect::temporary(&auth_url)))
}

// OIDC token callback
pub async fn auth_oidc_callback_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<OidcCallbackQuery>,
) -> Result<(SignedCookieJar, Redirect), Response> {
    let state_lock = state.read().await;
    let oidc = match &state_lock.oidc {
        Some(o) => o.clone(),
        None => return Err((StatusCode::BAD_REQUEST, "OIDC not configured").into_response()),
    };
    let cookie_key = state_lock.cookie_key.clone();
    let http_client = state_lock.http_client.clone();
    drop(state_lock);

    if let Some(err) = query.error {
        let desc = query.error_description.unwrap_or_default();
        return Err(Response::builder()
            .status(StatusCode::BAD_REQUEST)
            .body(Body::from(format!("OIDC error: {} ({})", err, desc)))
            .unwrap());
    }

    let code = match query.code {
        Some(c) => c,
        None => return Err((StatusCode::BAD_REQUEST, "Missing OIDC code").into_response()),
    };

    let query_state = match query.state {
        Some(s) => s,
        None => return Err((StatusCode::BAD_REQUEST, "Missing OIDC state").into_response()),
    };

    let jar = SignedCookieJar::from_headers(&headers, cookie_key);

    let cookie_state = jar.get(OIDC_STATE_COOKIE).map(|c| c.value().to_string());
    if cookie_state.as_deref() != Some(&query_state) {
        return Err((StatusCode::FORBIDDEN, "Invalid or expired OIDC state").into_response());
    }

    let code_verifier = match jar.get(OIDC_VERIFIER_COOKIE) {
        Some(c) => c.value().to_string(),
        None => return Err((StatusCode::BAD_REQUEST, "Missing or expired PKCE verifier").into_response()),
    };

    let params = [
        ("grant_type", "authorization_code"),
        ("client_id", &oidc.client_id),
        ("client_secret", &oidc.client_secret),
        ("code", &code),
        ("redirect_uri", &oidc.redirect_url),
        ("code_verifier", &code_verifier),
    ];

    let resp = match http_client
        .post(&oidc.discovery.token_endpoint)
        .form(&params)
        .send()
        .await
    {
        Ok(r) => r,
        Err(e) => {
            error!("Failed to reach token endpoint: {}", e);
            return Err((StatusCode::INTERNAL_SERVER_ERROR, "SSO connection failed").into_response());
        }
    };

    if !resp.status().is_success() {
        let err_text = resp.text().await.unwrap_or_default();
        error!("Token exchange failed: {}", err_text);
        return Err((StatusCode::UNAUTHORIZED, "OIDC authentication rejected").into_response());
    }

    let token_data: TokenResponse = match resp.json().await {
        Ok(t) => t,
        Err(e) => {
            error!("Failed to parse token response: {}", e);
            return Err((StatusCode::INTERNAL_SERVER_ERROR, "Invalid token response").into_response());
        }
    };

    let mut session_user = "sso_user".to_string();

    if let Some(id_token) = &token_data.id_token {
        if let Some(payload_part) = id_token.split('.').nth(1) {
            if let Ok(decoded) = URL_SAFE_NO_PAD
                .decode(payload_part)
                .or_else(|_| base64::engine::general_purpose::STANDARD.decode(payload_part))
            {
                if let Ok(val) = serde_json::from_slice::<serde_json::Value>(&decoded) {
                    if let Some(name) = val
                        .get("preferred_username")
                        .or_else(|| val.get("name"))
                        .or_else(|| val.get("email"))
                        .and_then(|v| v.as_str())
                    {
                        session_user = name.to_string();
                    }
                }
            }
        }
    }

    let (session_ttl_days, session_epoch) = {
        let state_lock = state.read().await;
        (
            state_lock.settings.session_ttl_days.max(1) as i64,
            state_lock.settings.session_epoch,
        )
    };

    let mut sess_cookie = Cookie::new(
        SESSION_COOKIE,
        format_session_cookie(session_epoch, &session_user),
    );
    sess_cookie.set_path("/");
    sess_cookie.set_http_only(true);
    sess_cookie.set_same_site(SameSite::Lax);
    sess_cookie.set_max_age(time::Duration::days(session_ttl_days));

    let clean_jar = jar
        .remove(Cookie::from(OIDC_STATE_COOKIE))
        .remove(Cookie::from(OIDC_VERIFIER_COOKIE))
        .add(sess_cookie);

    Ok((clean_jar, Redirect::to("/")))
}

// ---------------------------------------------------------------------
// In-App Admin Dashboard Handlers
// ---------------------------------------------------------------------

pub async fn admin_get_settings_handler(
    State(state): State<Arc<AppState>>,
) -> Json<AdminSettingsResponse> {
    let state_lock = state.read().await;
    let settings = &state_lock.settings;

    let oidc_issuer_url = settings
        .auth
        .oidc_issuer_url
        .clone()
        .or_else(|| state_lock.oidc.as_ref().map(|o| o.issuer_url.clone()));

    let oidc_client_id = settings
        .auth
        .oidc_client_id
        .clone()
        .or_else(|| state_lock.oidc.as_ref().map(|o| o.client_id.clone()));

    let oidc_redirect_url = settings
        .auth
        .oidc_redirect_url
        .clone()
        .or_else(|| state_lock.oidc.as_ref().map(|o| o.redirect_url.clone()));

    Json(AdminSettingsResponse {
        oidc_issuer_url,
        oidc_client_id,
        oidc_redirect_url,
        oidc_configured: state_lock.oidc.is_some(),
        password_configured: state_lock.password.is_some(),
        default_theme: settings.default_theme.clone(),
        default_layout: settings.default_layout.clone(),
        read_only: settings.read_only,
        trash_retention_days: settings.trash_retention_days,
        max_upload_mb: settings.max_upload_mb,
        session_ttl_days: settings.session_ttl_days.max(1),
    })
}

pub async fn admin_update_oidc_handler(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<UpdateOidcRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let (http_client, port, root_dir) = {
        let state_lock = state.read().await;
        (state_lock.http_client.clone(), state_lock.port, state_lock.root_dir.clone())
    };

    let redirect_url = payload
        .redirect_url
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| format!("http://localhost:{}/api/auth/oidc/callback", port));

    let client_secret = if let Some(s) = payload.client_secret.filter(|s| !s.trim().is_empty()) {
        s
    } else {
        let state_lock = state.read().await;
        state_lock
            .oidc
            .as_ref()
            .map(|o| o.client_secret.clone())
            .or_else(|| state_lock.settings.auth.oidc_client_secret.clone())
            .ok_or((StatusCode::BAD_REQUEST, "Client Secret is required".to_string()))?
    };

    let discovered = discover_oidc(
        &http_client,
        &payload.issuer_url,
        payload.client_id.clone(),
        client_secret.clone(),
        redirect_url.clone(),
    )
    .await
    .ok_or((
        StatusCode::BAD_REQUEST,
        "Failed to discover OIDC provider. Please verify the Issuer URL.".to_string(),
    ))?;

    let mut state_lock = state.write().await;
    state_lock.oidc = Some(discovered);
    state_lock.settings.auth.oidc_issuer_url = Some(payload.issuer_url);
    state_lock.settings.auth.oidc_client_id = Some(payload.client_id);
    state_lock.settings.auth.oidc_client_secret = Some(client_secret);
    state_lock.settings.auth.oidc_redirect_url = Some(redirect_url);

    if let Err(e) = save_settings(&root_dir, &state_lock.settings).await {
        return Err((StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save settings: {}", e)));
    }

    Ok(StatusCode::OK)
}

pub async fn admin_update_password_handler(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<UpdatePasswordRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = {
        let state_lock = state.read().await;
        state_lock.root_dir.clone()
    };

    let trimmed = payload.new_password.trim().to_string();
    let mut state_lock = state.write().await;

    if trimmed.is_empty() {
        state_lock.password = None;
        state_lock.settings.auth.admin_password = None;
    } else {
        state_lock.password = Some(trimmed.clone());
        state_lock.settings.auth.admin_password = Some(trimmed);
    }

    if let Err(e) = save_settings(&root_dir, &state_lock.settings).await {
        return Err((StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save settings: {}", e)));
    }

    Ok(StatusCode::OK)
}

pub async fn admin_update_preferences_handler(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<UpdatePreferencesRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let mut state_lock = state.write().await;
    let root_dir = state_lock.root_dir.clone();

    if let Some(t) = payload.default_theme {
        state_lock.settings.default_theme = t;
    }
    if let Some(l) = payload.default_layout {
        state_lock.settings.default_layout = l;
    }

    if let Err(e) = save_settings(&root_dir, &state_lock.settings).await {
        return Err((StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save settings: {}", e)));
    }

    Ok(StatusCode::OK)
}

pub async fn admin_update_policies_handler(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<UpdatePoliciesRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let mut state_lock = state.write().await;
    let root_dir = state_lock.root_dir.clone();

    if let Some(ro) = payload.read_only {
        state_lock.settings.read_only = ro;
    }
    if let Some(days) = payload.trash_retention_days {
        state_lock.settings.trash_retention_days = days.filter(|&d| d > 0);
    }
    if let Some(mb) = payload.max_upload_mb {
        state_lock.settings.max_upload_mb = mb.filter(|&m| m > 0);
    }
    if let Some(ttl) = payload.session_ttl_days {
        state_lock.settings.session_ttl_days = ttl.clamp(1, 365);
    }

    if let Err(e) = save_settings(&root_dir, &state_lock.settings).await {
        return Err((StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save settings: {}", e)));
    }

    Ok(StatusCode::OK)
}

pub async fn admin_revoke_sessions_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Result<(SignedCookieJar, StatusCode), (StatusCode, String)> {
    let mut state_lock = state.write().await;
    let root_dir = state_lock.root_dir.clone();
    let cookie_key = state_lock.cookie_key.clone();
    let session_ttl_days = state_lock.settings.session_ttl_days.max(1) as i64;
    state_lock.settings.session_epoch = state_lock.settings.session_epoch.saturating_add(1);
    let new_epoch = state_lock.settings.session_epoch;

    if let Err(e) = save_settings(&root_dir, &state_lock.settings).await {
        return Err((StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save settings: {}", e)));
    }

    let jar = SignedCookieJar::from_headers(&headers, cookie_key);
    let current_user = jar
        .get(SESSION_COOKIE)
        .and_then(|c| {
            let v = c.value();
            v.split_once(':').map(|(_, u)| u.to_string()).or_else(|| Some(v.to_string()))
        })
        .unwrap_or_else(|| "admin".to_string());

    let mut cookie = Cookie::new(SESSION_COOKIE, format_session_cookie(new_epoch, &current_user));
    cookie.set_path("/");
    cookie.set_http_only(true);
    cookie.set_same_site(SameSite::Lax);
    cookie.set_max_age(time::Duration::days(session_ttl_days));

    Ok((jar.add(cookie), StatusCode::OK))
}
