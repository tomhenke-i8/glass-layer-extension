// Glass AI Desktop — Main Entry Point
// System tray, global hotkeys, auto-start, clipboard monitoring, and IPC bridge

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod tray;
mod glass_mind;

use tauri::{Emitter, Manager};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut};
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

#[tauri::command]
fn get_platform_info() -> serde_json::Value {
    serde_json::json!({
        "platform": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
        "version": env!("CARGO_PKG_VERSION"),
        "mode": "desktop"
    })
}

#[tauri::command]
fn notify_user(title: String, body: String, _app: tauri::AppHandle) {
    println!("[Glass AI Notification] {}: {}", title, body);
}

/// Phase 2: Capture a screenshot of the primary screen.
/// Returns base64-encoded PNG data for Vision AI analysis.
#[tauri::command]
fn capture_screen(_window_title: Option<String>) -> Result<String, String> {
    use xcap::Monitor;
    use std::io::Cursor;

    let monitors = Monitor::all().map_err(|e| format!("Failed to list monitors: {}", e))?;
    let monitor = monitors.first().ok_or("No monitors found")?;
    let image = monitor.capture_image().map_err(|e| format!("Capture failed: {}", e))?;

    // Encode to PNG then base64
    let mut buf = Cursor::new(Vec::new());
    image
        .write_to(&mut buf, xcap::image::ImageFormat::Png)
        .map_err(|e| format!("PNG encode failed: {}", e))?;

    use base64::Engine;
    let b64 = base64::engine::general_purpose::STANDARD.encode(buf.into_inner());
    Ok(b64)
}

/// Phase 3: Get information about the currently focused window.
/// Enables contextual guidance for non-browser applications.
#[tauri::command]
fn get_active_window() -> Result<serde_json::Value, String> {
    let win = active_win_pos_rs::get_active_window();
    match win {
        Ok(w) => Ok(serde_json::json!({
            "title": w.title,
            "processName": w.process_path,
            "pid": w.process_id,
        })),
        Err(()) => Err("Could not detect active window".to_string()),
    }
}

/// Phase 6b: Scan a directory for text-based files and return their contents.
/// Used for local file indexing — sends file data to the index-files edge function.
#[tauri::command]
fn scan_directory(dir_path: String, extensions: Option<Vec<String>>) -> Result<serde_json::Value, String> {
    use std::path::Path;

    let path = Path::new(&dir_path);
    if !path.is_dir() {
        return Err(format!("Not a directory: {}", dir_path));
    }

    let allowed_ext: Vec<String> = extensions.unwrap_or_else(|| {
        vec![
            "txt", "md", "csv", "json", "xml", "html", "log",
            "rs", "ts", "tsx", "js", "jsx", "py", "toml", "yaml", "yml",
            "sql", "sh", "bat", "cfg", "ini", "env",
        ].into_iter().map(String::from).collect()
    });

    let mut files = Vec::new();
    let max_files = 50;
    let max_file_size = 50_000u64; // 50KB per file

    fn walk_dir(
        dir: &Path,
        files: &mut Vec<serde_json::Value>,
        allowed: &[String],
        max: usize,
        max_size: u64,
        depth: usize,
    ) {
        if depth > 5 || files.len() >= max {
            return;
        }
        if let Ok(entries) = std::fs::read_dir(dir) {
            for entry in entries.flatten() {
                if files.len() >= max {
                    break;
                }
                let path = entry.path();
                if path.is_dir() {
                    // Skip hidden dirs and common large dirs
                    let name = path.file_name().unwrap_or_default().to_string_lossy();
                    if name.starts_with('.') || name == "node_modules" || name == "target" || name == "__pycache__" {
                        continue;
                    }
                    walk_dir(&path, files, allowed, max, max_size, depth + 1);
                } else if path.is_file() {
                    let ext = path.extension().unwrap_or_default().to_string_lossy().to_lowercase();
                    if !allowed.iter().any(|a| a == &ext) {
                        continue;
                    }
                    if let Ok(meta) = std::fs::metadata(&path) {
                        if meta.len() > max_size {
                            continue;
                        }
                    }
                    if let Ok(content) = std::fs::read_to_string(&path) {
                        files.push(serde_json::json!({
                            "name": path.file_name().unwrap_or_default().to_string_lossy(),
                            "path": path.to_string_lossy(),
                            "extension": ext,
                            "size_bytes": content.len(),
                            "content": content,
                        }));
                    }
                }
            }
        }
    }

    walk_dir(path, &mut files, &allowed_ext, max_files, max_file_size, 0);

    Ok(serde_json::json!({
        "directory": dir_path,
        "files_found": files.len(),
        "files": files,
    }))
}



#[derive(Clone, serde::Serialize)]
struct ClipboardEntry {
    text: String,
    timestamp: u64,
    source_window: String,
}

struct ClipboardState {
    history: Vec<ClipboardEntry>,
    last_content: String,
    monitoring: bool,
}

type ClipboardStore = Arc<Mutex<ClipboardState>>;

/// Get the clipboard history (last 50 entries).
#[tauri::command]
fn get_clipboard_history(state: tauri::State<'_, ClipboardStore>) -> Vec<ClipboardEntry> {
    let store = state.lock().unwrap();
    store.history.clone()
}

/// Toggle clipboard monitoring on/off.
#[tauri::command]
fn set_clipboard_monitoring(enabled: bool, state: tauri::State<'_, ClipboardStore>) -> bool {
    let mut store = state.lock().unwrap();
    store.monitoring = enabled;
    enabled
}

/// Check if clipboard monitoring is active.
#[tauri::command]
fn get_clipboard_monitoring_status(state: tauri::State<'_, ClipboardStore>) -> bool {
    let store = state.lock().unwrap();
    store.monitoring
}

/// Clear clipboard history.
#[tauri::command]
fn clear_clipboard_history(state: tauri::State<'_, ClipboardStore>) {
    let mut store = state.lock().unwrap();
    store.history.clear();
}

/// Show the transparent overlay window.
#[tauri::command]
fn show_overlay(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        window.show().map_err(|e| e.to_string())?;
        // Make it ignore mouse events (click-through)
        window.set_ignore_cursor_events(true).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Hide the transparent overlay window.
#[tauri::command]
fn hide_overlay(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Position the overlay window to match a specific monitor.
#[tauri::command]
fn position_overlay(app: tauri::AppHandle, x: i32, y: i32, width: u32, height: u32) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        use tauri::{LogicalPosition, LogicalSize};
        window.set_position(LogicalPosition::new(x as f64, y as f64)).map_err(|e| e.to_string())?;
        window.set_size(LogicalSize::new(width as f64, height as f64)).map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn main() {
    // Initialize clipboard state
    let clipboard_state: ClipboardStore = Arc::new(Mutex::new(ClipboardState {
        history: Vec::new(),
        last_content: String::new(),
        monitoring: false,
    }));

    let clipboard_for_poll = clipboard_state.clone();

    tauri::Builder::default()
        .manage(clipboard_state)
        // Auto-start on system boot
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec![]),
        ))
        // Global keyboard shortcut plugin
        // Desktop notifications
        .plugin(tauri_plugin_notification::init())
        // Shell commands
        .plugin(tauri_plugin_shell::init())
        // Clipboard access
        .plugin(tauri_plugin_clipboard_manager::init())
        // Setup: tray icon + global shortcut + clipboard polling
        .setup(move |app| {
            // ── System Tray ──
            let handle = app.handle().clone();
            if let Err(e) = tray::create_tray(&handle) {
                eprintln!("[Glass AI] Failed to create system tray: {}", e);
            }

            // ── Global Shortcuts ──
            let shortcut_toggle = Shortcut::new(Some(Modifiers::CONTROL), Code::KeyG);
            let shortcut_thought = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyN);
            let handle_for_shortcut = app.handle().clone();
            let handle_for_thought = app.handle().clone();

            app.handle().plugin(
                tauri_plugin_global_shortcut::Builder::new()
                    .with_handler(move |_app, shortcut, event| {
                        if event.state != tauri_plugin_global_shortcut::ShortcutState::Pressed {
                            return;
                        }

                        // Ctrl+G — toggle window
                        if shortcut.matches(Modifiers::CONTROL, Code::KeyG) {
                            if let Some(window) = handle_for_shortcut.get_webview_window("main") {
                                let is_visible = window.is_visible().unwrap_or(false);
                                let is_focused = window.is_focused().unwrap_or(false);
                                if is_visible && is_focused {
                                    let _ = window.hide();
                                } else {
                                    let _ = window.show();
                                    let _ = window.set_focus();
                                }
                            }
                        }

                        // Ctrl+Shift+N — Quick Thought
                        if shortcut.matches(Modifiers::CONTROL | Modifiers::SHIFT, Code::KeyN) {
                            if let Some(window) = handle_for_thought.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                                // Navigate to glass-mind and open quick thought
                                let _ = window.emit("glass-mind-quick-thought", ());
                            }
                        }
                    })
                    .build(),
            )?;

            // Register shortcuts
            app.global_shortcut().register(shortcut_toggle).unwrap_or_else(|e| {
                eprintln!("[Glass AI] Failed to register Ctrl+G shortcut: {}", e);
            });
            app.global_shortcut().register(shortcut_thought).unwrap_or_else(|e| {
                eprintln!("[Glass AI] Failed to register Ctrl+Shift+N shortcut: {}", e);
            });

            // ── Clipboard Polling (every 2 seconds) ──
            let clipboard_store = clipboard_for_poll.clone();
            let app_handle = app.handle().clone();
            std::thread::spawn(move || {
                loop {
                    std::thread::sleep(std::time::Duration::from_secs(2));

                    let is_monitoring = {
                        let store = clipboard_store.lock().unwrap();
                        store.monitoring
                    };

                    if !is_monitoring {
                        continue;
                    }

                    // Read clipboard via the plugin
                    if let Ok(text) = app_handle.clipboard().read_text() {
                        let text = text.trim().to_string();
                        if text.is_empty() {
                            continue;
                        }

                        let mut store = clipboard_store.lock().unwrap();
                        if text != store.last_content {
                            store.last_content = text.clone();

                            // Get active window for context
                            let source = active_win_pos_rs::get_active_window()
                                .map(|w| w.title)
                                .unwrap_or_default();

                            let timestamp = SystemTime::now()
                                .duration_since(UNIX_EPOCH)
                                .unwrap_or_default()
                                .as_secs();

                            let entry = ClipboardEntry {
                                text,
                                timestamp,
                                source_window: source,
                            };

                            // Emit to frontend
                            if let Some(window) = app_handle.get_webview_window("main") {
                                let _ = window.emit("clipboard-change", &entry);
                            }

                            store.history.push(entry);
                            // Cap at 50 entries
                            if store.history.len() > 50 {
                                store.history.remove(0);
                            }
                        }
                    }
                }
            });

            println!("[Glass AI] Desktop app ready — Ctrl+G to toggle window");

            Ok(())
        })
        // IPC commands accessible from React
        .invoke_handler(tauri::generate_handler![
            get_platform_info,
            notify_user,
            capture_screen,
            get_active_window,
            get_clipboard_history,
            set_clipboard_monitoring,
            get_clipboard_monitoring_status,
            clear_clipboard_history,
            scan_directory,
            show_overlay,
            hide_overlay,
            position_overlay,
            glass_mind::glass_mind_get_config,
            glass_mind::glass_mind_set_config,
            glass_mind::glass_mind_ensure_dirs,
            glass_mind::glass_mind_list_raw,
            glass_mind::glass_mind_read_file,
            glass_mind::glass_mind_write_file,
            glass_mind::glass_mind_list_backlog,
            glass_mind::glass_mind_list_wiki,
            glass_mind::glass_mind_write_index,
            glass_mind::glass_mind_read_index,
            glass_mind::glass_mind_open_folder,
            glass_mind::glass_mind_ingest_from_downloads,
            glass_mind::glass_mind_delete_raw_file,
            glass_mind::glass_mind_start_watcher,
            glass_mind::glass_mind_stop_watcher,
            glass_mind::glass_mind_is_watching,
            glass_mind::glass_mind_save_quick_thought,
            glass_mind::glass_mind_gather_context,
        ])
        .run(tauri::generate_context!())
        .expect("Failed to launch Glass AI Desktop");
}
