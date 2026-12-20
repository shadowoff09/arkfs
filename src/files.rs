use axum::{
    body::Body,
    extract::{Path as AxumPath, Query, State},
    http::{header, HeaderMap, StatusCode},
    response::Response,
    Json,
};
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use futures_util::StreamExt;
use md5::Md5;
use mime_guess::from_path;
use rand::RngCore;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    fs::File as StdFile,
    io::{Read, Seek, Write},
    path::{Component, Path, PathBuf},
    sync::Arc,
    time::{SystemTime, UNIX_EPOCH},
};
use sysinfo::Disks;
use tokio::fs::{self, File};
use tokio::io::{AsyncReadExt, AsyncSeekExt, AsyncWriteExt};
use tokio_util::io::ReaderStream;
use tracing::warn;
use zip::write::SimpleFileOptions;

use crate::config::{save_settings, ShareLink};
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

#[derive(Serialize)]
pub struct SearchResultItem {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub match_line: Option<String>,
}

#[derive(Serialize)]
pub struct SearchResponse {
    pub results: Vec<SearchResultItem>,
}

#[derive(Serialize)]
pub struct FileInfoResponse {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size: u64,
    pub mime: String,
    pub modified: Option<u64>,
    pub created: Option<u64>,
    pub sha256: Option<String>,
    pub md5: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub item_count: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dir_count: Option<u64>,
}

#[derive(Serialize)]
pub struct SystemMetricsResponse {
    pub total_space: u64,
    pub available_space: u64,
    pub used_space: u64,
    pub used_percent: f64,
}

#[derive(Deserialize)]
pub struct PathQuery {
    pub path: Option<String>,
    pub permanent: Option<bool>,
}

#[derive(Deserialize)]
pub struct InfoQuery {
    pub path: String,
    pub hash: Option<bool>,
}

#[derive(Deserialize)]
pub struct SearchQuery {
    pub q: String,
    pub content: Option<bool>,
}

#[derive(Deserialize)]
pub struct UploadQuery {
    pub path: Option<String>,
    pub filename: String,
    pub conflict: Option<String>,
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

#[derive(Deserialize)]
pub struct BatchDeleteRequest {
    pub paths: Vec<String>,
    pub permanent: Option<bool>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct TrashItem {
    pub id: String,
    pub name: String,
    pub original_path: String,
    pub is_dir: bool,
    pub size: u64,
    pub deleted_at: u64,
}

#[derive(Deserialize)]
pub struct TrashIdsRequest {
    pub ids: Vec<String>,
}

#[derive(Deserialize)]
pub struct TrashEmptyRequest {
    pub ids: Option<Vec<String>>,
}

#[derive(Deserialize)]
pub struct BatchTransferRequest {
    pub paths: Vec<String>,
    pub destination: String,
}

#[derive(Deserialize)]
pub struct BatchZipRequest {
    pub paths: Vec<String>,
    pub archive_name: Option<String>,
}

#[derive(Deserialize)]
pub struct ExtractRequest {
    pub path: String,
    pub destination: Option<String>,
}

#[derive(Deserialize)]
pub struct CreateShareRequest {
    pub path: String,
    pub expires_in_hours: Option<u64>,
    pub password: Option<String>,
    pub max_downloads: Option<u64>,
}

#[derive(Deserialize)]
pub struct ShareDownloadQuery {
    pub password: Option<String>,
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

fn format_hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{:02x}", b)).collect()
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

        // Hide internal configuration and trash directory from file explorer
        if name == ".arkfs_config.json" || name == ".arkfs_trash" {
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
    let (root_dir, max_upload_bytes) = {
        let s = state.read().await;
        (
            s.root_dir.clone(),
            s.settings.max_upload_mb.map(|mb| mb.saturating_mul(1024 * 1024)),
        )
    };
    let rel_dir = query.path.unwrap_or_default();
    let target_dir = resolve_safe_path(&root_dir, &rel_dir)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    let filename = query.filename.trim();
    if filename.is_empty() || filename.contains('/') || filename.contains('\\') || filename == ".." {
        return Err((StatusCode::BAD_REQUEST, "Invalid filename".into()));
    }

    let mut file_path = target_dir.join(filename);
    if file_path.exists() {
        match query.conflict.as_deref() {
            Some("skip") => return Ok(StatusCode::OK),
            Some("keep_both") => {
                let path_obj = Path::new(filename);
                let stem = path_obj
                    .file_stem()
                    .and_then(|s| s.to_str())
                    .unwrap_or(filename);
                let ext = path_obj
                    .extension()
                    .and_then(|e| e.to_str())
                    .map(|e| format!(".{}", e))
                    .unwrap_or_default();
                let mut counter = 1usize;
                loop {
                    let candidate = target_dir.join(format!("{} ({}){}", stem, counter, ext));
                    if !candidate.exists() {
                        file_path = candidate;
                        break;
                    }
                    counter += 1;
                }
            }
            _ => {}
        }
    }

    if !target_dir.exists() {
        fs::create_dir_all(&target_dir)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    let mut dest_file = File::create(&file_path)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let mut body_stream = body.into_data_stream();
    let mut written: u64 = 0;
    while let Some(chunk_result) = body_stream.next().await {
        let chunk = chunk_result.map_err(|e| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("Stream read error: {}", e),
            )
        })?;
        written = written.saturating_add(chunk.len() as u64);
        if let Some(limit) = max_upload_bytes {
            if written > limit {
                drop(dest_file);
                let _ = fs::remove_file(&file_path).await;
                return Err((
                    StatusCode::PAYLOAD_TOO_LARGE,
                    format!("File exceeds maximum upload size of {} MB", limit / (1024 * 1024)),
                ));
            }
        }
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

// Stream inline with HTTP Range support for audio/video/PDF preview
pub async fn stream_file(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<PathQuery>,
) -> Result<Response, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let rel_path = query.path.unwrap_or_default();
    let target = resolve_safe_path(&root_dir, &rel_path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !target.exists() || !target.is_file() {
        return Err((StatusCode::NOT_FOUND, "File not found".into()));
    }

    serve_file_with_range(&target, &headers, false).await
}

// Stream download (attachment)
pub async fn download_file(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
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
        return Err((StatusCode::BAD_REQUEST, "Directory download not supported directly. Use zip download.".into()));
    }

    serve_file_with_range(&target, &headers, true).await
}

async fn serve_file_with_range(
    target: &Path,
    headers: &HeaderMap,
    as_attachment: bool,
) -> Result<Response, (StatusCode, String)> {
    let mut file = File::open(target)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let metadata = file
        .metadata()
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let file_size = metadata.len();

    let filename = target
        .file_name()
        .map(|f| f.to_string_lossy().to_string())
        .unwrap_or_else(|| "file".to_string());
    let mime_type = from_path(target).first_or_octet_stream();
    let disposition = if as_attachment {
        format!("attachment; filename=\"{}\"", filename)
    } else {
        format!("inline; filename=\"{}\"", filename)
    };

    if let Some(range_header) = headers.get(header::RANGE).and_then(|h| h.to_str().ok()) {
        if let Some(range_val) = range_header.strip_prefix("bytes=") {
            let parts: Vec<&str> = range_val.split('-').collect();
            if parts.len() == 2 {
                let start: u64 = parts[0].trim().parse().unwrap_or(0);
                let end: u64 = if parts[1].trim().is_empty() {
                    file_size.saturating_sub(1)
                } else {
                    parts[1]
                        .trim()
                        .parse()
                        .unwrap_or(file_size.saturating_sub(1))
                        .min(file_size.saturating_sub(1))
                };

                if start <= end && start < file_size {
                    let chunk_len = end - start + 1;
                    file.seek(std::io::SeekFrom::Start(start))
                        .await
                        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
                    let stream = ReaderStream::new(file.take(chunk_len));
                    let body = Body::from_stream(stream);

                    return Response::builder()
                        .status(StatusCode::PARTIAL_CONTENT)
                        .header(header::CONTENT_TYPE, mime_type.as_ref())
                        .header(header::CONTENT_DISPOSITION, disposition)
                        .header(header::ACCEPT_RANGES, "bytes")
                        .header(
                            header::CONTENT_RANGE,
                            format!("bytes {}-{}/{}", start, end, file_size),
                        )
                        .header(header::CONTENT_LENGTH, chunk_len.to_string())
                        .body(body)
                        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()));
                } else {
                    return Response::builder()
                        .status(StatusCode::RANGE_NOT_SATISFIABLE)
                        .header(header::CONTENT_RANGE, format!("bytes */{}", file_size))
                        .body(Body::empty())
                        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()));
                }
            }
        }
    }

    let stream = ReaderStream::new(file);
    let body = Body::from_stream(stream);

    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, mime_type.as_ref())
        .header(header::CONTENT_DISPOSITION, disposition)
        .header(header::ACCEPT_RANGES, "bytes")
        .header(header::CONTENT_LENGTH, file_size.to_string())
        .body(body)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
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

fn trash_dir_for(root_dir: &Path) -> PathBuf {
    root_dir.join(".arkfs_trash")
}

fn trash_manifest_path(root_dir: &Path) -> PathBuf {
    trash_dir_for(root_dir).join("manifest.json")
}

async fn load_trash_manifest(root_dir: &Path) -> Vec<TrashItem> {
    let manifest = trash_manifest_path(root_dir);
    if let Ok(bytes) = fs::read(&manifest).await {
        if let Ok(items) = serde_json::from_slice::<Vec<TrashItem>>(&bytes) {
            return items;
        }
    }
    Vec::new()
}

async fn save_trash_manifest(root_dir: &Path, items: &[TrashItem]) -> std::io::Result<()> {
    let tdir = trash_dir_for(root_dir);
    if !tdir.exists() {
        fs::create_dir_all(&tdir).await?;
    }
    let json = serde_json::to_vec_pretty(items)
        .map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e))?;
    fs::write(trash_manifest_path(root_dir), json).await
}

async fn move_to_trash(root_dir: &Path, target: &Path, rel_path: &str) -> Result<(), (StatusCode, String)> {
    let tdir = trash_dir_for(root_dir);
    if !tdir.exists() {
        fs::create_dir_all(&tdir)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    let meta = fs::metadata(target)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let is_dir = meta.is_dir();
    let size = if is_dir {
        let t = target.to_path_buf();
        tokio::task::spawn_blocking(move || dir_stats_sync(&t).0)
            .await
            .unwrap_or(0)
    } else {
        meta.len()
    };

    let name = target
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "item".to_string());
    let id = format!(
        "{}_{}",
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis(),
        generate_share_token()
    );
    let trash_target = tdir.join(&id);

    if fs::rename(target, &trash_target).await.is_err() {
        // Fallback across filesystems: copy then delete
        let src = target.to_path_buf();
        let dst = trash_target.clone();
        tokio::task::spawn_blocking(move || -> std::io::Result<()> {
            if src.is_dir() {
                copy_dir_recursive_sync(&src, &dst)?;
                std::fs::remove_dir_all(&src)?;
            } else {
                std::fs::copy(&src, &dst)?;
                std::fs::remove_file(&src)?;
            }
            Ok(())
        })
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    let mut manifest = load_trash_manifest(root_dir).await;
    manifest.push(TrashItem {
        id,
        name,
        original_path: rel_path.trim_start_matches('/').to_string(),
        is_dir,
        size,
        deleted_at: SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs(),
    });
    save_trash_manifest(root_dir, &manifest)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(())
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

    if query.permanent.unwrap_or(false) {
        if target.is_dir() {
            fs::remove_dir_all(&target)
                .await
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        } else {
            fs::remove_file(&target)
                .await
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        }
    } else {
        move_to_trash(&root_dir, &target, &rel_path).await?;
    }

    Ok(StatusCode::OK)
}

// ---------------------------------------------------------------------
// Batch Operations
// ---------------------------------------------------------------------

pub async fn batch_delete(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<BatchDeleteRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let permanent = payload.permanent.unwrap_or(false);
    for rel in payload.paths {
        let target = resolve_safe_path(&root_dir, &rel)
            .map_err(|(code, msg)| (code, msg.to_string()))?;
        if target == root_dir || !target.exists() {
            continue;
        }
        if let Some(name) = target.file_name().and_then(|n| n.to_str()) {
            if name == ".arkfs_config.json" || name == ".arkfs_trash" {
                continue;
            }
        }
        if permanent {
            if target.is_dir() {
                fs::remove_dir_all(&target)
                    .await
                    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            } else {
                fs::remove_file(&target)
                    .await
                    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            }
        } else {
            move_to_trash(&root_dir, &target, &rel).await?;
        }
    }
    Ok(StatusCode::OK)
}

pub async fn list_trash(
    State(state): State<Arc<AppState>>,
) -> Json<Vec<TrashItem>> {
    let (root_dir, retention_days) = {
        let s = state.read().await;
        (s.root_dir.clone(), s.settings.trash_retention_days)
    };
    let mut items = load_trash_manifest(&root_dir).await;
    let tdir = trash_dir_for(&root_dir);
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let cutoff = retention_days.map(|d| now.saturating_sub(d.saturating_mul(86400)));
    let mut changed = false;

    let mut kept = Vec::with_capacity(items.len());
    for item in items.drain(..) {
        let entry_path = tdir.join(&item.id);
        if !entry_path.exists() {
            changed = true;
            continue;
        }
        if let Some(cutoff_ts) = cutoff {
            if item.deleted_at < cutoff_ts {
                if entry_path.is_dir() {
                    let _ = fs::remove_dir_all(&entry_path).await;
                } else {
                    let _ = fs::remove_file(&entry_path).await;
                }
                changed = true;
                continue;
            }
        }
        kept.push(item);
    }

    if changed {
        let _ = save_trash_manifest(&root_dir, &kept).await;
    }

    kept.sort_by(|a, b| b.deleted_at.cmp(&a.deleted_at));
    Json(kept)
}

pub async fn restore_trash(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<TrashIdsRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let tdir = trash_dir_for(&root_dir);
    let mut manifest = load_trash_manifest(&root_dir).await;
    let mut remaining = Vec::with_capacity(manifest.len());

    for item in manifest.drain(..) {
        if !payload.ids.contains(&item.id) {
            remaining.push(item);
            continue;
        }
        let src = tdir.join(&item.id);
        if !src.exists() {
            continue;
        }
        let mut dst = resolve_safe_path(&root_dir, &item.original_path)
            .map_err(|(code, msg)| (code, msg.to_string()))?;
        if let Some(parent) = dst.parent() {
            if !parent.exists() {
                fs::create_dir_all(parent)
                    .await
                    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            }
        }
        if dst.exists() {
            let parent = dst.parent().unwrap_or(&root_dir).to_path_buf();
            let stem = dst
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("restored");
            let ext = dst
                .extension()
                .and_then(|e| e.to_str())
                .map(|e| format!(".{}", e))
                .unwrap_or_default();
            let mut counter = 1usize;
            loop {
                let candidate = parent.join(format!("{} (restored{}){}", stem, if counter == 1 { String::new() } else { format!(" {}", counter) }, ext));
                if !candidate.exists() {
                    dst = candidate;
                    break;
                }
                counter += 1;
            }
        }
        fs::rename(&src, &dst)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    save_trash_manifest(&root_dir, &remaining)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(StatusCode::OK)
}

pub async fn empty_trash(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<TrashEmptyRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let tdir = trash_dir_for(&root_dir);
    let mut manifest = load_trash_manifest(&root_dir).await;
    let mut remaining = Vec::new();

    for item in manifest.drain(..) {
        let should_delete = match &payload.ids {
            Some(ids) => ids.contains(&item.id),
            None => true,
        };
        if !should_delete {
            remaining.push(item);
            continue;
        }
        let target = tdir.join(&item.id);
        if target.exists() {
            if target.is_dir() {
                fs::remove_dir_all(&target)
                    .await
                    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            } else {
                fs::remove_file(&target)
                    .await
                    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            }
        }
    }

    save_trash_manifest(&root_dir, &remaining)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(StatusCode::OK)
}

pub async fn batch_move(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<BatchTransferRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let dst_dir = resolve_safe_path(&root_dir, &payload.destination)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !dst_dir.exists() {
        fs::create_dir_all(&dst_dir)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    for rel in payload.paths {
        let src = resolve_safe_path(&root_dir, &rel)
            .map_err(|(code, msg)| (code, msg.to_string()))?;
        if !src.exists() {
            continue;
        }
        if let Some(name) = src.file_name() {
            let dst = dst_dir.join(name);
            fs::rename(&src, &dst)
                .await
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        }
    }

    Ok(StatusCode::OK)
}

fn copy_dir_recursive_sync(src: &Path, dst: &Path) -> std::io::Result<()> {
    if !dst.exists() {
        std::fs::create_dir_all(dst)?;
    }
    for entry in std::fs::read_dir(src)? {
        let entry = entry?;
        let file_type = entry.file_type()?;
        let src_path = entry.path();
        let dst_path = dst.join(entry.file_name());
        if file_type.is_dir() {
            copy_dir_recursive_sync(&src_path, &dst_path)?;
        } else {
            std::fs::copy(&src_path, &dst_path)?;
        }
    }
    Ok(())
}

pub async fn batch_copy(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<BatchTransferRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let dst_dir = resolve_safe_path(&root_dir, &payload.destination)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !dst_dir.exists() {
        fs::create_dir_all(&dst_dir)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    let mut targets = Vec::new();
    for rel in payload.paths {
        let src = resolve_safe_path(&root_dir, &rel)
            .map_err(|(code, msg)| (code, msg.to_string()))?;
        if src.exists() {
            targets.push(src);
        }
    }

    tokio::task::spawn_blocking(move || -> std::io::Result<()> {
        for src in targets {
            if let Some(name) = src.file_name() {
                let mut dst = dst_dir.join(name);
                if dst == src || dst.exists() {
                    let stem = src.file_stem().and_then(|s| s.to_str()).unwrap_or("copy");
                    let ext = if src.is_dir() {
                        String::new()
                    } else {
                        src.extension()
                            .and_then(|e| e.to_str())
                            .map(|e| format!(".{}", e))
                            .unwrap_or_default()
                    };
                    let mut counter = 1usize;
                    loop {
                        let suffix = if counter == 1 {
                            " (copy)".to_string()
                        } else {
                            format!(" (copy {})", counter)
                        };
                        let candidate = dst_dir.join(format!("{}{}{}", stem, suffix, ext));
                        if !candidate.exists() {
                            dst = candidate;
                            break;
                        }
                        counter += 1;
                    }
                }
                if src.is_dir() {
                    copy_dir_recursive_sync(&src, &dst)?;
                } else {
                    std::fs::copy(&src, &dst)?;
                }
            }
        }
        Ok(())
    })
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(StatusCode::OK)
}

// ---------------------------------------------------------------------
// Archive Management (Zip / Tar.gz)
// ---------------------------------------------------------------------

fn add_path_to_zip<W: Write + Seek>(
    zip: &mut zip::ZipWriter<W>,
    src_path: &Path,
    base_name: &str,
) -> std::io::Result<()> {
    let options = SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
    if src_path.is_file() {
        zip.start_file(base_name, options)
            .map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e))?;
        let mut f = StdFile::open(src_path)?;
        std::io::copy(&mut f, zip)?;
    } else if src_path.is_dir() {
        let dir_name = if base_name.ends_with('/') {
            base_name.to_string()
        } else {
            format!("{}/", base_name)
        };
        zip.add_directory(&dir_name, options)
            .map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e))?;
        for entry in std::fs::read_dir(src_path)? {
            let entry = entry?;
            let name = entry.file_name().to_string_lossy().to_string();
            if name == ".arkfs_config.json" {
                continue;
            }
            let child_path = entry.path();
            let child_name = format!("{}{}", dir_name, name);
            add_path_to_zip(zip, &child_path, &child_name)?;
        }
    }
    Ok(())
}

pub async fn batch_zip(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<BatchZipRequest>,
) -> Result<Response, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let mut targets = Vec::new();
    for rel in payload.paths {
        let src = resolve_safe_path(&root_dir, &rel)
            .map_err(|(code, msg)| (code, msg.to_string()))?;
        if src.exists() {
            targets.push(src);
        }
    }

    if targets.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "No valid files selected".into()));
    }

    let archive_name = payload
        .archive_name
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "archive.zip".to_string());
    let archive_name = if archive_name.ends_with(".zip") {
        archive_name
    } else {
        format!("{}.zip", archive_name)
    };

    let tmp_path = std::env::temp_dir().join(format!(
        "arkfs_zip_{}_{}.zip",
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis(),
        rand::random::<u32>()
    ));

    let tmp_path_clone = tmp_path.clone();
    tokio::task::spawn_blocking(move || -> std::io::Result<()> {
        let file = StdFile::create(&tmp_path_clone)?;
        let mut zip = zip::ZipWriter::new(file);
        for src in targets {
            if let Some(name) = src.file_name().and_then(|n| n.to_str()) {
                add_path_to_zip(&mut zip, &src, name)?;
            }
        }
        zip.finish()
            .map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e))?;
        Ok(())
    })
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let bytes = fs::read(&tmp_path)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let _ = fs::remove_file(&tmp_path).await;

    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, "application/zip")
        .header(
            header::CONTENT_DISPOSITION,
            format!("attachment; filename=\"{}\"", archive_name),
        )
        .header(header::CONTENT_LENGTH, bytes.len().to_string())
        .body(Body::from(bytes))
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn compress_to_server(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<BatchZipRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let mut targets = Vec::new();
    for rel in &payload.paths {
        let src = resolve_safe_path(&root_dir, rel)
            .map_err(|(code, msg)| (code, msg.to_string()))?;
        if src.exists() {
            targets.push(src);
        }
    }

    if targets.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "No valid files selected".into()));
    }

    let first_parent = targets[0].parent().unwrap_or(&root_dir).to_path_buf();
    let archive_name = payload
        .archive_name
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "archive.zip".to_string());
    let archive_name = if archive_name.ends_with(".zip") {
        archive_name
    } else {
        format!("{}.zip", archive_name)
    };
    let clean_name = Path::new(&archive_name)
        .file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .to_string();
    let out_path = first_parent.join(clean_name);

    tokio::task::spawn_blocking(move || -> std::io::Result<()> {
        let file = StdFile::create(&out_path)?;
        let mut zip = zip::ZipWriter::new(file);
        for src in targets {
            if let Some(name) = src.file_name().and_then(|n| n.to_str()) {
                add_path_to_zip(&mut zip, &src, name)?;
            }
        }
        zip.finish()
            .map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e))?;
        Ok(())
    })
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(StatusCode::CREATED)
}

pub async fn extract_archive(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<ExtractRequest>,
) -> Result<StatusCode, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let src = resolve_safe_path(&root_dir, &payload.path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !src.exists() || !src.is_file() {
        return Err((StatusCode::NOT_FOUND, "Archive not found".into()));
    }

    let dst_dir = if let Some(dest) = payload.destination.filter(|s| !s.trim().is_empty()) {
        resolve_safe_path(&root_dir, &dest).map_err(|(code, msg)| (code, msg.to_string()))?
    } else {
        src.parent().unwrap_or(&root_dir).to_path_buf()
    };

    if !dst_dir.exists() {
        fs::create_dir_all(&dst_dir)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    let lower = src
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("")
        .to_lowercase();

    tokio::task::spawn_blocking(move || -> Result<(), String> {
        if lower.ends_with(".zip") {
            let file = StdFile::open(&src).map_err(|e| e.to_string())?;
            let mut archive = zip::ZipArchive::new(file).map_err(|e| e.to_string())?;
            for i in 0..archive.len() {
                let mut entry = archive.by_index(i).map_err(|e| e.to_string())?;
                let outpath = match entry.enclosed_name() {
                    Some(p) => dst_dir.join(p),
                    None => continue,
                };
                if entry.name().ends_with('/') {
                    std::fs::create_dir_all(&outpath).map_err(|e| e.to_string())?;
                } else {
                    if let Some(p) = outpath.parent() {
                        if !p.exists() {
                            std::fs::create_dir_all(p).map_err(|e| e.to_string())?;
                        }
                    }
                    let mut outfile = StdFile::create(&outpath).map_err(|e| e.to_string())?;
                    std::io::copy(&mut entry, &mut outfile).map_err(|e| e.to_string())?;
                }
            }
            Ok(())
        } else if lower.ends_with(".tar.gz") || lower.ends_with(".tgz") {
            let file = StdFile::open(&src).map_err(|e| e.to_string())?;
            let dec = flate2::read::GzDecoder::new(file);
            let mut archive = tar::Archive::new(dec);
            archive.unpack(&dst_dir).map_err(|e| e.to_string())?;
            Ok(())
        } else if lower.ends_with(".tar") {
            let file = StdFile::open(&src).map_err(|e| e.to_string())?;
            let mut archive = tar::Archive::new(file);
            archive.unpack(&dst_dir).map_err(|e| e.to_string())?;
            Ok(())
        } else {
            Err("Unsupported archive format. Supported: .zip, .tar, .tar.gz, .tgz".into())
        }
    })
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    .map_err(|e| (StatusCode::BAD_REQUEST, e))?;

    Ok(StatusCode::OK)
}

// ---------------------------------------------------------------------
// Recursive Search
// ---------------------------------------------------------------------

fn dir_stats_sync(dir: &Path) -> (u64, u64, u64) {
    let mut total_size = 0u64;
    let mut file_count = 0u64;
    let mut dir_count = 0u64;
    let entries = match std::fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return (0, 0, 0),
    };
    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if name == ".arkfs_config.json" || name == ".arkfs_trash" {
            continue;
        }
        if let Ok(meta) = entry.metadata() {
            if meta.is_dir() {
                dir_count += 1;
                let (sub_size, sub_files, sub_dirs) = dir_stats_sync(&entry.path());
                total_size += sub_size;
                file_count += sub_files;
                dir_count += sub_dirs;
            } else {
                file_count += 1;
                total_size += meta.len();
            }
        }
    }
    (total_size, file_count, dir_count)
}

fn find_content_match(path: &Path, query: &str) -> Option<String> {
    let meta = std::fs::metadata(path).ok()?;
    if meta.len() > 512 * 1024 {
        return None;
    }
    let bytes = std::fs::read(path).ok()?;
    if bytes.iter().take(1024).any(|&b| b == 0) {
        return None;
    }
    let text = String::from_utf8_lossy(&bytes);
    for (idx, line) in text.lines().enumerate() {
        if line.to_lowercase().contains(query) {
            let trimmed = line.trim();
            let snippet: String = trimmed.chars().take(120).collect();
            return Some(format!("L{}: {}", idx + 1, snippet));
        }
    }
    None
}

fn search_recursive_sync(
    root: &Path,
    current: &Path,
    query: &str,
    search_content: bool,
    results: &mut Vec<SearchResultItem>,
    max_results: usize,
) {
    if results.len() >= max_results {
        return;
    }
    let entries = match std::fs::read_dir(current) {
        Ok(e) => e,
        Err(_) => return,
    };
    for entry in entries.flatten() {
        if results.len() >= max_results {
            break;
        }
        let name = entry.file_name().to_string_lossy().to_string();
        if name == ".arkfs_config.json" || name == ".arkfs_trash" || name == ".git" || name == "node_modules" {
            continue;
        }
        let path = entry.path();
        let meta = entry.metadata().ok();
        let is_dir = meta.as_ref().map(|m| m.is_dir()).unwrap_or(false);
        let size = meta.map(|m| m.len()).unwrap_or(0);

        let name_matches = name.to_lowercase().contains(query);
        let content_match = if !is_dir && search_content && !name_matches {
            find_content_match(&path, query)
        } else {
            None
        };

        if name_matches || content_match.is_some() {
            if let Ok(rel) = path.strip_prefix(root) {
                let rel_str = rel.to_string_lossy().replace('\\', "/");
                results.push(SearchResultItem {
                    name,
                    path: rel_str,
                    is_dir,
                    size,
                    match_line: content_match,
                });
            }
        }
        if is_dir {
            search_recursive_sync(root, &path, query, search_content, results, max_results);
        }
    }
}

pub async fn search_files(
    State(state): State<Arc<AppState>>,
    Query(query): Query<SearchQuery>,
) -> Result<Json<SearchResponse>, (StatusCode, String)> {
    let q = query.q.trim().to_lowercase();
    if q.is_empty() {
        return Ok(Json(SearchResponse { results: vec![] }));
    }
    let search_content = query.content.unwrap_or(false);
    let root_dir = state.read().await.root_dir.clone();
    let results = tokio::task::spawn_blocking(move || {
        let mut res = Vec::new();
        search_recursive_sync(&root_dir, &root_dir, &q, search_content, &mut res, 100);
        res
    })
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(SearchResponse { results }))
}

// ---------------------------------------------------------------------
// File Properties & Hash Verification
// ---------------------------------------------------------------------

pub async fn get_file_info(
    State(state): State<Arc<AppState>>,
    Query(query): Query<InfoQuery>,
) -> Result<Json<FileInfoResponse>, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let target = resolve_safe_path(&root_dir, &query.path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !target.exists() {
        return Err((StatusCode::NOT_FOUND, "File not found".into()));
    }

    let meta = fs::metadata(&target)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let is_dir = meta.is_dir();
    let (size, item_count, dir_count) = if is_dir {
        let t_clone = target.clone();
        let (total_sz, files_cnt, dirs_cnt) = tokio::task::spawn_blocking(move || dir_stats_sync(&t_clone))
            .await
            .unwrap_or((meta.len(), 0, 0));
        (total_sz, Some(files_cnt), Some(dirs_cnt))
    } else {
        (meta.len(), None, None)
    };
    let modified = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok().map(|d| d.as_secs()));
    let created = meta
        .created()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok().map(|d| d.as_secs()));
    let name = target
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "root".into());
    let mime = if is_dir {
        "inode/directory".to_string()
    } else {
        from_path(&target).first_or_octet_stream().to_string()
    };

    let (sha256, md5) = if !is_dir && query.hash.unwrap_or(false) {
        let t_clone = target.clone();
        tokio::task::spawn_blocking(move || -> std::io::Result<(String, String)> {
            let mut file = StdFile::open(&t_clone)?;
            let mut sha_hasher = Sha256::new();
            let mut md5_hasher = Md5::new();
            let mut buf = [0u8; 65536];
            loop {
                let n = file.read(&mut buf)?;
                if n == 0 {
                    break;
                }
                sha_hasher.update(&buf[..n]);
                md5_hasher.update(&buf[..n]);
            }
            Ok((
                format_hex(&sha_hasher.finalize()),
                format_hex(&md5_hasher.finalize()),
            ))
        })
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .map(|(s, m)| (Some(s), Some(m)))
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    } else {
        (None, None)
    };

    Ok(Json(FileInfoResponse {
        name,
        path: query.path,
        is_dir,
        size,
        mime,
        modified,
        created,
        sha256,
        md5,
        item_count,
        dir_count,
    }))
}

// ---------------------------------------------------------------------
// Storage & System Health Metrics
// ---------------------------------------------------------------------

pub async fn get_system_metrics(
    State(state): State<Arc<AppState>>,
) -> Json<SystemMetricsResponse> {
    let root_dir = state.read().await.root_dir.clone();
    let disks = Disks::new_with_refreshed_list();

    let mut best_match = None;
    let mut best_len = 0;

    for disk in disks.list() {
        let mount = disk.mount_point();
        if root_dir.starts_with(mount) {
            let len = mount.as_os_str().len();
            if len >= best_len {
                best_len = len;
                best_match = Some(disk);
            }
        }
    }

    let (total, available) = if let Some(d) = best_match {
        (d.total_space(), d.available_space())
    } else if let Some(d) = disks.list().first() {
        (d.total_space(), d.available_space())
    } else {
        (0, 0)
    };

    let used = total.saturating_sub(available);
    let percent = if total > 0 {
        (used as f64 / total as f64) * 100.0
    } else {
        0.0
    };

    Json(SystemMetricsResponse {
        total_space: total,
        available_space: available,
        used_space: used,
        used_percent: (percent * 10.0).round() / 10.0,
    })
}

// ---------------------------------------------------------------------
// Temporary Public Share Links
// ---------------------------------------------------------------------

fn generate_share_token() -> String {
    let mut bytes = [0u8; 12];
    rand::thread_rng().fill_bytes(&mut bytes);
    URL_SAFE_NO_PAD.encode(bytes)
}

pub async fn list_shares(State(state): State<Arc<AppState>>) -> Json<Vec<ShareLink>> {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let state_lock = state.read().await;
    let active: Vec<ShareLink> = state_lock
        .settings
        .shares
        .iter()
        .filter(|s| s.expires_at.map(|e| e > now).unwrap_or(true))
        .cloned()
        .collect();
    Json(active)
}

pub async fn create_share(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<CreateShareRequest>,
) -> Result<Json<ShareLink>, (StatusCode, String)> {
    let root_dir = state.read().await.root_dir.clone();
    let target = resolve_safe_path(&root_dir, &payload.path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !target.exists() {
        return Err((StatusCode::NOT_FOUND, "File or folder not found".into()));
    }
    if target.is_dir() {
        return Err((StatusCode::BAD_REQUEST, "Only individual files can be shared directly".into()));
    }

    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let expires_at = payload
        .expires_in_hours
        .filter(|&h| h > 0)
        .map(|h| now + h * 3600);

    let share = ShareLink {
        token: generate_share_token(),
        path: payload.path,
        created_at: now,
        expires_at,
        password: payload.password.filter(|p| !p.trim().is_empty()),
        max_downloads: payload.max_downloads.filter(|&m| m > 0),
        download_count: 0,
    };

    let mut state_lock = state.write().await;
    state_lock.settings.shares.retain(|s| s.expires_at.map(|e| e > now).unwrap_or(true));
    state_lock.settings.shares.push(share.clone());
    if let Err(e) = save_settings(&root_dir, &state_lock.settings).await {
        return Err((StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save share: {}", e)));
    }

    Ok(Json(share))
}

pub async fn delete_share(
    State(state): State<Arc<AppState>>,
    AxumPath(token): AxumPath<String>,
) -> Result<StatusCode, (StatusCode, String)> {
    let mut state_lock = state.write().await;
    let root_dir = state_lock.root_dir.clone();
    state_lock.settings.shares.retain(|s| s.token != token);
    if let Err(e) = save_settings(&root_dir, &state_lock.settings).await {
        return Err((StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save settings: {}", e)));
    }
    Ok(StatusCode::OK)
}

pub async fn public_share_handler(
    State(state): State<Arc<AppState>>,
    AxumPath(token): AxumPath<String>,
    Query(query): Query<ShareDownloadQuery>,
    headers: HeaderMap,
) -> Result<Response, (StatusCode, String)> {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();

    let (share, root_dir) = {
        let state_lock = state.read().await;
        let found = state_lock
            .settings
            .shares
            .iter()
            .find(|s| s.token == token)
            .cloned();
        (found, state_lock.root_dir.clone())
    };

    let share = share.ok_or((StatusCode::NOT_FOUND, "Share link not found".to_string()))?;

    if let Some(exp) = share.expires_at {
        if now > exp {
            return Err((StatusCode::GONE, "Share link has expired".to_string()));
        }
    }

    if let Some(max) = share.max_downloads {
        if share.download_count >= max {
            return Err((StatusCode::GONE, "Share link download limit reached".to_string()));
        }
    }

    if let Some(expected_pw) = &share.password {
        let provided = query.password.as_deref().unwrap_or("");
        if provided != expected_pw {
            let html = format!(
                r#"<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Protected File - ArkFS</title>
<style>body{{background:#09090b;color:#f4f4f5;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}}
.card{{background:#18181b;border:1px solid #27272a;padding:2rem;border-radius:1rem;width:100%;max-width:360px}}
input{{width:100%;padding:0.6rem;margin:0.8rem 0;border-radius:0.5rem;border:1px solid #3f3f46;background:#09090b;color:#fff;box-sizing:border-box}}
button{{width:100%;padding:0.6rem;border-radius:0.5rem;border:none;background:#3b82f6;color:#fff;font-weight:600;cursor:pointer}}</style></head>
<body><div class="card"><h3>Password Required</h3><p style="font-size:0.85rem;color:#a1a1aa">Enter the password to download this shared file.</p>
<form method="GET"><input type="password" name="password" placeholder="Password" required autofocus><button type="submit">Download File</button></form></div></body></html>"#
            );
            return Response::builder()
                .status(StatusCode::UNAUTHORIZED)
                .header(header::CONTENT_TYPE, "text/html; charset=utf-8")
                .body(Body::from(html))
                .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()));
        }
    }

    let target = resolve_safe_path(&root_dir, &share.path)
        .map_err(|(code, msg)| (code, msg.to_string()))?;

    if !target.exists() || !target.is_file() {
        return Err((StatusCode::NOT_FOUND, "Shared file no longer exists".to_string()));
    }

    {
        let mut state_lock = state.write().await;
        if let Some(s) = state_lock.settings.shares.iter_mut().find(|s| s.token == token) {
            s.download_count += 1;
        }
        let _ = save_settings(&root_dir, &state_lock.settings).await;
    }

    serve_file_with_range(&target, &headers, true).await
}
