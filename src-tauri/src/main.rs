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
        ])
        .run(tauri::generate_context!())
        .expect("Failed to launch Glass AI Desktop");
}
