# EK21 Studio

[![CI](https://github.com/cjs675/ek21-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/cjs675/ek21-studio/actions/workflows/ci.yml)
[![Release](https://github.com/cjs675/ek21-studio/actions/workflows/release.yml/badge.svg)](https://github.com/cjs675/ek21-studio/actions/workflows/release.yml)
[![Latest Release](https://img.shields.io/github/v/release/cjs675/ek21-studio?style=flat-square&color=E65100)](https://github.com/cjs675/ek21-studio/releases/latest)
[![Platforms](https://img.shields.io/badge/platform-macOS%20%7C%20Linux-5C5B64?style=flat-square)](https://github.com/cjs675/ek21-studio/releases/latest)
[![License: GPL-3.0](https://img.shields.io/github/license/cjs675/ek21-studio?style=flat-square&color=1A1A1E)](LICENSE)

Minimal macOS & Linux desktop configurator for the **Epomaker EK21** (`RDMCTMZT` post-July-2025 batch, `0x36B0:0x3066`, VIA protocol `v12`), built with **Tauri v2** and **Rust `hidapi`**.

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

## Linux Setup

Install the udev rule once so non-root users can open the EK21 raw HID device:

```sh
sudo cp packaging/99-ek21-studio.rules /etc/udev/rules.d/
sudo udevadm control --reload-rules && sudo udevadm trigger
```

Unplug and replug the EK21 after reloading rules.

## Releases

Push a version tag (`v*`) or trigger the **Release** GitHub Actions workflow manually to build:

- **macOS (arm64):** `.dmg` (if Gatekeeper reports a downloaded app as damaged, run `xattr -cr "/Applications/EK21 Studio.app"`)
- **Linux (x86_64):** `.deb` and `.AppImage`

Signed in-app updates (`tauri-plugin-updater`) check `latest.json` on GitHub Releases and verify signatures against the public key in `src-tauri/tauri.conf.json`.

Or run the checks locally:

```sh
make check
```
