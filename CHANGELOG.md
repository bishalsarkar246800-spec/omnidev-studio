# Changelog

All notable changes to **OmniDev Studio** are documented in this file.

## [1.7.0] - 2026-12-25

### Added
- **Apple macOS Liquid Glass Native UI Edition (`LiquidGlassTabs.tsx`)**: Spring-physics frosted specular glass capsule indicators (`cubic-bezier(0.22, 1, 0.36, 1)`) that glide smoothly across Right Panel (`Web AI | Agent | Preview`), Bottom Panel (`Problems | Output | Debug | Terminal | Ports`), AI Agent Mode selector (`Code | Architect | Debug | Ask`), and Activity Bar icons.
- **Strict macOS vs Windows Platform Separation**: Automatic `data-platform="darwin"` / `"win32"` theming — macOS receives SF Pro typography, `40px` Unified Toolbar with pixel-centered traffic lights (`trafficLightPosition: { x: 14, y: 12 }`), Control Center floating glass toggle capsule, Safari/Arc-style floating glass editor tabs, `#0A84FF` Apple System Blue accents, and native inactive-window blur dimming (`visualEffectState: 'followWindow'`); Windows retains clean native Fluent chrome with Minimize/Maximize/Close window controls.

## [1.6.2] - 2026-12-21

### Improved
- **Continuous VS Code `expand` Cursor Animation**: Overrode Monaco's 20-iteration limit and typing-freeze so the cursor smoothly shrinks toward center (`scaleY(1) ↔ scaleY(0)`) and glides continuously even while actively typing.

## [1.6.1] - 2026-12-24

### Improved
- **VS Code `expand` Blinking Cursor**: Switched default Monaco `cursorBlinking` to `'expand'` (authentic center shrink-and-grow animation) with GPU-accelerated `transform-origin: center` polish and configurable cursor blinking preference in `SettingsEditorTab`.
- **Native Minimalist VS Code Chrome (Zero Pill Clutter)**: Replaced loud bordered Editor Tab actions with quiet monochrome ghost icons, upgraded the Right Panel header to flat underline VS Code tabs (`WEB AI | AGENT | PREVIEW`), and collapsed the Web AI header from 4 pill rows into a single crisp `32px` toolbar with a `Quick Actions` glass popover.

## [1.6.0] - 2026-12-23

### Added
- **Web AI ↔ Editor 2-Way Bridge (`WebAIPane.tsx`)**: Keep-alive zero-reload webview tabs, `+` custom AI websites, 1-click `Send File` prompt injection, 1-click `Pull Code` to Monaco Diff Review, Multi-AI Battle split mode, 1-click prompt chips, and `🎤` Voice-to-Prompt.
- **Local Autonomous AI Engine (Ollama / LM Studio / Apple Silicon MLX)**: Automatic local model detection (`ai:detectLocalModels`), `Review` vs autonomous `Auto-Build` mode (`localAgent.ts`), live Ollama FIM Tab Ghost-Text Autocomplete (`aiAutocomplete.ts`), and native streaming for LM Studio & MLX.
- **AI Checkpoints & Token Optimization**: 1-click `Undo AI` Time-Travel Checkpoints (`checkpoints.ts`), live Token Counter & Cost Estimator, Smart Skeleton Context mode (~70% token savings), and `🎤` Voice-to-Prompt in `ChatSidebar.tsx`.
- **Developer Power Tools**: 1-click `▶ Run` button in Editor Tab Bar, live `RAM MB` performance pill in StatusBar, Live Preview JS Console Error Capture (`Fix with AI`), built-in CORS-free REST API Client (`RestClientTab.tsx`), and Source Control `Scan Secrets` pre-commit leak scanner (`secretScanner.ts`).

### Improved
- **Antigravity Floating Rounded-Card Bento Layout**: Nested `12px` rounded floating panes inside a `6px` dark outer shell (`bento-card`), `16px` circular-corner chat conversation container, `18px` floating prompt composer, and pill-shaped Command Center search bar.

## [1.5.0] - 2026-12-20

### Added
- **VS Code UI Parity Pack**: Seti/Material colored file & folder icons with indent guides (`FileTree.tsx`), searchable Language Mode QuickPick with 20+ languages (`LanguagePickerModal.tsx`), glassmorphic Notification Center drawer (`NotificationCenter.tsx`), and Activity Bar Accounts/Profile popover (`ActivityBar.tsx`).
- **Multi-Terminal Sidebar, Split Terminal & Debug Console**: Right-side terminal sessions list, side-by-side split terminal, 1-click `✨ Fix with AI` error handoff (`TerminalPane.tsx`), and interactive `DEBUG CONSOLE` REPL tab (`BottomPanel.tsx`).
- **Core Editor Power Features**: Native macOS `⌘S` Save As dialog for `Untitled-*` files, Side-by-Side Git Diff Editor (`HEAD ↔ Working Tree`, `DiffEditorTab.tsx`), interactive Breadcrumbs folder dropdown (`EditorPane.tsx`), Markdown Live Split Preview (`MarkdownPreviewPane.tsx`), Pin/Drag-to-Reorder tabs, and Finder Drag & Drop files/folders.
- **AI Coding Engine**: Live Monaco `InlineCompletionsProvider` ghost-text autocomplete (`aiAutocomplete.ts`) and Multi-File AI Agent Composer with 1-click `Accept All` (`ChatSidebar.tsx`).

## [1.4.5] - 2026-12-17

### Added
- **Unified Activity Bar with `Left` | `Right` | `Top` Positioning**: Consolidated into a single movable Activity Bar with bold `25px` (`1.75px` stroke) VS Code icons inside `48px × 48px` hit targets (`36px` tall at `Top`), rounded `3px` `#0078d4` accent pills, right-click position context menu, quick cycle toggle, and Customize Layout switcher.
- **Native macOS Vibrancy & Layered Glassmorphism**: Enabled Electron `vibrancy: 'under-window'` on macOS paired with translucent `.glass-chrome` / `.glass-sidebar` / `.glass-popover` blur layers and delicate hairline `rgba(255,255,255,0.08)` borders, keeping Monaco Editor solid `#1f1f1f` for razor-sharp syntax contrast.

### Improved
- **True Rounded VS Code Geometry**: Applied `6px–10px` rounded corners across Command Center search, buttons, `rounded-t-[8px]` Editor Tabs, `10px` walkthrough cards, `44px × 44px` rounded Extensions Marketplace cards (`5px` Install pills), and `24px` glass Status Bar with `4px` hover pills.

## [1.4.4] - 2026-12-17

### Improved
- **Right-Edge Activity Bar (Default Right)**: Moved the Activity Bar to the right edge (toggleable left/right), crisp `18px` line icons (`#858585` / `#ffffff`, `2px` right accent bar), `#0078d4` badges, and dedicated AI Agents toggle icon.
- **Live Default `Untitled-1` Monaco Tab & Ghost Hint**: Launches with an active `Untitled-1` editor tab alongside `Start`, instant auto-focused smooth blinking cursor, italic line-1 placeholder (`Generate code (⌘I), or select a language (⌘K M). Start typing to dismiss.`), and full-path breadcrumb bar.
- **Exact `35px` VS Code Title Bar & Tabs**: `35px` Title Bar with `← →` navigation arrows and `38%` centered Command Center search bar, `35px` Dark Modern tabs with `1px` top accent border and file-type icons, and polished Start screen typography (`24px` heading, `10px 14px` cards, `#2d2d2d` badges).

## [1.4.3] - 2026-12-17

### Added
- **Full 22px Interactive VS Code Status Bar (`StatusBar.tsx`)**: Left `>< OmniDev` accent pill, Git branch + Sync button, Errors/Warnings counters, and clickable right-side controls for live `Ln/Col` (Go to Line), `Spaces: 4` (2/4 toggle), `UTF-8`, `LF`/`CRLF` toggle, `{ } Language Mode`, `Prettier` formatter trigger, `Go Live` preview toggle, `Autocomplete` inline suggestions toggle, `Sandbox: Off/On`, `Local MLX / AI Ready` pill, and Notification Bell.
- **Modular Workbench Components**: Extracted `ActivityBar.tsx` (22px minimalist monochrome icons, 2px edge active indicator, `#0078d4` numeric pill badges), `EditorPane.tsx` (smooth blinking cursor, auto-focus on tab switch, VS Code `OmniDev Studio > folder > filename` breadcrumbs), and `WelcomeTab.tsx`.

### Improved
- **Strict Dark Modern Palette & 13px UI Scale**: Enforced `#1f1f1f` editor/welcome background, `#181818` chrome, `1px solid #2b2b2b` dividers, `42px` Marketplace extension icons, and `'JetBrains Mono', 'Fira Code'` Monaco typography with `cursorSmoothCaretAnimation: "on"`.

## [1.4.2] - 2026-12-16

### Added
- **Official Microsoft VS Code Marketplace API**: Live `extensions:listPopular`, `searchMarketplace`, and `getDetails` backed by `marketplace.visualstudio.com` for official extension logos, exact install counts, verified publisher domains, ratings, READMEs, Changelogs, and manifests.

### Improved
- **Pixel-Matched VS Code Shell & Extension Details**: Edge-to-edge 1px hairline layout, clean VS Code Command Center title bar, 48px Activity Bar, borderless 128px extension icons, clickable Markdown links, responsive sidebar resize reflow, rounded ratings (`★ 4.5`), and clean `Dark Modern` theme label.
- **Non-Blocking `<500ms` OTA Updater**: Async `execFile` update check, `Info.plist` version sync on `456 KB` fast-patch swap, and removed Chrome DMG fallback.

### Fixed
- **Duplicate Terminal Header**: Removed redundant `PROBLEMS | OUTPUT | TERMINAL` row from `TerminalPane`.

## [1.4.1] - 2026-12-16

### Improved
- **285x Smaller & Faster OTA Updates (`456 KB` Fast-Patch)**: Excluded already-bundled Vite renderer packages from `app.asar` (shrinking `app.asar` from `126 MB` to `2.5 MB`) and added `OmniDev-Studio-<ver>-patch.zip` (`~456 KB`) delta updates that download and apply in ~1–2 seconds.
- **Zero-Glitch Resumable Downloader**: Replaced stderr percentage parsing with strictly monotonic disk-byte progress tracking (`MB/MB · MB/s`) and resumable `curl -C - --retry 5 --speed-limit` so update progress never jumps backwards (`13% → 10%`) or stalls.

## [1.4.0] - 2026-12-16

### Added
- **Claude Code / Codex / Kilo Style Agent Chat**: Upgraded `ChatSidebar` with `Code`, `Architect`, `Debug`, and `Ask` modes, interactive `@file` / `@git` / `@workspace` context mentions, `/fix` `/explain` `/refactor` `/tests` `/plan` slash commands, chat history drawer, stop button, and 1-click Apply / Review Diff.
- **Inline `Cmd+I` AI Quick Edit**: Press `Cmd+I` in Monaco to prompt an inline edit and inspect changes in `DiffReviewModal`.
- **Full VS Code Extension Detail Parity**: 5 tabs (`Details` with real images, `Feature Contributions` tables from Open-VSX `package.json`, `Changelog`, `Dependencies`, `Runtime Status`), 5-star visual ratings, `Auto Update` toggle, right metadata sidebar, `@sort:` filters, and `.vscode/extensions.json` workspace recommendations.
- **Full-Width GitLens Commit Graph Tab**: Dedicated SVG multi-lane Commit Graph editor tab with branch/tag pills, avatars, copyable SHAs, search, and Commit Inspector drawer.
- **VS Code Workbench Completeness**: Explorer `OUTLINE` & `TIMELINE` sections, FileTree & Editor Tab right-click context menus, dirty tab white dots (`●`), Run & Debug panel (`package.json` script runner), VS Code Settings Editor tab (UI + live `settings.json`), Keyboard Shortcuts tab (`⇧⌘K`), and `Alt+Z` Word Wrap toggle.

### Fixed
- **Rate-Limit-Free OTA Update Detection**: Uses IPv4 `curl -sI` on `github.com/.../releases/latest` first so shared Wi-Fi IPs never get blocked by `api.github.com` 403 rate limits.

## [1.3.3] - 2026-12-13

### Added
- **Official VS Code Extension Icons & Live Detail View**: Real official icons for Popular & Recommended extensions, live Open-VSX README/Changelog/metadata fetching, formatted Markdown `Details` / `Feature Contributions` / `Changelog` / `Runtime Status` tabs, and VS Code right-hand metadata sidebar.
- **Full Windows x64 Support**: Windows NSIS `.exe` installer (`OmniDev-Studio-1.3.3-win-x64-Setup.exe`), Windows PowerShell PTY terminal, Windows in-app OTA self-updater (`Expand-Archive` + `robocopy`), and automated `windows-latest` GitHub Actions release job.
- **Search Panel Polish**: Blue `Open Folder` CTA when no workspace is open alongside the 3-segment sweeping blue progress bar.

## [1.3.2] - 2026-12-13

### Added
- **Clean VS Code Startup ("No Folder Opened")**: Starts cleanly without auto-opening a hardcoded folder, showing VS Code's `Open Folder`, `New Folder`, and `Recent Folders` Explorer panel.
- **VS Code 3-Segment Blue Progress Bars**: Authentic left-to-right animated blue sweeping progress indicators in both Search and Extensions panels while querying.
- **VS Code Anchored `Cmd+P` Quick Open**: Top-anchored Quick Input bar with blue matched-character highlighting (`#2aaaff`) and quick folder/file actions when no workspace is open.
- **Clean Extensions Marketplace**: Removed external `~/.vscode` auto-import and pre-installed fallbacks so OmniDev Studio starts at 0 installed extensions with a rich Popular catalog.
- **`Cmd+W` Close Active Editor Shortcut**: Closes the current editor tab cleanly from keyboard.

## [1.3.1] - 2026-12-13

### Added
- **Curved-Edge VS Code Workbench & Movable Side Bar**: Rounded workbench panes (`rounded-xl`), **Customize Layout** menu to move Primary Side Bar Left ↔ Right, hide/show Activity Bar, Sidebars, Panel, Status Bar, and **Zen Mode**.
- **Upgraded `Cmd+P` Quick Open**: Capture-phase shortcut handling across Monaco & Terminal, fuzzy file matching, recently opened files, `>` commands, `@` active-file symbols, `:` Go to Line, and `?` help.
- **Maximize/Restore Bottom Panel**: VS Code chevron toggle to expand the Bottom Panel (`PROBLEMS`, `OUTPUT`, `TERMINAL`, `PORTS`).
- **Native macOS View Menu Actions**: Added `Search in Files`, `Move Primary Side Bar Left / Right`, `Split Editor Right`, and `Toggle Zen Mode`.

### Fixed
- **OTA Updater `ECONNRESET` Fix**: Switched macOS update downloads to native `/usr/bin/curl -fL --ipv4 --retry 3` with live progress parsing and IPv4 API checks, plus a **Retry Update** button on error.

## [1.3.0] - 2026-12-13

### Added
- **VS Code Dark Modern Theme**: Authentic VS Code Dark Modern workbench palette (`#1f1f1f` editor, `#181818` chrome, `#0078d4` accent) and matching Monaco syntax theme as default.
- **Global Search & Replace (`Cmd+Shift+F`)**: Workspace-wide search with Match Case, Whole Word, Regex, Include/Exclude filters, Replace All, and click-to-jump to exact line/column.
- **Editor Breadcrumbs & Split Editor (`Cmd+\`)**: File path breadcrumbs above Monaco and side-by-side Split Editor pane with file switcher.
- **VS Code Bottom Panel**: Unified `PROBLEMS` (live Monaco diagnostics), `OUTPUT`, persistent `TERMINAL`, and auto-detected `PORTS` tabs.
- **Live Status Bar**: Real-time `Ln/Col` cursor tracking, `Spaces: 2`, `UTF-8`, `LF`, and clickable error/warning counters.
- **Automated Release Pipeline**: One-command local `npm run release:mac` script and `.github/workflows/release-mac.yml` for Apple Silicon DMG + OTA ZIP publishing.

## [1.2.0] - 2026-12-12

### Added
- **Native macOS Application & Dock Menus**: Full VS Code–style menu bar (`OmniDev Studio`, `File`, `Edit`, `View`, `Terminal`, `Window`, `Help`), macOS Dock right-click shortcuts (`New Window`, `New File`, `Open Folder`), and native Open/Save File dialogs.
- **Multi-Window Lifecycle**: Support for spawning and managing multiple independent OmniDev Studio windows with aligned `Cmd+N`, `Cmd+O`, and `Cmd+,` shortcuts.
- **Retro CRT macOS Icon**: Crisp Apple squircle-aligned retro CRT workstation icon (`build/icon.png` and `build/icon.icns`).
- **Obsidian Zinc UI Polish**: Harmonized `TerminalPane`, `ExtensionsPanel`, `ExtensionDetailView`, `ChatSidebar`, `LivePreview`, `DockerPanel`, `NewItemModal`, and `DiffReviewModal`.
- **Top-Bar Auto-Update Pill & Hardened DMG OTA Updater**: Added an automatic VS Code / Antigravity–style top-header Download/Restart Update bar, background release polling, read-only DMG volume guard, and Apple Silicon ad-hoc re-signing on update.
- **Fresh macOS Apple Silicon DMG & OTA Package**: Built and published `OmniDev-Studio-1.2.0-arm64.dmg` and `OmniDev-Studio-1.2.0-arm64-mac.zip` release artifacts.

### Fixed
- **TypeScript ES5 Iteration**: Iterated `BrowserWindow` sets via `Array.from` for clean ES5 compilation.

## [1.1.0] - 2026-12-07

### Added
- **Native macOS Menu Bar & Multi-Window Support**: Added full VS Code–style `OmniDev Studio`, `File` (`New File...`, `New Folder...`, `New Window`, `Open File...`, `Open Folder...`, `Save`, `Close Editor`), `Edit`, `View`, `Terminal`, `Window`, and `Help` menus in `src/main/menu.ts` alongside Dock right-click quick actions.
- **Retro CRT Workstation App Icon**: Replaced the legacy neon placeholder with a crisp 1024×1024 transparent macOS squircle CRT monitor icon (`build/icon.png`) and native `.icns` asset (`build/icon.icns`).
- **Obsidian Zinc Workspace UI**: Harmonized sidebar, editor tabs, `DockerPanel`, `LivePreview`, `ChatSidebar`, `ExtensionsPanel`, `ExtensionDetailView`, and `TerminalPane` onto a cohesive Obsidian Zinc dark surface palette.
- **In-App OTA Updater**: Added VS Code–style update detection, progress notifications, Zip Slip archive validation (`validateZipSafe`), and one-click macOS restart-to-update in `src/main/index.ts`.
- **Developer Tooling & Docs**: Added GitHub Actions typecheck/build CI workflow (`.github/workflows/ci.yml`), `.editorconfig`, `SECURITY.md`, and `CONTRIBUTING.md`.

## [1.0.0] - 2026-11-30

### Added
- Initial release of OmniDev Studio featuring Monaco Editor, real PTY `xterm.js` terminal tabs, GitLens commit graph, Open-VSX marketplace extensions, Docker container controls, embedded Free Web AI workspace, and live localhost preview.
