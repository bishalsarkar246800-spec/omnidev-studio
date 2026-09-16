<div align="center">

<img src="build/icon.png" width="112" height="112" alt="OmniDev Studio Icon" />

# OmniDev Studio

**All-in-One Desktop AI Coding, Terminal, Git Graph & Live Preview Workspace.**  
*Built with Electron, React, TypeScript, Monaco Editor, and `xterm.js`.*

[![Electron](https://img.shields.io/badge/Electron-Vite-47848F?style=flat&logo=electron&logoColor=white)](https://electron-vite.org/)
[![React](https://img.shields.io/badge/React-TypeScript-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![Monaco](https://img.shields.io/badge/Editor-Monaco%200.52-007ACC?style=flat&logo=visualstudiocode&logoColor=white)](#tech-stack--architecture)
[![Version](https://img.shields.io/badge/Version-1.5.0-8B5CF6?style=flat)](package.json)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat)](package.json)

</div>

---

## Overview & Key Features

**OmniDev Studio** is a desktop developer workspace that unifies a Monaco code editor, integrated PTY terminals, a GitLens-style commit graph, live localhost preview, Docker controls, VS Code extension browsing, and embedded Web/API AI assistants inside a custom Obsidian Zinc interface.

- **VS Code Dark Modern + macOS Glassmorphism UI:** Unified movable Activity Bar (`Left` | `Right` | `Top`), native macOS vibrancy, `24px` interactive Status Bar, Seti/Material colored file icons, Notification Center drawer, Accounts popover, Pin/Drag-to-Reorder tabs, and Finder Drag & Drop.
- **Monaco Editor, Quick Open & Power Features:** Smooth blinking cursor with instant auto-focus, live AI Ghost-Text Autocomplete (`Tab`), Language Mode QuickPick (`⌘K M`), native `⌘S` Save As for `Untitled-*`, interactive Breadcrumbs dropdown, Markdown Live Split Preview, and global Search & Replace (`Cmd+Shift+F`).
- **GitLens Commit Graph & Side-by-Side Diff Editor:** Interactive multi-lane SVG commit graph, staged/unstaged changes, and Monaco `HEAD ↔ Working Tree` Side-by-Side/Inline Diff Editor.
- **Multi-Terminal, Split Shells & Debug Console:** Right-side terminal sessions sidebar, side-by-side split `zsh` shells (`node-pty` + `@xterm/xterm`), 1-click `✨ Fix with AI` error handoff, and interactive `DEBUG CONSOLE` REPL.
- **Web AI & Multi-File AI Agent Composer:** Embedded Web AI pane (Gemini, ChatGPT, Claude, DeepSeek, v0) alongside Multi-File AI Agent Composer with 1-click `Accept All`, OS Keychain (`safeStorage`) encrypted key storage, and `465 KB` instant OTA delta updates.
- **Extensions, Live Preview & Docker Panel:** Clean fresh-start Open-VSX marketplace (zero pre-installed bloat, VS Code blue progress bar, Popular/Recommended catalog & `.vsix` install), live localhost preview, and Docker container controls.

---

## Tech Stack & Architecture

OmniDev Studio follows Electron's three-process security model built with **`electron-vite`**:

| Process / Layer | Technologies |
| :--- | :--- |
| **Main Process** (`src/main/`) | Electron, TypeScript, `node-pty`, native macOS App/Dock menus & IPC handlers |
| **Preload Bridge** (`src/preload/`) | `@electron-toolkit/preload` secure `contextBridge` APIs |
| **Renderer UI** (`src/renderer/`) | React, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), `@monaco-editor/react`, `@xterm/xterm`, `react-resizable-panels`, `lucide-react` |
| **Packaging** | `electron-builder` (macOS `arm64` `.dmg` / `.zip` / `.app`) |

---

## Project Structure

```text
OmniDev-Studio/
├── build/                          # macOS icon assets (icon.icns, icon.png)
├── src/
│   ├── main/
│   │   ├── index.ts                # Electron main process, IPC, PTY & file dialogs
│   │   └── menu.ts                 # Native macOS App, File, View, and Terminal menus
│   ├── preload/
│   │   └── index.ts                # Secure preload bridge
│   └── renderer/
│       ├── index.html
│       └── src/
│           ├── App.tsx             # Main workspace layout
│           ├── components/         # ChatSidebar, CommandPalette, DiffReviewModal,
│           │                       # DockerPanel, ExtensionsPanel, FileTree,
│           │                       # GitLensPanel, LivePreview, TerminalPane, WebAIPane
│           ├── services/themes.ts  # Theme registry and loader
│           └── themes/             # 15 bundled JSON color themes
├── electron.vite.config.ts         # Main, preload, and renderer build config
├── electron-builder.yml            # macOS arm64 distribution config
└── package.json                    # Scripts and dependencies (v1.2.0)
```

---

## Install & Auto-Updates (macOS DMG & Windows EXE)

- **macOS (Apple Silicon):** Download `OmniDev-Studio-<version>-arm64.dmg` from [GitHub Releases](https://github.com/bishalsarkar246800-spec/omnidev-studio/releases/latest) and drag **OmniDev Studio.app** into **Applications**.
- **Windows (x64):** Download `OmniDev-Studio-<version>-win-x64-Setup.exe` from [GitHub Releases](https://github.com/bishalsarkar246800-spec/omnidev-studio/releases/latest) and run the installer.

Once installed, OmniDev Studio automatically checks GitHub Releases on launch (after 2s), every 30 minutes, on window focus (every 15m), or manually via **OmniDev Studio → Check for Updates...**. Whenever a newer release is published, a **Download Update** button appears in the top bar (and bottom-right toast) to download the verified platform `.zip`, replace the app in place, and restart automatically.

### Publishing an Update (For Maintainers)

- **One-command local release (macOS Apple Silicon):**
  ```bash
  npm run release:mac -- 1.2.1
  ```
  Bumps `package.json`, builds the production bundle, packages `.dmg` + OTA `.zip`, pushes `main` and tag `v1.2.1`, and publishes the GitHub Release.
- **Automated GitHub Actions release:** Push a semver tag (`git tag v1.2.1 && git push origin v1.2.1`) and `.github/workflows/release-mac.yml` builds and publishes both `.dmg` and `.zip` automatically.

---

## Getting Started / Local Setup

### Prerequisites
- **Node.js 20+** and **npm**
- **macOS** (Apple Silicon `arm64` for native `.dmg` builds) with Xcode Command Line Tools for `node-pty` native rebuilds

### Install & Run in Development

```bash
git clone https://github.com/bishalsarkar246800-spec/OmniDev-Studio.git
cd OmniDev-Studio
npm install
npm run dev
```

### Typecheck, Lint & Build macOS Installer

```bash
# Run TypeScript checks (Node + Web)
npm run typecheck

# Build production bundle
npm run build

# Package macOS .app / .dmg (arm64)
npm run build:mac
```

---

## Author

**Bishal Sarkar**  
GitHub: [@bishalsarkar246800-spec](https://github.com/bishalsarkar246800-spec)
