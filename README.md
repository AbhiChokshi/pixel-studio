<div align="center">

# Pixel Studio

**Living `320×200` pixel rooftop workspace for VS Code, Antigravity IDE, Cursor, Windsurf & Kiro — 36 handcrafted characters with live eye tracking, custom desk nameplate, 8 offline music modes (Lo-Fi, Chillhop, Ambient, Fireplace, Rain, Cafe & NCS-style synth), 1,096 unique cycling quotes, multi-repo Git radar, Pomodoro focus sprints, 7-day heatmap, and bug-zap mini-game.**

[![Version](https://img.shields.io/badge/version-0.11.0-00F5D4.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-38BDF8.svg)](LICENSE)
[![Deps](https://img.shields.io/badge/deps-0-brightgreen.svg)](package.json)
[![Offline](https://img.shields.io/badge/offline-100%25-A78BFA.svg)](#music-modes)
[![IDEs](https://img.shields.io/badge/IDEs-VS%20Code%20%7C%20Antigravity%20%7C%20Cursor%20%7C%20Windsurf%20%7C%20Kiro-F59E0B.svg)](#install)

</div>

---

## What's Inside (`v0.11.0`)

- **36 Handcrafted Pixel-Art Characters + Live Eyeball Tracking:** Crisp `2×` integer-scaled sprites with real moving pupils, Sharingan cores, visor glows, catchlights, and natural blinking across Heroes, Anime, Desi, Movies, and Memes — including **Captain America, Iron Man, Groot, Big Hulk, Thor, Spider-Man, Superman, Batman, Deadpool, Wolverine, Pikachu, Doraemon, Tanjiro, Itachi, Naruto, Sasuke, Kakashi, Gojo Satoru, Luffy, Zoro, Goku, Super Saiyan, Saitama, PM Modi Ji, Mota Bhai, Babu Rao, Darth Vader, Master Yoda, Mario, Sonic, Shrek, Harry Potter, Tux, Rubber Duck, Neko Dev**, and **Default Dev** — plus a **Custom Mix** paper-doll builder.
- **Non-Blocking Inline Wardrobe:** Search and switch characters live with the canvas pinned right above (or beside in Terminal/wide mode), with clearly separated category filter tabs and results.
- **Custom Desk Front Nameplate:** Write up to 32 characters directly on the desk across **5 styles** (`Clean`, `Neon`, `Wood`, `Brass`, `Glass`), **4 sizes** (`Small`, `Med`, `Wide`, `Full`), **5 fonts** (`Pixel`, `Sans`, `Serif`, `Bold`, `Italic`), and 9 color swatches + custom picker.
- **8 Offline Procedural Music & Ambience Modes (`media/audio.js`):** Zero MP3s, zero network calls, zero copyrighted audio — pick any mode right in Wardrobe (with live Volume slider) or cycle from the toolbar icon:
  | Mode | Vibe |
  | --- | --- |
  | **Rain** | Filtered pink noise window rain with soft swell |
  | **Lo-Fi** | Warm maj7 chord pad, mellow bass & vinyl crackle |
  | **Chillhop** | 82 BPM dusty boom-bap groove + jazzy chords |
  | **Ambient** | Slow evolving detuned space pads & gentle air |
  | **Fireplace** | Deep hearth rumble & crackling wood sparks |
  | **Cafe** | Soft window rain blended with warm Lo-Fi chords |
  | **NCS** | 124 BPM uplifting procedural melodic electronic pulse |
- **IDE-Wide Eye Tracking:**
  - **Windows:** Multi-monitor `Screen::FromPoint` PowerShell helper (automatic).
  - **Linux X11 / XWayland:** Per-monitor 25Hz `XQueryPointer` helper (automatic).
  - **Linux native GNOME Wayland (45–51):** Optional read-only companion extension in [`extras/gnome-pointer/`](extras/gnome-pointer/README.md) exposing normalized pointer `(nx, ny)` over session D-Bus — no `unsafe_mode`, no `sudo`, no keyboard access.
  - **All OSes fallback:** Whole-panel pointer tracking plus live editor cursor, scrolling, tab switch, and terminal focus tracking with smooth center-return when idle.
- **4 Auto-Adapting Layouts & Moveable Position:** Adapts cleanly across `Compact`, `Tall` Explorer sidebar, `Wide` Bottom Panel/Terminal, and `Full` Editor Tab. Switch location anytime via `Pixel Studio: Move Position`.
- **Decoupled Room Theme, Weather & Lighting:** Switch 5 palettes (`Tokyo`, `Sunset`, `Sakura`, `Matcha`, `Gameboy`), 5 animated window weather modes (`Starry`, `Rain`, `Snow`, `Sunny`, `Sunset`), and desk lamp glow independently without ever changing your character.
- **1,096 Unique Cycling Quotes:** Deterministic cycle `1 → 1,096 → 1` with zero repeats until the deck wraps, plus `devdiorama.customQuotes`.
- **Developer Productivity HUD:** Multi-repo Git radar with automatic commit fireworks (`+30 XP`), 7-day XP heatmap & streak, 25m Focus Sprint timer, 20-20-20 eye-care reminders, daily ship goal, 6 session quests, 8 trophies, and a 20s emerald-beetle Bug Zap mini-game.

## Interactive Props

| Prop | Action |
| --- | --- |
| **Character** | Toggle inline Wardrobe, Music & Desk Nameplate |
| **Window** | Cycle weather (`Starry`, `Rain`, `Snow`, `Sunny`, `Sunset`) |
| **Desk Lamp** | Toggle warm room lighting |
| **Coffee Mug** | Sip & steam animation (`+2 XP`) |
| **Mochi the Cat** | Pet Mochi (`+1 XP`) |

## Install

```bash
npm test          # runs pure logic & sprite integrity tests
npm run package   # outputs devdiorama-0.11.0.vsix (~145 KB, 0 deps)
```

Extensions → `...` → **Install from VSIX…** → `devdiorama-0.11.0.vsix` (VS Code, Antigravity IDE, Cursor, Windsurf, Kiro, and VSCodium).

*(Note: Package identifier remains `abofficial.devdiorama` to preserve saved XP, streaks, quests, and nameplate preferences across updates.)*

## License

MIT © 2026 Abhi Chokshi
