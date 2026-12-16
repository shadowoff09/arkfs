use axum::{
    body::Body,
    extract::{Query, State},
    http::{header, HeaderMap, StatusCode},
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
    let path = req.uri().path();

    let auth_required = state.password.is_some() || state.oidc.is_some();
    if !auth_required {
        return next.run(req).await;
    }

    if path.starts_with("/api/auth/") || !path.starts_with("/api/") {
        return next.run(req).await;
    }

    let jar = SignedCookieJar::from_headers(&headers, state.cookie_key.clone());
    if let Some(cookie) = jar.get(SESSION_COOKIE) {
        if !cookie.value().is_empty() {
            return next.run(req).await;
        }
    }

    if let Some(expected_pass) = &state.password {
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
    let jar = SignedCookieJar::from_headers(&headers, state.cookie_key.clone());
    let mut authenticated = false;
    let mut username = None;

    if let Some(cookie) = jar.get(SESSION_COOKIE) {
        if !cookie.value().is_empty() {
            authenticated = true;
            username = Some(cookie.value().to_string());
        }
    }

    if state.password.is_none() && state.oidc.is_none() {
        authenticated = true;
        username = Some("public".to_string());
    }

    Json(AuthConfigResponse {
        oidc_enabled: state.oidc.is_some(),
        password_enabled: state.password.is_some(),
        authenticated,
        username,
    })
}

pub async fn auth_login_password_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(payload): Json<LoginPasswordRequest>,
) -> Result<(SignedCookieJar, StatusCode), (StatusCode, &'static str)> {
    let expected = state
        .password
        .as_ref()
        .ok_or((StatusCode::BAD_REQUEST, "Password auth not enabled"))?;

    if payload.password == *expected {
        let jar = SignedCookieJar::from_headers(&headers, state.cookie_key.clone());
        let mut cookie = Cookie::new(SESSION_COOKIE, "admin");
        cookie.set_path("/");
        cookie.set_http_only(true);
        cookie.set_same_site(SameSite::Lax);
        cookie.set_max_age(time::Duration::days(7));

        Ok((jar.add(cookie), StatusCode::OK))
    } else {
        Err((StatusCode::UNAUTHORIZED, "Invalid password"))
    }
}

pub async fn auth_logout_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> (SignedCookieJar, StatusCode) {
    let jar = SignedCookieJar::from_headers(&headers, state.cookie_key.clone());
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
    let oidc = state
        .oidc
        .as_ref()
        .ok_or((StatusCode::BAD_REQUEST, "OIDC not configured"))?;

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

    let jar = SignedCookieJar::from_headers(&headers, state.cookie_key.clone());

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
    let oidc = match &state.oidc {
        Some(o) => o,
        None => return Err((StatusCode::BAD_REQUEST, "OIDC not configured").into_response()),
    };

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

    let jar = SignedCookieJar::from_headers(&headers, state.cookie_key.clone());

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

    let resp = match state
        .http_client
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

    let mut sess_cookie = Cookie::new(SESSION_COOKIE, session_user);
    sess_cookie.set_path("/");
    sess_cookie.set_http_only(true);
    sess_cookie.set_same_site(SameSite::Lax);
    sess_cookie.set_max_age(time::Duration::days(7));

    let clean_jar = jar
        .remove(Cookie::from(OIDC_STATE_COOKIE))
        .remove(Cookie::from(OIDC_VERIFIER_COOKIE))
        .add(sess_cookie);

    Ok((clean_jar, Redirect::to("/")))
}
