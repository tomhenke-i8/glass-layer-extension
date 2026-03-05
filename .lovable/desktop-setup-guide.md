# Glass AI Desktop — Step-by-Step Setup Guide

## Step 1: Install Rust (5 min)

**macOS / Linux:**
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env
```

**Windows:**
Download and run: [https://rustup.rs](https://rustup.rs)

Verify: `rustc --version`

📖 [Rust installation docs](https://www.rust-lang.org/tools/install)

---

## Step 2: Install Platform Prerequisites (5-10 min)

**macOS:**
```bash
xcode-select --install
```

**Windows:**
- Download [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
- Select "Desktop development with C++" workload during install

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

📖 [Tauri v2 prerequisites by platform](https://v2.tauri.app/start/prerequisites/)

---

## Step 3: Install Tauri CLI (2 min)

```bash
cargo install tauri-cli --version "^2"
```

📖 [Tauri CLI reference](https://v2.tauri.app/reference/cli/)

---

## Step 4: Connect Lovable to GitHub & Clone (5 min)

1. In Lovable: **Settings → Connectors → GitHub** → connect your account
2. Push your project to a GitHub repo
3. On your machine:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
npm install
```

📖 [Lovable GitHub integration docs](https://docs.lovable.dev/integrations/git)

---

## Step 5: Run in Development (2 min)

```bash
cargo tauri dev
```

🎉 **That's it.** Your Glass AI app opens in a native desktop window with:
- System tray icon (click to show/hide)
- Global hotkey: `Ctrl+G` (Win/Linux) or `Cmd+G` (Mac)
- Auto-start on boot capability

First run takes ~3-5 min to compile Rust. Subsequent runs are fast.

---

## Step 6: Build Installers (5 min)

```bash
cargo tauri build
```

**Output locations:**
| Platform | File | Path |
|----------|------|------|
| Windows | `.msi` installer | `src-tauri/target/release/bundle/msi/` |
| macOS | `.dmg` disk image | `src-tauri/target/release/bundle/dmg/` |
| Linux | `.AppImage` | `src-tauri/target/release/bundle/appimage/` |

---

## Step 7 (Optional): Code Signing for Distribution

**macOS:**
1. Enroll in [Apple Developer Program](https://developer.apple.com/programs/) ($99/yr)
2. Create a Developer ID certificate in Xcode
3. Set `signingIdentity` in `src-tauri/tauri.conf.json`

**Windows:**
1. Purchase a code signing certificate (~$200-300/yr from [DigiCert](https://www.digicert.com/signing/code-signing-certificates) or [Sectigo](https://sectigo.com/signing-certificates/code-signing))
2. Set `certificateThumbprint` in `src-tauri/tauri.conf.json`

📖 [Tauri code signing guide](https://v2.tauri.app/distribute/)

---

## Quick Reference

| Step | Time | Difficulty |
|------|------|-----------|
| Install Rust | 5 min | Copy-paste one command |
| Platform prerequisites | 5-10 min | One-time installs |
| Install Tauri CLI | 2 min | One command |
| Clone & npm install | 5 min | Standard git workflow |
| `cargo tauri dev` | 2 min | One command, it just works |
| Build installer | 5 min | One command |
| Code signing | 30-60 min | Follow docs, one-time |

**Total to first working desktop app: ~20-30 minutes.**

---

## What's Next (I Build, You Compile)

Once the basic desktop app is running, I can add native features that you just pull and recompile:

1. **Screen Capture** — Vision AI reads any app on your desktop
2. **Clipboard Monitoring** — Glass Layer detects copied content and offers contextual help
3. **File System Access** — Watch folders, auto-process documents
4. **Native Notifications** — OS-level alerts from Glass AI
5. **Auto-Updater** — Ship new versions seamlessly via GitHub Releases

📖 [Tauri Plugins Directory](https://v2.tauri.app/plugin/)
