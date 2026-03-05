# Glass AI Desktop — Joint Action Plan

## What's Done (by Lovable)

✅ Tauri configuration (`src-tauri/tauri.conf.json`)
✅ Rust project setup (`src-tauri/Cargo.toml`)  
✅ Main entry point with system tray, global hotkeys, auto-start (`src-tauri/src/main.rs`)
✅ System tray with menu: Show, Companion Mode, Generate Report, Quit (`src-tauri/src/tray.rs`)
✅ React-side desktop bridge — `isDesktopApp()`, IPC hooks, event listeners (`src/lib/desktop-bridge.ts`)
✅ CSP security policy configured for Supabase connections
✅ Bundle config for Windows (.exe), Mac (.dmg), Linux (.AppImage)

## What You Do (on your machine)

### One-Time Setup (30 minutes)

1. **Install Rust**
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   source $HOME/.cargo/env
   ```

2. **Install Tauri CLI**
   ```bash
   cargo install tauri-cli
   ```

3. **Platform-specific requirements**
   - **macOS:** Xcode Command Line Tools (`xcode-select --install`)
   - **Windows:** Visual Studio Build Tools (C++ workload)
   - **Linux:** `sudo apt install libwebkit2gtk-4.1-dev build-essential`

4. **Pull the repo from GitHub** (connect via Lovable Settings → GitHub)
   ```bash
   git clone <your-repo-url>
   cd <project-folder>
   npm install
   ```

### Run in Development (2 minutes)

```bash
cargo tauri dev
```

This opens your Glass AI React app in a native desktop window with:
- System tray icon (click to show/hide)
- Global hotkey: Ctrl+G (Windows/Linux) or Cmd+G (Mac) to toggle
- Auto-start on boot capability

### Build Installers (5 minutes)

```bash
cargo tauri build
```

Output:
- **Windows:** `src-tauri/target/release/bundle/msi/GlassAI_0.1.0_x64.msi`
- **macOS:** `src-tauri/target/release/bundle/dmg/GlassAI_0.1.0_aarch64.dmg`
- **Linux:** `src-tauri/target/release/bundle/appimage/GlassAI_0.1.0_amd64.AppImage`

### Code Signing (for distribution)

**macOS:**
1. Enroll in Apple Developer Program ($99/yr)
2. Create Developer ID certificate in Xcode
3. Set `signingIdentity` in `tauri.conf.json`

**Windows:**
1. Purchase code signing certificate (~$200-300/yr from DigiCert, Sectigo, etc.)
2. Set `certificateThumbprint` in `tauri.conf.json`

### Auto-Update (optional, future)

Tauri has built-in update support. When ready:
1. Host update files on GitHub Releases or S3
2. Add `tauri-plugin-updater` to Cargo.toml
3. Configure update URL in tauri.conf.json

## Difficulty Assessment — You're Right, It's Not That Hard

| Step | Time | Difficulty |
|------|------|-----------|
| Install Rust + Tauri | 15 min | Copy-paste commands |
| `cargo tauri dev` (first run) | 5 min | Compiles everything |
| See your app in a desktop window | Instant | It just works |
| Build installer | 5 min | One command |
| Code signing | 30-60 min | Follow docs, one-time |
| Add native features (screen capture, clipboard) | Hours each | I write the Rust, you compile |

**Total to first working desktop app: ~30 minutes.**

The React app works identically. Zero code changes needed. The Tauri shell just wraps it in a native window with superpowers.
