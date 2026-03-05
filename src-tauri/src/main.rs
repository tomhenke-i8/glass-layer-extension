// Glass AI Desktop — Main Entry Point
// System tray, global hotkeys, auto-start, and IPC bridge

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod tray;

use tauri::Manager;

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

/// Phase 2: Capture a screenshot of the primary screen or a specific window.
/// Returns base64-encoded PNG data for Vision AI analysis.
#[tauri::command]
fn capture_screen(_window_title: Option<String>) -> Result<String, String> {
    // TODO: Implement with `xcap` or `screenshots` crate
    // For now, return a stub so the React side can build against the API
    Err("Screen capture not yet implemented — coming in Phase 2".to_string())
}

/// Phase 3: Get information about the currently focused window.
/// Enables contextual guidance for non-browser applications.
#[tauri::command]
fn get_active_window() -> Result<serde_json::Value, String> {
    // TODO: Implement with `active-win` or Windows API calls
    // Stub returns an example structure the React side can consume
    Err("Active window detection not yet implemented — coming in Phase 3".to_string())
}

fn main() {
    tauri::Builder::default()
        // Auto-start on system boot
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec![]),
        ))
        // Global keyboard shortcut (Ctrl+G / Cmd+G)
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        // Desktop notifications
        .plugin(tauri_plugin_notification::init())
        // Shell commands
        .plugin(tauri_plugin_shell::init())
        // Setup event handlers
        .setup(|_app| {
            // Tray icon and global shortcuts will be enabled once icons are added
            // For now, the app runs as a simple native window
            Ok(())
        })
        // IPC commands accessible from React
        .invoke_handler(tauri::generate_handler![
            get_platform_info,
            notify_user,
            capture_screen,
            get_active_window,
        ])
        .run(tauri::generate_context!())
        .expect("Failed to launch Glass AI Desktop");
}
