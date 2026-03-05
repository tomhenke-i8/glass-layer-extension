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
fn notify_user(title: String, body: String, app: tauri::AppHandle) {
    // Will use tauri-plugin-notification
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
        .setup(|app| {
            // Create system tray
            tray::create_tray(app.handle())?;

            // Register global shortcut: Ctrl+G (Windows/Linux) or Cmd+G (macOS)
            let app_handle = app.handle().clone();
            use tauri_plugin_global_shortcut::ShortcutState;

            app.handle().plugin(
                tauri_plugin_global_shortcut::Builder::new()
                    .with_handler(move |_shortcut, event| {
                        if event.state() == ShortcutState::Pressed {
                            // Toggle main window visibility
                            if let Some(window) = app_handle.get_webview_window("main") {
                                if window.is_visible().unwrap_or(false) {
                                    let _ = window.hide();
                                } else {
                                    let _ = window.show();
                                    let _ = window.set_focus();
                                }
                            }
                        }
                    })
                    .build(),
            )?;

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
