<div align="center">

# 🐟 office-moyu-panel

**A stealth office workstation for procrastinating developers — realistic work-screen disguises, one-key panic switch, classic games & genuinely useful tools**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./index.html)
[![Vanilla JS](https://img.shields.io/badge/stack-Vanilla%20JS-orange.svg)](./js)
[![GitHub Pages](https://img.shields.io/badge/deploy-GitHub%20Pages-2ea44f.svg)](https://pages.github.com/)

简体中文 · [English](./README.en.md)

> **Disclaimer**: This project is for front-end learning and entertainment only. **Do not use it in workplaces where recreational activities are prohibited — use at your own risk.** It is 100% client-side: no backend, no telemetry, no external requests. All settings and progress stay in your browser's `localStorage`. It is a *visual* disguise only and cannot withstand a real security audit.

</div>

---

## ✨ Why this exists

When someone walks past your desk, you don't need a "game site" — you need a screen that looks like you're **deeply focused on work**.

- **Zero dependencies, zero build**: No Node, no `npm install`, no bundler. Clone it and double-click `index.html` — works offline.
- **7 convincing office shells**: Excel report, VS Code editor, Word spec, Outlook mail, server log console, SQL query panel, BI dashboard.
- **Panic button first**: `Esc` instantly returns to a pure disguise, rewrites the browser tab title and favicon, and pauses games/audio — **silently, no toast**. Also supports custom hotkeys, blur-to-hide, and a flick-to-top-left-corner gesture.
- **9 games + 26 real tools**: Minesweeper, Spider Solitaire, Snake, 2048, Tetris, Gomoku, Breakout, Memory, Tic-Tac-Toe — plus color picker, random lot, editable lunch menu, Pomodoro, screenshot annotation/mosaic, image compressor, quick replies, JSON/Cron/Regex tools, and more. Pick which items appear in your workstation.
- **Fake "Export Report" action**: Click Export in Excel / Word / DB / BI to show a realistic progress dialog that hands you the workstation when it finishes. To an observer, you were exporting a report.
- **Fork-friendly**: Plain modular JS; adding a shell, game, or tool is a single registration call. See [CONTRIBUTING.md](./CONTRIBUTING.md).

## 🔗 Live Demo

👉 **[https://zcs44944.github.io/office-moyu-panel/](https://zcs44944.github.io/office-moyu-panel/)**

## 📷 Preview

<img src="docs/demo.gif" alt="office-moyu-panel demo" width="800" />

<details>
<summary>Screenshots</summary>

| Excel report | VS Code editor |
| --- | --- |
| <img src="docs/preview-mask.webp" alt="Excel disguise" /> | <img src="docs/preview-code.webp" alt="VS Code disguise" /> |

| Outlook mail | Spider Solitaire (your view) |
| --- | --- |
| <img src="docs/preview-mail.webp" alt="Outlook disguise" /> | <img src="docs/preview-play.webp" alt="Workstation" /> |

</details>

## 🚀 Quick Start

```bash
# Option 1: simplest — just double-click index.html
# Option 2: local static server (better for URL sharing)
python -m http.server 8080
# then open http://localhost:8080
```

No `npm install`, no build step.

## 📖 Usage Guide

### First launch

The page opens as a full-screen office app (Excel by default). The workstation is hidden — only you know how to summon it.

### Summoning the workstation

| Way | How |
| --- | --- |
| Hotkey | `Alt + M` (toggle) |
| Hidden entry | Click the tiny dot `·` at the far right of the status bar |
| Excel easter egg | Type `MOYU` in the Name Box and press Enter |
| Fake export | Click **导出报表 / Export** in the disguise ribbon and wait for the progress bar |

### "Close" vs "Panic" — know the difference

| Action | Effect |
| --- | --- |
| **Normal close** (`Alt + M` / `✕`) | Only hides the panel; keeps the current disguise. Use it when you just want to peek at a document. |
| **Panic** (`Esc` / `Ctrl + Shift + M`) | Hides the panel + pauses all games/timers/audio + switches to a clean disguise title and favicon + **no notification**. All 9 games auto-save, so you can resume when you return. |

Panic intensity is configurable in **Preferences → Panic**:
- **Light**: just hide the panel.
- **Deep**: also reset to your default shell and simulate an idle "working" action.
- **Actor**: additionally plays a fake "Syncing data…" progress dialog — to look busy, not idle.

### Shortcuts

| Shortcut | Action |
| --- | --- |
| `Esc` / `Ctrl + Shift + M` | Panic switch (both customizable) |
| `Alt + M` | Toggle workstation |
| `Alt + 1` ~ `Alt + 9` | Jump directly to game #N |
| `Ctrl + /` or `Alt + K` | Command palette — search any game, tool, or disguise |
| `Alt + S` | Export the current disguise as a PNG (fake-busy screenshot) |
| Flick mouse to top-left corner | Physical panic trigger (toggleable) |
| `↑ ↑ ↓ ↓ ← → ← → B A` | Konami easter egg — "Boss Is Coming" simulator |

> Note: Some browsers reserve `Ctrl + K` for the address bar, so `Ctrl + /` is the primary command palette shortcut. Enterprise browsers or security extensions may block hotkeys or `blur` events — don't rely on them as your only line of defense.

### Customization

- **Switch shells**: left sidebar "Quick Disguise", or `?mask=code` in the URL (`excel` / `code` / `word` / `mail` / `console` / `db` / `dashboard`).
- **Preferences** (inside the workstation, no drawer): custom tab title, favicon URL, watermark text, log scroll speed, opacity, light/dark workstation theme, Windows/macOS window buttons, maximize/restore, sound, hotkeys, panic intensity, and floating-bubble behavior.
- **Display manager**: check exactly which games/tools appear in the tabs and command palette, or use presets (All / Essentials / Hide fun / Reset). Fun tools are hidden by default.
- **Remembered layout**: panel position, maximized state, and size are saved automatically; click outside the panel to close it (the bottom-right 🐟 bubble stays so you can reopen it).
- **Share link**: copies a URL carrying only your shell, title, and watermark — no personal data.
- **Export / import config**: JSON backup, or wipe all local data and save files.

## 🧰 Features

### Disguise shells (7)

| Shell | Best for | Details |
| --- | --- | --- |
| 📗 Excel Report | Everyone | Cell grid, selection, editable formula bar, multiple sheets, realistic business data |
| 💻 VS Code | Developers | File tree, syntax highlighting, editable code, minimap, live terminal, status bar |
| 📘 Word Spec | PMs / Analysts | Editable document, navigation pane, requirement tables, revision metadata |
| 📧 Outlook Mail | Office | Folder tree, 8 realistic business emails, compose / reply / forward |
| ⌨️ Log Console | Ops / Backend | Streaming INFO/WARN/ERROR/SQL logs, interactive `help/status/top/clear` |
| 🗄️ SQL Panel | Devs / DBAs | Table list, editable SQL, simulated result sets and EXPLAIN |
| 📊 BI Dashboard | Management | KPI cards, SVG trend & bar charts, period switching, detail table |

Subtle "doing work" micro-actions run automatically while disguised (cell selection changes, cursor blink, auto-save timestamps, mail switching) so the screen never looks frozen.

### Classic games (9, all with auto-save / resume)

- [x] Minesweeper (3 levels, safe first click, flags, chord)
- [x] Spider Solitaire (1/2/4 suits, auto-collect, undo, scoring)
- [x] Snake (wrap toggle, speed, high score)
- [x] 2048 (undo, high score)
- [x] Tetris / Gomoku (2P & AI) / Breakout / Memory / Tic-Tac-Toe (unbeatable AI)

### Practical tools (26, 24 shown by default)

- [x] Screen color picker (EyeDropper API) + HEX/RGB/HSL + gradient generator
- [x] Random lot cards / Lunch wheel
- [x] Pomodoro timer
- [x] Todo list / Dice & random numbers
- [x] Calculator / Unit converter / Text toolkit
- [x] JSON formatter / Timestamp / Base64 & URL / Regex tester / Cron preview / Radix / Password generator
- [x] Screenshot annotator (`Ctrl+V` paste, mosaic, pen, text, export PNG)
- [x] Image compressor / converter (WebP / JPEG / PNG with size comparison)
- [x] Quick work replies (one-click copy, editable)
- [x] Stopwatch & countdown timer
- [x] Base64 image encoder/decoder, Markdown scratchpad preview, random test data generator
- [x] 🎭 Fun (hidden by default): excuse generator, fake-busy screenshot (`Alt + S`)

### Panic & polish

- [x] Silent panic switch, custom hotkeys, blur & corner-gesture triggers
- [x] 3 panic intensities (Light / Deep / Actor)
- [x] Fake export progress dialog
- [x] Light / dark workstation theme (never affects the disguise)
- [x] Konami "Boss Is Coming" easter egg + local achievements & rank (14 silent badges, no popups)
- [x] `Ctrl + /` command palette
- [x] Auto-save resume for all 9 games
- [x] Config export / import, URL sharing

## 🔒 Privacy & Limitations

- **No network**: no backend, no analytics, no ads, no external assets. Everything runs locally in your browser.
- **Not encryption**: DevTools reveals the source immediately. This only fends off a glance from across the room, never a formal review. Browser screenshots, screen recording, and screen sharing are not controllable from JS.
- **Browser quirks**: Chrome/Edge are fully supported; Firefox lacks `EyeDropper` (manual HEX/RGB input still works); Safari has partial favicon/hotkey support. Enterprise DLP extensions or group policies may intercept hotkeys, clipboard, or `localStorage` — use the hidden entry (status-bar dot / `MOYU` in Excel's Name Box) if keys fail. See the Chinese README for the full troubleshooting checklist.
- **Desktop-first**: designed for PC browsers, not mobile.

## 🤝 Contributing

Issues and PRs are welcome — new disguise shells, games, tools, or translations. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the zero-dependency module convention.

## 🗺️ Roadmap

- [x] v0.1–v0.3: 7 disguise shells, panic system, 9 games, 17 tools
- [x] v1.0–v1.2: screenshots, silent panic, detailed guide, fake export, Outlook, auto-save
- [x] v1.3: idle micro-actions, 3 panic intensities, command palette, local achievements
- [x] v1.4: full save coverage, remembered layout & dark theme, demo GIF, English README
- [x] v1.5: excuse generator, fake-busy screenshot export, Konami easter egg
- [x] v1.6: in-panel settings, Windows/macOS window chrome, maximize, sticky bubble, display manager, editable menu, screenshot tools
- [x] v1.7: corner-flick fix, randomized idle actions & quiet mode, disguise draft persistence, multi-tab sync, scene presets, command aliases & history, hotkey conflict check, per-game save clearing
- [x] v1.8: compatibility docs, fake loading states, PWA manifest, 3 more tools
- [x] v1.9: custom screenshot disguise shell (upload, auto-compress, hotzone summon), PWA install support with network-first service worker
- [ ] Future: more shells & games

See [CHANGELOG.md](./CHANGELOG.md) for the full history.

## 📄 License

[MIT](./LICENSE) © 2026 zcs44944
