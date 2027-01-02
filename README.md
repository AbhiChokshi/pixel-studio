<div align="center">

# Pixel Studio

**Living `320×200` pixel rooftop workspace for VS Code, Antigravity IDE, Cursor, Windsurf & Kiro — 36 handcrafted characters with live eye tracking, custom desk nameplate, 11 smooth offline music & nature modes (Rain, Lo-Fi, Chillhop, Cafe, Ambient, Fireplace, Piano, Ocean, Forest, Synthwave & Beats), 1,096 unique cycling quotes, multi-repo Git radar, Pomodoro focus sprints, 7-day heatmap, and bug-zap mini-game.**

[![Version](https://img.shields.io/badge/version-0.13.2-00F5D4.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-38BDF8.svg)](LICENSE)
[![Deps](https://img.shields.io/badge/deps-0-brightgreen.svg)](package.json)
[![Offline](https://img.shields.io/badge/offline-100%25-A78BFA.svg)](#music-modes)
[![IDEs](https://img.shields.io/badge/IDEs-VS%20Code%20%7C%20Antigravity%20%7C%20Cursor%20%7C%20Windsurf%20%7C%20Kiro-F59E0B.svg)](#install)
[![VS Code Marketplace](https://img.shields.io/visual-studio-marketplace/i/abofficial.pixel-studio?label=VS%20Code%20Marketplace&color=38bdf8)](https://marketplace.visualstudio.com/items?itemName=abofficial.pixel-studio)
[![Open VSX](https://img.shields.io/open-vsx/dt/abofficial/pixel-studio?label=Open%20VSX&color=a78bfa)](https://open-vsx.org/extension/abofficial/pixel-studio)
[![Sponsor](https://img.shields.io/badge/Sponsor-GitHub%20Sponsors-ea4aaa?logo=github)](https://github.com/sponsors/AbhiChokshi)

</div>

---


## Benchmarks

![Pixel Studio Sandbox Benchmark Comparison](media/benchmark.svg)

## What's Inside (`v0.13.2`)

- **36 Handcrafted Pixel-Art Characters + Live Eyeball Tracking:** Crisp `2×` integer-scaled sprites with real moving pupils, Sharingan cores, visor glows, catchlights, and natural blinking across Heroes, Anime, Desi, Movies, and Memes — including **Captain America, Iron Man, Groot, Big Hulk, Thor, Spider-Man, Superman, Batman, Deadpool, Wolverine, Pikachu, Doraemon, Tanjiro, Itachi, Naruto, Sasuke, Kakashi, Gojo Satoru, Luffy, Zoro, Goku, Super Saiyan, Saitama, PM Modi Ji, Mota Bhai, Babu Rao, Darth Vader, Master Yoda, Mario, Sonic, Shrek, Harry Potter, Tux, Rubber Duck, Neko Dev**, and **Default Dev** — plus a **Custom Mix** paper-doll builder.
- **Non-Blocking Inline Wardrobe:** Search and switch characters live with the canvas pinned right above (or beside in Terminal/wide mode), with clearly separated category filter tabs and results.
- **Custom Desk Front Nameplate:** Write up to 32 characters directly on the desk across **5 styles** (`Clean`, `Neon`, `Wood`, `Brass`, `Glass`), **4 sizes** (`Small`, `Med`, `Wide`, `Full`), **5 fonts** (`Pixel`, `Sans`, `Serif`, `Bold`, `Italic`), and 9 color swatches + custom picker.
- **11 Offline Procedural Music & Nature Modes (`media/audio.js`):** Zero MP3s, zero static hiss, zero network calls — crossfaded noise beds + soft dynamics compressor, inline selector & persisted Volume slider inside Wardrobe.

| Mode | Vibe |
| --- | --- |
| **Rain** | Warm muffled night rain with soft glass droplets |
| **Lo-Fi** | Smooth Rhodes maj7 chords, mellow bass & sparse vinyl dust |
| **Chillhop** | Silky 80 BPM groove with electric piano & brushed kit |
| **Cafe** | Soft window rain blended with warm Lo-Fi keys |
| **Ambient** | Slow evolving detuned space pads |
| **Fireplace** | Deep warm hearth rumble & gentle wood pops |
| **Piano** | Relaxing felt-piano pentatonic arpeggios |
| **Ocean** | Slow rolling shoreline waves every ~8.7 seconds |
| **Forest** | Soft tree breeze & occasional distant bird chirps |
| **Synthwave** | Dreamy 92 BPM retro night-drive pads & pulsing bass |
| **Beats** | Uplifting melodic electronic pulse |

- **IDE-Wide Eye Tracking:**
  - **Windows:** Multi-monitor `Screen::FromPoint` PowerShell helper (automatic).
  - **Linux X11 / XWayland:** Per-monitor 25Hz `XQueryPointer` helper (automatic).
  - **Linux native GNOME Wayland (45–51):** Optional read-only companion extension in [`extras/gnome-pointer/`](extras/gnome-pointer/README.md) exposing normalized pointer `(nx, ny)` over session D-Bus — no `unsafe_mode`, no `sudo`, no keyboard access.
  - **All OSes fallback:** Whole-panel pointer tracking plus live editor cursor, scrolling, tab switch, and terminal focus tracking with smooth center-return when idle.
- **4 Auto-Adapting Layouts & Moveable Position:** Adapts cleanly across `Compact`, `Tall` Explorer sidebar, `Wide` Bottom Panel/Terminal, and `Full` Editor Tab. Switch location anytime via `Pixel Studio: Move Position`.
- **Decoupled Room Theme, Weather & Lighting:** Switch 5 palettes (`Tokyo`, `Sunset`, `Sakura`, `Matcha`, `Gameboy`), 5 animated window weather modes (`Starry`, `Rain`, `Snow`, `Sunny`, `Sunset`), and desk lamp glow independently without ever changing your character.
- **1,096 Unique Cycling Quotes:** Deterministic cycle `1 → 1,096 → 1` with zero repeats until the deck wraps, plus `pixelStudio.customQuotes`.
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

Search **`Pixel Studio`** (or **`abofficial.pixel-studio`**) directly inside your IDE's **Extensions** tab (`Ctrl+Shift+X` / `Cmd+Shift+X`) — or install from the store:

- **VS Code:** [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=abofficial.pixel-studio)
- **Antigravity IDE, Cursor, Windsurf, Kiro & VSCodium:** [Open VSX Registry](https://open-vsx.org/extension/abofficial/pixel-studio)

Or build and install manually from source:

```bash
npm test          # runs pure logic & sprite integrity tests
npm run package   # outputs pixel-studio-0.13.2.vsix (~148 KB, 0 deps)
```

Extensions → `...` → **Install from VSIX…** → `pixel-studio-0.13.2.vsix`.

## Support

Pixel Studio is free and 100% offline. If you enjoy it, optional support helps fund more handcrafted characters, music modes, and updates:

[![Sponsor on GitHub](https://img.shields.io/badge/Sponsor-GitHub%20Sponsors-ea4aaa?logo=github)](https://github.com/sponsors/AbhiChokshi)

## License

MIT © 2026 Abhi Chokshi
