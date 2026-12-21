use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use tokio::fs;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct DynamicAuthConfig {
    pub oidc_issuer_url: Option<String>,
    pub oidc_client_id: Option<String>,
    pub oidc_client_secret: Option<String>,
    pub oidc_redirect_url: Option<String>,
    pub admin_password: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ShareLink {
    pub token: String,
    pub path: String,
    pub created_at: u64,
    pub expires_at: Option<u64>,
    pub password: Option<String>,
    #[serde(default)]
    pub max_downloads: Option<u64>,
    #[serde(default)]
    pub download_count: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct AppSettings {
    #[serde(default)]
    pub auth: DynamicAuthConfig,
    #[serde(default = "default_theme")]
    pub default_theme: String,
    #[serde(default = "default_layout")]
    pub default_layout: String,
    #[serde(default)]
    pub shares: Vec<ShareLink>,
    #[serde(default)]
    pub read_only: bool,
    #[serde(default)]
    pub trash_retention_days: Option<u64>,
    #[serde(default)]
    pub max_upload_mb: Option<u64>,
    #[serde(default = "default_session_ttl_days")]
    pub session_ttl_days: u64,
    #[serde(default)]
    pub session_epoch: u64,
}

fn default_theme() -> String {
    "arkfs-dark".to_string()
}

fn default_layout() -> String {
    "table".to_string()
}

fn default_session_ttl_days() -> u64 {
    7
}

impl Default for DynamicAuthConfig {
    fn default() -> Self {
        Self {
            oidc_issuer_url: None,
            oidc_client_id: None,
            oidc_client_secret: None,
            oidc_redirect_url: None,
            admin_password: None,
        }
    }
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            auth: DynamicAuthConfig::default(),
            default_theme: default_theme(),
            default_layout: default_layout(),
            shares: Vec::new(),
            read_only: false,
            trash_retention_days: None,
            max_upload_mb: None,
            session_ttl_days: default_session_ttl_days(),
            session_epoch: 0,
        }
    }
}

pub fn get_config_file_path(root_dir: &Path) -> PathBuf {
    root_dir.join(".arkfs_config.json")
}

pub async fn load_settings(root_dir: &Path) -> AppSettings {
    let path = get_config_file_path(root_dir);
    if path.exists() {
        if let Ok(content) = fs::read_to_string(&path).await {
            if let Ok(settings) = serde_json::from_str::<AppSettings>(&content) {
                return settings;
            }
        }
    }
    AppSettings::default()
}

pub async fn save_settings(root_dir: &Path, settings: &AppSettings) -> Result<(), std::io::Error> {
    let path = get_config_file_path(root_dir);
    let json = serde_json::to_string_pretty(settings)?;
    fs::write(path, json).await
}
