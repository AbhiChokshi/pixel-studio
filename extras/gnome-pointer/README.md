# DevDiorama Pointer (Optional GNOME Wayland Helper)

Provides smooth, multi-monitor, read-only pointer tracking on native GNOME Wayland (45–51) **without** unsafe mode, root, `input` group permissions, or keyboard access.

Exposes a single session D-Bus method:
- Bus: `org.gnome.Shell`
- Path: `/io/github/abofficial/DevDioramaPointer`
- Interface: `io.github.abofficial.DevDioramaPointer`
- Method: `GetPointer() -> (double nx, double ny)` (normalized `0.0..1.0` inside whichever monitor holds the cursor)

## Install & Enable (one-time)
```bash
mkdir -p ~/.local/share/gnome-shell/extensions
cp -r devdiorama-pointer@abofficial ~/.local/share/gnome-shell/extensions/
# Log out and log back in once so GNOME Shell discovers the new extension, then:
gnome-extensions enable devdiorama-pointer@abofficial
```

Verify it works:
```bash
gdbus call --session --dest org.gnome.Shell \
  --object-path /io/github/abofficial/DevDioramaPointer \
  --method io.github.abofficial.DevDioramaPointer.GetPointer
```

Then reload Antigravity IDE / VS Code (`Ctrl+Shift+P` → `Developer: Reload Window`). DevDiorama detects it automatically.
