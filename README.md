# EK21 Studio

Minimal macOS desktop configurator for the **Epomaker EK21** (`RDMCTMZT` post-July-2025 batch, `0x36B0:0x3066`, VIA protocol `v12`), built with **Tauri v2** and **Rust `hidapi`**.

No browser, no npm/node, no background daemon. Settings write straight to the pad's onboard memory.

## Hardware Target

- **Device:** `EPOMAKER EK21` (`RDMCTMZT`, `VID 0x36B0`, `PID 0x3066`)
- **Raw HID:** Interface `1`, `usagePage 0xFF60`, `usage 0x61`, 32-byte reports
- **VIA Protocol:** `v12` (V3)
- **Matrix:** `6 × 4` (20 keys + knob press at `[0,0]`, knob turn as encoder `0`)
- **Layers:** `4` (`0` Win, `1` Mac, `2` Win Fn, `3` Mac Fn)
- **Macros:** `16` slots (`802` bytes buffer)
- **RGB Matrix (channel `3`):** brightness, effect, speed, hue, saturation

> Standard VIA channel `3` controls whole-board RGB Matrix only. Arbitrary per-key RGB requires custom QMK/OpenRGB firmware.

## Usage

Plug the EK21 in **wired USB mode**, then:

```sh
make run
```

Or build a local drag-to-Applications `.dmg`:

```sh
make dmg
```

Outputs `dist/EK21-Studio-0.1.0.dmg` using the built-in macOS `hdiutil` (no extra CLI installs needed).

Or run the checks:

```sh
make check
```
