<div align="center">

# 🌆 DevDiorama

**Turn that empty dead space in your Source Control & IDE sidebar into a living 8-bit anime rooftop desk that reacts to the *exact* work you're doing.**

[![License: MIT](https://img.shields.io/badge/License-MIT-00F5D4.svg)](LICENSE)
[![Deps](https://img.shields.io/badge/deps-0-brightgreen.svg)](package.json)
[![Offline](https://img.shields.io/badge/offline-100%25-38BDF8.svg)](#why-its-different)
[![Compatible](https://img.shields.io/badge/IDEs-VS%20Code%20%7C%20Antigravity%20%7C%20Cursor%20%7C%20Windsurf%20%7C%20Kiro-A78BFA.svg)](#install)

*Live 8-bit pixel art · Reacts to WPM, errors, bug-fixes, debug sessions, Git dirty files & clock time · Witty context-aware quotes · 4 retro palettes · ~15 KB `.vsix`*

</div>

---

## Why it's different

Unlike static quote widgets or roaming pets, **DevDiorama** sits **right inside your Source Control sidebar** (filling the blank dark gap below `Publish Branch`) — and can also live in its own Activity Bar icon or be dragged anywhere in VS Code, Antigravity, Cursor, Windsurf, Kiro, or VSCodium.

**0 dependencies · 0 external images · 0 AI calls · 0 telemetry · 100% offline.**

## Live reactions (driven by real IDE events)

| What you do in the IDE | What happens on your 8-bit desk |
| :--- | :--- |
| Idle / reading code | Calm rooftop, blinking coder, steaming coffee, sleeping cat |
| Type fast (15+ / 55+ WPM) | Scrolls code faster, keyboard sparks, anime speed-lines (`OVERDRIVE!`) |
| Errors appear (`1–5`) | Stormy rain outside, anime sweat drop, red monitor glow, startled cat |
| Errors spike (`6+`) | Lightning sky + tiny pixel flames on the monitor |
| Fix last error (`red → 0`) | **BUG SLAYED!** Confetti burst, victory arms pose, `+XP` toast |
| Start debugging | Amber radar sweep + detective visor |
| Save file (`Ctrl+S`) | Checkpoint toast + `+5 XP` |
| Uncommitted Git files | Pixel post-it notes pile up (`0–6`); clean repo blooms a tiny bonsai! |
| Late-night session (1–5 AM) | Midnight crescent moon + soft stretch/water nudge after 45m |
| Click the scene | **Coder** = high-five & quote · **Cat** = hearts & purr · **Mug** = coffee refill · **Lamp** = cycle 4 themes! |

## 4 retro themes (click the lamp or `◐` button)

- `tokyo-midnight` — Neon cyan/magenta skyline & starry night
- `sunset-lofi` — Warm amber/violet vaporwave dusk
- `sakura-dawn` — Drifting cherry-blossom petals
- `gameboy-retro` — Classic crisp 4-shade green

## Install (VS Code, Antigravity, Cursor, Windsurf, Kiro, VSCodium)

Build the offline `.vsix`:

```bash
npm run package    # outputs devdiorama-0.1.0.vsix (~15 KB)
```

- **GUI (all clones):** Extensions → `...` → **Install from VSIX…** → pick `devdiorama-0.1.0.vsix`.
- **CLI:** `code --install-extension devdiorama-0.1.0.vsix` (or `cursor --install-extension ...`).

Open **Source Control** (it appears automatically right under your repo changes!) or click the **DevDiorama** pixel monitor icon in the Activity Bar. Click `⏸` anytime to freeze motion for pure focus.

## License

MIT © 2026 Abhi Chokshi
