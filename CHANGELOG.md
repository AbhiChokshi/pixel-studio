# Changelog

## 0.13.3
- **CSS / Style Hygiene:** Moved all 13 static inline `style="..."` layout attributes in `extension.js` into CSS utility classes (`.w-gap6`, `.w-flex-gap4`, `.w-mt2`, `.w-m0`, `.w-between`, `.w-no-caps`, `.w-quests`, `.w-op60`).

## 0.13.2
- **Updated Repository Metadata:** Updated Marketplace `Project Details`, `Repository`, `Issues`, and `Homepage` URLs to `https://github.com/AbhiChokshi/pixel-studio`.
- **Marketplace README Rendering Fix:** Unnested the Music & Nature Modes table so it renders as a clean table on the VS Code Marketplace and Open VSX pages.

## 0.13.1
- **GitHub Sponsors Integration:** Wired live [GitHub Sponsors](https://github.com/sponsors/AbhiChokshi) across `package.json`, `.github/FUNDING.yml`, top & bottom `README.md` badges, a quiet `♥ Sponsor` button in the Wardrobe footer, and `Pixel Studio: Sponsor on GitHub` in the overflow menu / Command Palette (zero popups).

## 0.13.0
- **Full Extension ID Rename to `pixel-studio`:** Renamed package ID to **`abofficial.pixel-studio`**, view containers (`pixelStudio`, `pixelStudioPanel`), all commands (`pixelStudio.*`), configuration keys (`pixelStudio.*`), `globalState` keys, and controller class (`PixelStudioController`). *(Live GNOME Wayland D-Bus endpoint kept intact so existing setups keep tracking with zero re-login; repo URLs unchanged.)*

## 0.12.0
- **Static-Free Audio Engine Rewrite (`media/audio.js`):** Eliminated harsh continuous `2600–3200 Hz` pink-noise hiss & uncrossfaded loop pops causing static in Rain/Lo-Fi/Chillhop. Added seamless cosine-crossfaded peak-normalized noise buffers, a warm master lowpass + dynamics compressor, muted low-passed rain + soft droplets, sparse dust ticks, and smooth electric piano + brushed kit.
- **Renamed `NCS Pulse (124 BPM)` → `Beats`** for simpler, cleaner naming.
- **4 New Relaxing Modes (12 total incl. `Off`):** Added **`Piano`**, **`Ocean`**, **`Forest`**, and **`Synthwave`** alongside `Rain`, `Lo-Fi`, `Chillhop`, `Cafe`, `Ambient`, `Fireplace`, and `Beats`.
- **Persisted Volume Slider:** Saves your chosen volume across reloads via `vscode.getState()`.

## 0.11.0
- **Rebranded Display Name to `Pixel Studio`:** Updated Marketplace title, search keywords, command categories, and editor tab title to `Pixel Studio` (internal ID `abofficial.devdiorama` kept intact to preserve saved XP, streaks, and desk nameplate).
- **8 Offline Procedural Music Modes (`media/audio.js`):** Expanded sound engine from 2 modes to 8 (`Off`, `Rain`, `Lo-Fi`, `Chillhop`, `Ambient`, `Fireplace`, `Cafe`, `NCS` 124 BPM melodic pulse), plus inline Music selector pills and Volume slider inside Wardrobe.
- **Master Filter Visual Separation:** Styled character category filters as a distinct recessed tab bar with bottom active underline + result count divider separating filters from the character grid below.
- **Updated `README.md` Details:** Refreshed Marketplace Details tab from `v0.3.0` to full `v0.11.0` documentation.

## 0.10.0
- **Native GNOME Wayland Pointer Helper (`extras/gnome-pointer/`):** Added an optional, read-only GNOME Shell 45–51 companion extension exposing `io.github.abofficial.DevDioramaPointer.GetPointer()` (monitor-normalized `0..1` coordinates) over session D-Bus — no unsafe mode, no root, no `input` group, no keyboard access.
- **Automatic D-Bus → X11/XWayland Fallback:** On Linux, `extension.js` connects to the companion D-Bus helper at 25Hz when enabled, and cleanly falls back to X11/XWayland `XQueryPointer` otherwise.

## 0.9.3
- **Multi-Monitor Windows Tracking Parity:** Upgraded the Windows PowerShell tracker to match `dev-darshan`'s `Screen::FromPoint($p).Bounds` (per-monitor bounds, `windowsHide: true`, change-only writes at 45ms).
- **Natural Gaze Center-Return:** Eyes now smoothly relax back to center after 3 seconds of no pointer or editor activity instead of staying stuck staring down at the last edited line or terminal.

## 0.9.2
- **Whole-Panel Pointer Tracking + Live Wayland Support:** Attached pointer tracking to `window` (not just the canvas) so eyes follow your mouse over the Wardrobe, HUD, quotes, and quests. Added native editor scroll (`onDidChangeTextEditorVisibleRanges`), tab switch (`onDidChangeActiveTextEditor`), and terminal focus (`onDidChangeActiveTerminal`) gaze tracking — works on Wayland, X11, Windows, and macOS.
- **No More Stale XQueryPointer Fights on Native Wayland:** On Wayland, the Linux X11 helper now checks `xwininfo -root -tree` at startup and exits cleanly when the IDE runs natively on Wayland (keeping full 25Hz `XQueryPointer` active on X11 and XWayland sessions).

## 0.9.1
- **Fixed Pause/Resume Animation XP Bug:** `toggleMotion()` now persists in `context.globalState` instead of writing `settings.json` (which triggered `onDidSaveTextDocument` and gave `+5 XP` per toggle). Also added a guard ignoring internal IDE `User/settings.json` saves and `movePosition` config writes in both save XP and WPM tracking.

## 0.9.0
- **Live Eyeball Tracking & Blinking on All 36 Sprites:** Added exact sub-pixel moving pupils (`sclera` + `pupil` + Sharingan cores + visor glows + catchlights) and periodic blinking to every single handcrafted sprite — not just `Custom Mix`. Also keeps characters awake and tracking whenever the cursor moves.
- **Per-Monitor Global Mouse Tracking (Linux X11/XWayland):** Fixed dual-monitor coordinate compression by normalizing cursor position against whichever monitor the pointer is inside (via `xrandr --listmonitors`) at 25Hz, plus recalibrated Explorer sidebar gaze origin.
- **Desk Nameplate Redesign (5 Styles × 4 Sizes):** Replaced the boxed "number plate" with 5 real-world styles (`Clean`, `Neon`, `Wood`, `Brass`, `Glass`) and 4 coverage sizes (`Small`, `Med`, `Wide`, `Full` edge-to-edge desk fascia), up to 32 characters.
- **Cleaner UI Copy:** Removed bracketed explanatory labels across Wardrobe and renamed `PM Modi` to `PM Modi Ji`.

## 0.8.0
- **36 Visually Verified Handcrafted Pixel-Art Sprites (`src/sprites*.js`):** Replaced generic procedural box characters with handcrafted ASCII pixel-matrix sprites inspected in batches against contact sheets (`Captain America`, `Pikachu`, `Doraemon`, `Big Hulk`, `Iron Man`, `Groot`, `Thor`, `Spider-Man`, `Superman`, `Batman`, `Deadpool`, `Wolverine`, `Tanjiro`, `Itachi`, `Naruto`, `Sasuke`, `Kakashi`, `Gojo`, `Luffy`, `Zoro`, `Goku`, `Goku SSJ`, `Saitama`, `PM Modi`, `Mota Bhai`, `Baburao`, `Darth Vader`, `Yoda`, `Mario`, `Sonic`, `Shrek`, `Harry Potter`, `Tux`, `Duck`, `Neko`, `Default Dev`) + `Custom` Wardrobe mix-and-match.
- **Non-Blocking Inline Wardrobe Drawer:** Replaced the full-screen modal overlay with an inline collapsible drawer directly beneath the sticky pixel canvas (or beside it in Terminal/wide mode) so the character updates live with zero obstruction.
- **Custom Desk Front-Panel Plaque:** Write up to 24 characters right onto the front apron of the desk with live preview, 9 preset colors + custom color picker, and 5 font styles (`pixel`, `sans`, `serif`, `bold`, `italic`), persisted in `context.globalState`.
- **1,096 Unique Cycling Quotes (`src/quotes.js`):** Deterministic coprime-shuffled deck (`1 → 1,096 → 1`) guaranteeing zero duplicates until the full cycle completes (plus `customQuotes` support).

## 0.7.0
- **105 Procedural Pixel Characters (`src/characters.js`):** Added searchable category Wardrobe (`All`, `Heroes`, `Anime`, `Movies`, `Funny/Desi`, `Memes`, `Custom`) featuring **Iron Man, Groot, Big Hulk, Thor, Spider-Man, Superman, Batman, Tanjiro, Itachi, Naruto, Gojo, Luffy, Goku, PM Modi, Mota Bhai**, and 90+ more!
- **Whole-IDE Eye Tracking (Linux X11 + Windows):** Read-only `XQueryPointer` / PowerShell helper follows your cursor across the entire IDE (automatically paused when unfocused or closed), plus fixed rightward editor-pane gaze bias so typing on line 110 looks *toward* the editor instead of left.
- **Full Quote Visible Everywhere:** Removed ellipsis truncation in compact mode so quotes always wrap cleanly in full.
- **Real Pixel-Art Bugs:** Replaced the pink "hamburger" sprites in the Bug Zap mini-game with animated iridescent emerald beetles (6 wiggling legs, buzzing wings, twitching antennae, glowing red eyes).

## 0.6.0
- **4-Mode Auto-Adapting Container Layout (`@container` + `ResizeObserver`):** `compact` (canvas + status), `tall` (canvas + stacked XP/status/quests/heatmap/full quote), `wide` (pinned `16:10` canvas left + 2-column HUD right for Terminal/Bottom Panel), and `full` (Editor Tab).
- **2× Pixel Density (`320×200`):** Crisp integer-friendly scaling with `ctx.imageSmoothingEnabled = false` and `image-rendering: pixelated`.
- **Decoupled Room Theme, Weather & Lighting:** Stored separately in `context.globalState` (`roomTheme`, `weather`, `lampOn`, `character`). Window supports 5 live weather modes (`starry`, `rain` + lightning, `snow`, `sunny` clouds, cyber-`sunset`).
- **IDE-Wide Eye & Active Cursor Tracking:** Throttled 30ms `onDidChangeTextEditorSelection` normalized against `editor.visibleRanges` (`0..1`), smooth mouse + cursor pupil tracking, and natural periodic blinking.
- **Superhero Presets & Modular Paper-Doll Wardrobe:** Layered sprite compositor (cape → head/body → outfit/suit → hair/mask/cowl → dynamic eyes/lenses → accessories → hands/mug) with `Default Dev`, `Spider-Man`, `Superman`, `Batman`, and `Custom` Wardrobe modal.
- **Interactive Room Props:** Hover cursors + tooltips + hitboxes for Window (cycle weather), Desk Lamp (toggle glow), Coffee Mug (sip/steam animation + `+2 XP`), Mochi the Cat (pet), and Character (open Wardrobe).

## 0.5.0
- Moved default location inside **Explorer** (no extra Activity Bar icon clutter by default).
- Added `devdiorama.position` setting + **`Move Position…`** QuickPick command so users can place Pixel Studio in **Explorer**, **Source Control**, **Bottom Panel (Terminal area)**, **Dedicated Activity Bar Tab**, or **Full Editor Tab**.

## 0.4.0
- Redesigned sidebar to minimal, full-bleed **VS Code Pets–style** layout: removed bulky emoji button grids and stacked cards from the sidebar.
- Moved all controls to native VS Code `view/title` Codicon header icons (`Focus`, `Bug Zap`, `Audio`, `Avatar`, `Theme`, `Full Tab` + overflow menu).
- Full Studio Dashboard (Goal, Git Radar, Heatmap, Quests, Trophies, Activity) stays cleanly available in Full Tab mode.

## 0.3.0
- Added multi-repo Git radar (root + immediate child repos) with automatic commit fireworks & `+30 XP`.
- Added offline procedural WebAudio rain & lo-fi synth (`media/audio.js`).
- Added 7-day XP activity heatmap, daily streak tracking, 3 pixel avatars (`coder`, `neko`, `ninja`), trophies, daily ship goal, 20-20-20 eye-care reminders, and full-width editor tab mode.
- Added VS Code Marketplace icon (`media/icon.png`) and gallery banner metadata.

## 0.2.0
- Upgraded to 200×125 dt-driven Pixel Studio art, full sidebar dashboard, Pomodoro focus sprints, session quests, bug-zap mini-game, and non-repeating dev quotes.

## 0.1.0
- Initial release of DevDiorama — living 8-bit anime rooftop desk extension.
