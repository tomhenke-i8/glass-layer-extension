// Glass AI — System Tray
// Persistent tray icon with quick-access menu

use tauri::{
    AppHandle, Emitter,
    tray::{TrayIconBuilder, MouseButton, MouseButtonState, TrayIconEvent},
    menu::{Menu, MenuItem},
    Manager,
};

pub fn create_tray(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let show = MenuItem::with_id(app, "show", "Show Glass AI", true, None::<&str>)?;
    let companion = MenuItem::with_id(app, "companion", "Companion Mode: Active", true, None::<&str>)?;
    let reports = MenuItem::with_id(app, "reports", "Generate Report Now", true, None::<&str>)?;
    let separator = MenuItem::with_id(app, "sep", "─────────────", false, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit Glass AI", true, None::<&str>)?;

    let menu = Menu::with_items(app, &[&show, &companion, &reports, &separator, &quit])?;

    TrayIconBuilder::new()
        .icon(app.default_window_icon().cloned().expect("No default window icon set"))
        .menu(&menu)
        .tooltip("Glass AI — Universal Companion")
        .on_menu_event(move |app, event| {
            match event.id().as_ref() {
                "show" => {
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
                "companion" => {
                    // Toggle companion mode — emit event to React
                    let _ = app.emit("toggle-companion", ());
                }
                "reports" => {
                    // Trigger report generation — emit event to React
                    let _ = app.emit("generate-report", ());
                }
                "quit" => {
                    app.exit(0);
                }
                _ => {}
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .build(app)?;

    Ok(())
}
