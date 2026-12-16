use axum::{
    body::Body,
    extract::{Query, State},
    http::{header, StatusCode},
    response::Response,
    Json,
};
use futures_util::StreamExt;
use mime_guess::from_path;
use serde::{Deserialize, Serialize};
use std::{
    path::{Component, Path, PathBuf},
    sync::Arc,
    time::UNIX_EPOCH,
};
use tokio::fs::{self, File};
use tokio::io::AsyncWriteExt;
use tokio_util::io::ReaderStream;
use tracing::warn;

use crate::AppState;

#[derive(Serialize)]
pub struct FileItem {
    pub name: String,
    pub is_dir: bool,
    pub size: u64,
    pub modified: Option<u64>,
}

#[derive(Serialize)]
pub struct DirectoryListing {
    pub path: String,
    pub items: Vec<FileItem>,
}

#[derive(Deserialize)]
pub struct PathQuery {
    pub path: Option<String>,
}

#[derive(Deserialize)]
pub struct UploadQuery {
    pub path: Option<String>,
    pub filename: String,
}

#[derive(Deserialize)]
pub struct MkdirRequest {
    pub path: String,
}

#[derive(Deserialize)]
pub struct RenameRequest {
    pub from: String,
    pub to: String,
}

// Strict path traversal prevention
pub fn resolve_safe_path(
    root_dir: &Path,
    rel_path: &str,
) -> Result<PathBuf, (StatusCode, &'static str)> {
    let clean_str = rel_path.trim().trim_start_matches(['/', '\\']);
    let path = Path::new(clean_str);

    for component in path.components() {
        match component {
            Component::ParentDir => {
                warn!("Path traversal attempt blocked: {}", rel_path);
                return Err((StatusCode::FORBIDDEN, "Access denied: Path Traversal detected"));
            }
            Component::Prefix(_) | Component::RootDir => {
                warn!("Absolute prefix attempt blocked: {}", rel_path);
                return Err((StatusCode::FORBIDDEN, "Access denied: Invalid path prefix"));
            }
            Component::Normal(_) | Component::CurDir => {}
        }
    }

    let mut full = root_dir.to_path_buf();
    for seg in path.iter() {
        full.push(seg);
    }

    Ok(full)
}

pub async fn list_files(
    State(state): State<Arc<AppState>>,
    Query(query): Query<PathQuery>,
) -> Result<Json<DirectoryListing>, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let rel_path = query.path.unwrap_or_default();
    let target_dir = resolve_safe_path(&root_dir, &rel_path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !target_dir.exists() {
        return Err((StatusCode::NOT_FOUND, "Directory not found".into()));
    }

    let mut dir_entries = fs::read_dir(&target_dir)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let mut items = Vec::new();

    while let Ok(Some(entry)) = dir_entries.next_entry().await {
        let name = entry.file_name().to_string_lossy().to_string();

        // Hide internal configuration file from file explorer
        if name == ".arkfs_config.json" {
            continue;
        }

        let metadata = entry.metadata().await.ok();
        let is_dir = metadata.as_ref().map(|m| m.is_dir()).unwrap_or(false);
        let size = metadata.as_ref().map(|m| m.len()).unwrap_or(0);
        let modified = metadata.and_then(|m| {
            m.modified()
                .ok()
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok().map(|d| d.as_secs()))
        });

        items.push(FileItem {
            name,
            is_dir,
            size,
            modified,
        });
    }

    Ok(Json(DirectoryListing {
        path: rel_path,
        items,
    }))
}

pub async fn get_file_content(
    State(state): State<Arc<AppState>>,
    Query(query): Query<PathQuery>,
) -> Result<String, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let rel_path = query.path.unwrap_or_default();
    let target = resolve_safe_path(&root_dir, &rel_path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !target.exists() || !target.is_file() {
        return Err((StatusCode::NOT_FOUND, "File not found".into()));
    }

    fs::read_to_string(&target)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn save_file_content(
    State(state): State<Arc<AppState>>,
    Query(query): Query<PathQuery>,
    body: String,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let rel_path = query.path.unwrap_or_default();
    let target = resolve_safe_path(&root_dir, &rel_path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if let Some(parent) = target.parent() {
        if !parent.exists() {
            fs::create_dir_all(parent)
                .await
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        }
    }

    fs::write(&target, body)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(StatusCode::OK)
}

// Stream upload directly to disk
pub async fn upload_file(
    State(state): State<Arc<AppState>>,
    Query(query): Query<UploadQuery>,
    body: Body,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let rel_dir = query.path.unwrap_or_default();
    let target_dir = resolve_safe_path(&root_dir, &rel_dir)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    let filename = query.filename.trim();
    if filename.is_empty() || filename.contains('/') || filename.contains('\\') || filename == ".." {
        return Err((StatusCode::BAD_REQUEST, "Invalid filename".into()));
    }

    let file_path = target_dir.join(filename);

    if !target_dir.exists() {
        fs::create_dir_all(&target_dir)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    let mut dest_file = File::create(&file_path)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let mut body_stream = body.into_data_stream();
    while let Some(chunk_result) = body_stream.next().await {
        let chunk = chunk_result.map_err(|e| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("Stream read error: {}", e),
            )
        })?;
        dest_file.write_all(&chunk).await.map_err(|e| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("Disk write error: {}", e),
            )
        })?;
    }

    dest_file.flush().await.ok();

    Ok(StatusCode::CREATED)
}

// Stream download
pub async fn download_file(
    State(state): State<Arc<AppState>>,
    Query(query): Query<PathQuery>,
) -> Result<Response, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let rel_path = query.path.unwrap_or_default();
    let target = resolve_safe_path(&root_dir, &rel_path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !target.exists() {
        return Err((StatusCode::NOT_FOUND, "File not found".into()));
    }

    if target.is_dir() {
        return Err((StatusCode::BAD_REQUEST, "Directory download not supported".into()));
    }

    let file = File::open(&target)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let filename = target
        .file_name()
        .map(|f| f.to_string_lossy().to_string())
        .unwrap_or_else(|| "download".to_string());

    let mime_type = from_path(&target).first_or_octet_stream();
    let stream = ReaderStream::new(file);
    let body = Body::from_stream(stream);

    let response = Response::builder()
        .header(header::CONTENT_TYPE, mime_type.as_ref())
        .header(
            header::CONTENT_DISPOSITION,
            format!("attachment; filename=\"{}\"", filename),
        )
        .body(body)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(response)
}

pub async fn create_directory(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<MkdirRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let target = resolve_safe_path(&root_dir, &payload.path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    fs::create_dir_all(&target)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(StatusCode::CREATED)
}

pub async fn rename_item(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<RenameRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let src = resolve_safe_path(&root_dir, &payload.from)
        .map_err(|(code, msg)| (code, msg.to_string()))?;
    let dst = resolve_safe_path(&root_dir, &payload.to)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !src.exists() {
        return Err((StatusCode::NOT_FOUND, "Source not found".into()));
    }

    if let Some(parent) = dst.parent() {
        if !parent.exists() {
            fs::create_dir_all(parent)
                .await
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        }
    }

    fs::rename(&src, &dst)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(StatusCode::OK)
}

pub async fn delete_item(
    State(state): State<Arc<AppState>>,
    Query(query): Query<PathQuery>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let rel_path = query.path.unwrap_or_default();
    let target = resolve_safe_path(&root_dir, &rel_path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if target == root_dir {
        return Err((StatusCode::FORBIDDEN, "Root directory cannot be deleted".into()));
    }

    if !target.exists() {
        return Err((StatusCode::NOT_FOUND, "Item not found".into()));
    }

    if target.is_dir() {
        fs::remove_dir_all(&target)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    } else {
        fs::remove_file(&target)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    Ok(StatusCode::OK)
}
