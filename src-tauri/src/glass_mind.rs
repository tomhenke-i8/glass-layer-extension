// Glass Mind — Chief of Staff local file I/O commands
// All data lives in plain markdown files under a configurable root directory.

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

const CONFIG_FILE: &str = ".glass-config.json";

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct GlassMindConfig {
    pub root_path: String,
    pub auto_process: bool,
}

impl Default for GlassMindConfig {
    fn default() -> Self {
        // Auto-detect common paths
        let home = dirs::home_dir().unwrap_or_default();
        let candidates = vec![
            home.join("OneDrive").join("Desktop").join("glass-mind"),
            home.join("Desktop").join("glass-mind"),
            home.join("glass-mind"),
        ];
        let root = candidates
            .into_iter()
            .find(|p| p.is_dir())
            .unwrap_or_else(|| home.join("glass-mind"));

        GlassMindConfig {
            root_path: root.to_string_lossy().to_string(),
            auto_process: false,
        }
    }
}

fn config_path() -> PathBuf {
    dirs::config_dir()
        .unwrap_or_else(|| dirs::home_dir().unwrap_or_default())
        .join("glass-ai")
        .join(CONFIG_FILE)
}

#[tauri::command]
pub fn glass_mind_get_config() -> Result<GlassMindConfig, String> {
    let path = config_path();
    if path.exists() {
        let data = fs::read_to_string(&path).map_err(|e| e.to_string())?;
        serde_json::from_str(&data).map_err(|e| e.to_string())
    } else {
        Ok(GlassMindConfig::default())
    }
}

#[tauri::command]
pub fn glass_mind_set_config(config: GlassMindConfig) -> Result<(), String> {
    let path = config_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let data = serde_json::to_string_pretty(&config).map_err(|e| e.to_string())?;
    fs::write(&path, data).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn glass_mind_ensure_dirs() -> Result<String, String> {
    let config = glass_mind_get_config()?;
    let root = Path::new(&config.root_path);
    let dirs = ["raw", "wiki", "wiki/backlog", "outputs"];
    for d in &dirs {
        let p = root.join(d);
        if !p.exists() {
            fs::create_dir_all(&p).map_err(|e| format!("Failed to create {}: {}", d, e))?;
        }
    }
    Ok(config.root_path)
}

#[tauri::command]
pub fn glass_mind_list_raw() -> Result<Vec<serde_json::Value>, String> {
    let config = glass_mind_get_config()?;
    let raw_dir = Path::new(&config.root_path).join("raw");
    if !raw_dir.is_dir() {
        return Ok(vec![]);
    }
    let mut files = Vec::new();
    if let Ok(entries) = fs::read_dir(&raw_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_file() {
                let meta = fs::metadata(&path).ok();
                files.push(serde_json::json!({
                    "name": path.file_name().unwrap_or_default().to_string_lossy(),
                    "path": path.to_string_lossy(),
                    "size": meta.as_ref().map(|m| m.len()).unwrap_or(0),
                    "modified": meta.and_then(|m| m.modified().ok())
                        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                        .map(|d| d.as_secs())
                        .unwrap_or(0),
                }));
            }
        }
    }
    files.sort_by(|a, b| {
        b["modified"].as_u64().unwrap_or(0).cmp(&a["modified"].as_u64().unwrap_or(0))
    });
    Ok(files)
}

#[tauri::command]
pub fn glass_mind_read_file(relative_path: String) -> Result<String, String> {
    let config = glass_mind_get_config()?;
    let full = Path::new(&config.root_path).join(&relative_path);
    // Security: ensure path stays within root
    let canonical_root = fs::canonicalize(&config.root_path).map_err(|e| e.to_string())?;
    let canonical_file = fs::canonicalize(&full).map_err(|e| format!("File not found: {}", e))?;
    if !canonical_file.starts_with(&canonical_root) {
        return Err("Path traversal denied".to_string());
    }
    fs::read_to_string(&canonical_file).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn glass_mind_write_file(relative_path: String, content: String) -> Result<(), String> {
    let config = glass_mind_get_config()?;
    let full = Path::new(&config.root_path).join(&relative_path);
    // Security: ensure within root
    let canonical_root = fs::canonicalize(&config.root_path).map_err(|e| e.to_string())?;
    if let Some(parent) = full.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(&full, &content).map_err(|e| e.to_string())?;
    // Verify stays within root
    let canonical_file = fs::canonicalize(&full).map_err(|e| e.to_string())?;
    if !canonical_file.starts_with(&canonical_root) {
        let _ = fs::remove_file(&canonical_file);
        return Err("Path traversal denied".to_string());
    }
    Ok(())
}

#[derive(Debug, Serialize, Deserialize)]
pub struct BacklogItem {
    pub filename: String,
    pub title: String,
    pub date: String,
    pub tags: Vec<String>,
    pub status: String,
    pub source: String,
    pub priority: String,
    pub body: String,
}

#[tauri::command]
pub fn glass_mind_list_backlog() -> Result<Vec<BacklogItem>, String> {
    let config = glass_mind_get_config()?;
    let backlog_dir = Path::new(&config.root_path).join("wiki").join("backlog");
    if !backlog_dir.is_dir() {
        return Ok(vec![]);
    }
    let mut items = Vec::new();
    if let Ok(entries) = fs::read_dir(&backlog_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) != Some("md") {
                continue;
            }
            if let Ok(content) = fs::read_to_string(&path) {
                let item = parse_backlog_file(
                    path.file_name().unwrap_or_default().to_string_lossy().to_string(),
                    &content,
                );
                items.push(item);
            }
        }
    }
    items.sort_by(|a, b| b.date.cmp(&a.date));
    Ok(items)
}

fn parse_backlog_file(filename: String, content: &str) -> BacklogItem {
    let mut title = String::new();
    let mut date = String::new();
    let mut tags = Vec::new();
    let mut status = "todo".to_string();
    let mut source = String::new();
    let mut priority = "medium".to_string();
    let mut body = String::new();
    let mut in_frontmatter = false;
    let mut past_frontmatter = false;

    for line in content.lines() {
        if line.trim() == "---" {
            if !in_frontmatter && !past_frontmatter {
                in_frontmatter = true;
                continue;
            } else if in_frontmatter {
                in_frontmatter = false;
                past_frontmatter = true;
                continue;
            }
        }
        if in_frontmatter {
            if let Some(val) = line.strip_prefix("title:") {
                title = val.trim().trim_matches('"').to_string();
            } else if let Some(val) = line.strip_prefix("date:") {
                date = val.trim().to_string();
            } else if let Some(val) = line.strip_prefix("status:") {
                status = val.trim().to_string();
            } else if let Some(val) = line.strip_prefix("source:") {
                source = val.trim().to_string();
            } else if let Some(val) = line.strip_prefix("priority:") {
                priority = val.trim().to_string();
            } else if let Some(val) = line.strip_prefix("tags:") {
                let tag_str = val.trim().trim_start_matches('[').trim_end_matches(']');
                tags = tag_str.split(',').map(|t| t.trim().to_string()).collect();
            }
        } else if past_frontmatter {
            body.push_str(line);
            body.push('\n');
        }
    }

    if title.is_empty() {
        title = filename.trim_end_matches(".md").to_string();
    }

    BacklogItem {
        filename,
        title,
        date,
        tags,
        status,
        source,
        priority,
        body: body.trim().to_string(),
    }
}

#[tauri::command]
pub fn glass_mind_list_wiki() -> Result<Vec<serde_json::Value>, String> {
    let config = glass_mind_get_config()?;
    let wiki_dir = Path::new(&config.root_path).join("wiki");
    if !wiki_dir.is_dir() {
        return Ok(vec![]);
    }
    let mut files = Vec::new();
    collect_wiki_files(&wiki_dir, &wiki_dir, &mut files, 0);
    files.sort_by(|a, b| {
        b["modified"].as_u64().unwrap_or(0).cmp(&a["modified"].as_u64().unwrap_or(0))
    });
    Ok(files)
}

fn collect_wiki_files(dir: &Path, wiki_root: &Path, files: &mut Vec<serde_json::Value>, depth: usize) {
    if depth > 3 || files.len() >= 100 {
        return;
    }
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                // Skip backlog dir — listed separately
                if path.file_name().and_then(|n| n.to_str()) == Some("backlog") {
                    continue;
                }
                collect_wiki_files(&path, wiki_root, files, depth + 1);
            } else if path.extension().and_then(|e| e.to_str()) == Some("md") {
                let relative = path.strip_prefix(wiki_root).unwrap_or(&path);
                let meta = fs::metadata(&path).ok();
                // Read first line for title
                let first_line = fs::read_to_string(&path)
                    .ok()
                    .and_then(|c| c.lines().find(|l| !l.trim().is_empty()).map(|l| l.trim_start_matches('#').trim().to_string()))
                    .unwrap_or_default();
                files.push(serde_json::json!({
                    "name": path.file_name().unwrap_or_default().to_string_lossy(),
                    "relative_path": format!("wiki/{}", relative.to_string_lossy()),
                    "title": first_line,
                    "modified": meta.and_then(|m| m.modified().ok())
                        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                        .map(|d| d.as_secs())
                        .unwrap_or(0),
                }));
            }
        }
    }
}

#[tauri::command]
pub fn glass_mind_write_index(index_json: String) -> Result<(), String> {
    let config = glass_mind_get_config()?;
    let path = Path::new(&config.root_path).join("glass-index.json");
    fs::write(&path, index_json).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn glass_mind_read_index() -> Result<String, String> {
    let config = glass_mind_get_config()?;
    let path = Path::new(&config.root_path).join("glass-index.json");
    if path.exists() {
        fs::read_to_string(&path).map_err(|e| e.to_string())
    } else {
        Ok("[]".to_string())
    }
}

#[tauri::command]
pub fn glass_mind_open_folder() -> Result<(), String> {
    let config = glass_mind_get_config()?;
    open::that(&config.root_path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn glass_mind_ingest_from_downloads() -> Result<Vec<String>, String> {
    let config = glass_mind_get_config()?;
    let target_raw = Path::new(&config.root_path).join("raw");
    if !target_raw.is_dir() {
        fs::create_dir_all(&target_raw).map_err(|e| e.to_string())?;
    }

    // Check common Downloads/glass-mind/raw/ paths
    let home = dirs::home_dir().unwrap_or_default();
    let download_candidates = vec![
        home.join("Downloads").join("glass-mind").join("raw"),
        home.join("OneDrive").join("Downloads").join("glass-mind").join("raw"),
    ];

    let mut ingested = Vec::new();
    for source_dir in &download_candidates {
        if !source_dir.is_dir() {
            continue;
        }
        if let Ok(entries) = fs::read_dir(source_dir) {
            for entry in entries.flatten() {
                let src = entry.path();
                if !src.is_file() {
                    continue;
                }
                let fname = src.file_name().unwrap_or_default().to_string_lossy().to_string();
                let dest = target_raw.join(&fname);
                // Copy then remove source
                fs::copy(&src, &dest).map_err(|e| format!("Copy {} failed: {}", fname, e))?;
                let _ = fs::remove_file(&src); // best-effort remove
                ingested.push(fname);
            }
        }
    }
    Ok(ingested)
}

#[tauri::command]
pub fn glass_mind_delete_raw_file(filename: String) -> Result<(), String> {
    let config = glass_mind_get_config()?;
    let path = Path::new(&config.root_path).join("raw").join(&filename);
    if path.exists() {
        fs::remove_file(&path).map_err(|e| e.to_string())
    } else {
        Ok(())
    }
}

// ── File Watcher ──

static WATCHER_RUNNING: AtomicBool = AtomicBool::new(false);

#[tauri::command]
pub fn glass_mind_start_watcher(app: tauri::AppHandle) -> Result<bool, String> {
    if WATCHER_RUNNING.load(Ordering::SeqCst) {
        return Ok(false); // already running
    }

    let config = glass_mind_get_config()?;
    let raw_dir = PathBuf::from(&config.root_path).join("raw");
    if !raw_dir.is_dir() {
        fs::create_dir_all(&raw_dir).map_err(|e| e.to_string())?;
    }

    WATCHER_RUNNING.store(true, Ordering::SeqCst);

    std::thread::spawn(move || {
        use notify::{Config, RecommendedWatcher, RecursiveMode, Watcher, EventKind};

        let (tx, rx) = std::sync::mpsc::channel();
        let mut watcher = match RecommendedWatcher::new(
            move |res: Result<notify::Event, notify::Error>| {
                if let Ok(event) = res {
                    let _ = tx.send(event);
                }
            },
            Config::default(),
        ) {
            Ok(w) => w,
            Err(e) => {
                eprintln!("[Glass Mind] Watcher init failed: {}", e);
                WATCHER_RUNNING.store(false, Ordering::SeqCst);
                return;
            }
        };

        if let Err(e) = watcher.watch(&raw_dir, RecursiveMode::NonRecursive) {
            eprintln!("[Glass Mind] Watch failed: {}", e);
            WATCHER_RUNNING.store(false, Ordering::SeqCst);
            return;
        }

        println!("[Glass Mind] Watching {:?} for new files", raw_dir);

        while WATCHER_RUNNING.load(Ordering::SeqCst) {
            match rx.recv_timeout(std::time::Duration::from_secs(2)) {
                Ok(event) => {
                    if matches!(event.kind, EventKind::Create(_) | EventKind::Modify(_)) {
                        for path in &event.paths {
                            if path.is_file() {
                                let fname = path.file_name()
                                    .unwrap_or_default()
                                    .to_string_lossy()
                                    .to_string();
                                println!("[Glass Mind] New file detected: {}", fname);
                                use tauri::Emitter;
                                let _ = app.emit("glass-mind-new-file", &fname);
                            }
                        }
                    }
                }
                Err(std::sync::mpsc::RecvTimeoutError::Timeout) => continue,
                Err(_) => break,
            }
        }

        println!("[Glass Mind] Watcher stopped");
        WATCHER_RUNNING.store(false, Ordering::SeqCst);
    });

    Ok(true)
}

#[tauri::command]
pub fn glass_mind_stop_watcher() -> Result<(), String> {
    WATCHER_RUNNING.store(false, Ordering::SeqCst);
    Ok(())
}

#[tauri::command]
pub fn glass_mind_is_watching() -> bool {
    WATCHER_RUNNING.load(Ordering::SeqCst)
}

// ── Quick Thought ──

#[tauri::command]
pub fn glass_mind_save_quick_thought(thought: String) -> Result<String, String> {
    let config = glass_mind_get_config()?;
    let raw_dir = Path::new(&config.root_path).join("raw");
    if !raw_dir.is_dir() {
        fs::create_dir_all(&raw_dir).map_err(|e| e.to_string())?;
    }

    let now = chrono_lite_timestamp();
    let filename = format!("{}-quick-thought.md", now);
    let content = format!(
        "---\ntitle: Quick Thought\ndate: {}\ntags: [quick-thought]\nsource: hotkey\n---\n\n{}",
        &now[..10],
        thought
    );
    let path = raw_dir.join(&filename);
    fs::write(&path, content).map_err(|e| e.to_string())?;
    Ok(filename)
}

fn chrono_lite_timestamp() -> String {
    let d = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    // Simple UTC timestamp: YYYY-MM-DD-HHmmss
    let secs_per_day = 86400u64;
    let days = d / secs_per_day;
    let time_of_day = d % secs_per_day;
    let hours = time_of_day / 3600;
    let mins = (time_of_day % 3600) / 60;
    let secs_rem = time_of_day % 60;
    // Approximate date from epoch days (good enough for filenames)
    let (y, m, day) = days_to_date(days);
    format!("{:04}-{:02}-{:02}-{:02}{:02}{:02}", y, m, day, hours, mins, secs_rem)
}

fn days_to_date(days: u64) -> (u64, u64, u64) {
    // Algorithm from http://howardhinnant.github.io/date_algorithms.html
    let z = days + 719468;
    let era = z / 146097;
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    (y, m, d)
}

// ── Gather wiki context for BrainChat ──

#[tauri::command]
pub fn glass_mind_gather_context(max_chars: Option<usize>) -> Result<String, String> {
    let config = glass_mind_get_config()?;
    let wiki_dir = Path::new(&config.root_path).join("wiki");
    let backlog_dir = wiki_dir.join("backlog");
    let max = max_chars.unwrap_or(30000);
    let mut context = String::new();

    // Recent wiki files
    context.push_str("## Recent Processed Notes\n\n");
    if let Ok(mut files) = collect_md_files(&wiki_dir, &backlog_dir) {
        files.sort_by(|a, b| b.1.cmp(&a.1)); // by modified desc
        for (path, _) in files.iter().take(10) {
            if context.len() >= max { break; }
            if let Ok(content) = fs::read_to_string(path) {
                let fname = path.file_name().unwrap_or_default().to_string_lossy();
                context.push_str(&format!("### {}\n{}\n\n", fname, content));
            }
        }
    }

    // Backlog items
    context.push_str("## Current Backlog\n\n");
    if let Ok(entries) = fs::read_dir(&backlog_dir) {
        for entry in entries.flatten() {
            if context.len() >= max { break; }
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) == Some("md") {
                if let Ok(content) = fs::read_to_string(&path) {
                    let fname = path.file_name().unwrap_or_default().to_string_lossy();
                    context.push_str(&format!("- **{}**: {}\n", fname, content.lines().take(5).collect::<Vec<_>>().join(" ")));
                }
            }
        }
    }

    // Truncate if needed
    if context.len() > max {
        context.truncate(max);
        context.push_str("\n\n[...context truncated]");
    }

    Ok(context)
}

fn collect_md_files(dir: &Path, exclude: &Path) -> Result<Vec<(PathBuf, u64)>, std::io::Error> {
    let mut results = Vec::new();
    if !dir.is_dir() { return Ok(results); }
    for entry in fs::read_dir(dir)?.flatten() {
        let path = entry.path();
        if path.is_dir() {
            if path == exclude { continue; }
            if let Ok(mut sub) = collect_md_files(&path, exclude) {
                results.append(&mut sub);
            }
        } else if path.extension().and_then(|e| e.to_str()) == Some("md") {
            let modified = fs::metadata(&path).ok()
                .and_then(|m| m.modified().ok())
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_secs())
                .unwrap_or(0);
            results.push((path, modified));
        }
    }
    Ok(results)
}
