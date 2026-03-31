# Glass AI — Desktop App (Tauri)

This directory contains the Tauri configuration for the Glass AI desktop application.
The Glass Layer technology works identically on desktop as it does in the browser extension,
but with additional native capabilities: system tray, global hotkeys, screen capture, and clipboard monitoring.

## Prerequisites

1. Install Rust: `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
2. Install Tauri CLI: `cargo install tauri-cli`

## Development

```bash
# From project root
cargo tauri dev
```

## Build Installers

```bash
# Creates .exe (Windows), .dmg (Mac), .AppImage (Linux)
cargo tauri build
```

## Architecture

```
src-tauri/
├── Cargo.toml          # Rust dependencies
├── tauri.conf.json      # App config (name, window, permissions)
├── src/
│   ├── main.rs          # Entry point — system tray, hotkeys, IPC
│   ├── tray.rs          # System tray menu and icon
│   ├── hotkeys.rs       # Global hotkey registration (Ctrl+G)
│   └── screen.rs        # Screen capture for vision AI (future)
├── icons/               # App icons for all platforms
└── capabilities/        # Tauri v2 permission declarations
```

The React app runs inside the Tauri webview unchanged.
Native features communicate with React via Tauri's IPC bridge (`@tauri-apps/api`).
