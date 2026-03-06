// Glass AI Desktop — Main Entry Point
// System tray, global hotkeys, auto-start, and IPC bridge

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod tray;

use tauri::Manager;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut};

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

fn main() {
    tauri::Builder::default()
        // Auto-start on system boot
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec![]),
        ))
        // Global keyboard shortcut plugin (handler registered in .setup())
        // Desktop notifications
        .plugin(tauri_plugin_notification::init())
        // Shell commands
        .plugin(tauri_plugin_shell::init())
        // Setup: tray icon + global shortcut registration
        .setup(|app| {
            // ── System Tray ──
            let handle = app.handle().clone();
            if let Err(e) = tray::create_tray(&handle) {
                eprintln!("[Glass AI] Failed to create system tray: {}", e);
                // Non-fatal — app still works without tray
            }

            // ── Global Shortcut: Ctrl+G (Windows/Linux) / Cmd+G (macOS) ──
            let shortcut = Shortcut::new(Some(Modifiers::CONTROL), Code::KeyG);
            let handle_for_shortcut = app.handle().clone();

            app.handle().plugin(
                tauri_plugin_global_shortcut::Builder::new()
                    .with_handler(move |_app, _shortcut, event| {
                        if event.state == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                            if let Some(window) = handle_for_shortcut.get_webview_window("main") {
                                // Toggle visibility: if visible and focused, hide; otherwise show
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
                    })
                    .build(),
            )?;

            // Register the shortcut
            app.global_shortcut().register(shortcut).unwrap_or_else(|e| {
                eprintln!("[Glass AI] Failed to register Ctrl+G shortcut: {}", e);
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
        ])
        .run(tauri::generate_context!())
        .expect("Failed to launch Glass AI Desktop");
}
