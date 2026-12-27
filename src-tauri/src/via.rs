use hidapi::{HidApi, HidDevice};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;

pub const EK21_VID: u16 = 0x36B0;
pub const EK21_PID: u16 = 0x3066;
pub const VIA_USAGE_PAGE: u16 = 0xFF60;
pub const VIA_USAGE: u16 = 0x61;

pub const REPORT_SIZE: usize = 32;
pub const MATRIX_ROWS: usize = 6;
pub const MATRIX_COLS: usize = 4;
pub const MACRO_CHUNK_SIZE: usize = 28;
pub const RGB_CHANNEL: u8 = 0x03;

const CMD_GET_PROTOCOL_VERSION: u8 = 0x01;
const CMD_GET_KEYCODE: u8 = 0x04;
const CMD_SET_KEYCODE: u8 = 0x05;
const CMD_CUSTOM_SET_VALUE: u8 = 0x07;
const CMD_CUSTOM_GET_VALUE: u8 = 0x08;
const CMD_CUSTOM_SAVE: u8 = 0x09;
const CMD_MACRO_GET_COUNT: u8 = 0x0C;
const CMD_MACRO_GET_BUFFER_SIZE: u8 = 0x0D;
const CMD_MACRO_GET_BUFFER: u8 = 0x0E;
const CMD_MACRO_SET_BUFFER: u8 = 0x0F;
const CMD_GET_LAYER_COUNT: u8 = 0x11;
const CMD_GET_ENCODER: u8 = 0x14;
const CMD_SET_ENCODER: u8 = 0x15;

const RGB_VAL_BRIGHTNESS: u8 = 0x01;
const RGB_VAL_EFFECT: u8 = 0x02;
const RGB_VAL_SPEED: u8 = 0x03;
const RGB_VAL_COLOR: u8 = 0x04;

// QMK/VIA physical active positions on EK21 6x4 matrix.
pub const ACTIVE_KEYS: &[(usize, usize)] = &[
    (0, 0),
    (0, 1),
    (0, 2),
    (0, 3),
    (1, 0),
    (1, 1),
    (1, 2),
    (1, 3),
    (2, 0),
    (2, 1),
    (2, 2),
    (2, 3),
    (3, 0),
    (3, 1),
    (3, 2),
    (4, 0),
    (4, 2),
    (4, 3),
    (5, 0),
    (5, 1),
    (5, 2),
];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeviceInfo {
    pub vendor_id: u16,
    pub product_id: u16,
    pub manufacturer: String,
    pub product: String,
    pub serial: String,
    pub protocol_version: u16,
    pub layer_count: u8,
    pub macro_count: u8,
    pub macro_buffer_size: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RgbState {
    pub brightness: u8,
    pub effect: u8,
    pub speed: u8,
    pub hue: u8,
    pub sat: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct EncoderState {
    pub ccw: u16,
    pub cw: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct LayerState {
    pub keys: Vec<Vec<u16>>,
    pub encoder: EncoderState,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeviceSnapshot {
    pub info: DeviceInfo,
    pub layers: Vec<LayerState>,
    pub rgb: RgbState,
    pub macros: Vec<String>,
    pub macro_bytes_used: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileData {
    pub format: String,
    pub version: u8,
    pub vendor_id: u16,
    pub product_id: u16,
    pub layers: Vec<LayerState>,
    pub rgb: RgbState,
    pub macros: Vec<String>,
}

pub fn build_packet(args: &[u8]) -> [u8; REPORT_SIZE + 1] {
    let mut pkt = [0u8; REPORT_SIZE + 1];
    let len = args.len().min(REPORT_SIZE);
    pkt[1..1 + len].copy_from_slice(&args[..len]);
    pkt
}

pub fn parse_u16_be(hi: u8, lo: u8) -> u16 {
    ((hi as u16) << 8) | (lo as u16)
}

pub fn decode_macros(buf: &[u8], count: usize) -> Vec<String> {
    let mut macros = Vec::with_capacity(count);
    let mut cursor = 0usize;
    for _ in 0..count {
        if cursor >= buf.len() {
            macros.push(String::new());
            continue;
        }
        let end = buf[cursor..]
            .iter()
            .position(|&b| b == 0)
            .map(|rel| cursor + rel)
            .unwrap_or(buf.len());
        let text = String::from_utf8_lossy(&buf[cursor..end]).into_owned();
        macros.push(text);
        cursor = (end + 1).min(buf.len());
    }
    macros
}

pub fn encode_macros(
    macros: &[String],
    max_count: usize,
    buf_size: usize,
) -> Result<Vec<u8>, String> {
    if macros.len() > max_count {
        return Err(format!(
            "Too many macros: {} (max {})",
            macros.len(),
            max_count
        ));
    }
    let mut out = vec![0u8; buf_size];
    let mut cursor = 0usize;
    for i in 0..max_count {
        let bytes = macros.get(i).map(|s| s.as_bytes()).unwrap_or(&[]);
        if bytes.contains(&0) {
            return Err(format!("Macro {} contains null byte", i));
        }
        if cursor + bytes.len() + 1 > buf_size {
            return Err(format!(
                "Macros exceed {} byte buffer (overflow at slot {})",
                buf_size, i
            ));
        }
        out[cursor..cursor + bytes.len()].copy_from_slice(bytes);
        cursor += bytes.len();
        out[cursor] = 0;
        cursor += 1;
    }
    Ok(out)
}

pub fn macro_used_bytes(macros: &[String]) -> usize {
    macros.iter().map(|s| s.len() + 1).sum()
}

pub fn validate_key_coords(
    layer: u8,
    layer_count: u8,
    row: usize,
    col: usize,
) -> Result<(), String> {
    if layer >= layer_count {
        return Err(format!("Layer {} out of range (0..{})", layer, layer_count));
    }
    if row >= MATRIX_ROWS || col >= MATRIX_COLS {
        return Err(format!("Key position ({}, {}) out of bounds", row, col));
    }
    Ok(())
}

pub fn format_open_error(detail: &str) -> String {
    let lower = detail.to_ascii_lowercase();
    if lower.contains("exclusive")
        || lower.contains("0xe00002c5")
        || lower.contains("busy")
        || lower.contains("already open")
    {
        format!(
            "EK21 is already in use. Close any other EK21 Studio window, VIA app, or browser tab using the pad, then click Connect EK21. ({detail})"
        )
    } else if lower.contains("not permitted")
        || lower.contains("0xe00002e2")
        || lower.contains("permission")
    {
        if cfg!(target_os = "linux") {
            format!(
                "Linux blocked HID access. Install packaging/99-ek21-studio.rules into /etc/udev/rules.d/, reload udev rules, and replug the EK21. ({detail})"
            )
        } else {
            format!(
                "macOS blocked HID access. Enable EK21 Studio in System Settings → Privacy & Security → Input Monitoring, then reopen. ({detail})"
            )
        }
    } else {
        format!(
            "Failed to open EK21 HID interface. Close any other app using the pad and verify wired USB mode. ({detail})"
        )
    }
}

pub struct ViaSession {
    device: HidDevice,
    pub info: DeviceInfo,
}

impl ViaSession {
    pub fn open_ek21() -> Result<Self, String> {
        let api = HidApi::new().map_err(|e| format!("HID init failed: {e}"))?;
        let candidates: Vec<_> = api
            .device_list()
            .filter(|d| d.usage_page() == VIA_USAGE_PAGE && d.usage() == VIA_USAGE)
            .collect();

        let target = candidates
            .iter()
            .find(|d| d.vendor_id() == EK21_VID && d.product_id() == EK21_PID)
            .ok_or_else(|| {
                if candidates.is_empty() {
                    "EK21 not found. Plug it in wired USB mode.".to_string()
                } else {
                    "No matching EK21 (0x36B0:0x3066) found in wired VIA mode.".to_string()
                }
            })?;

        let vendor_id = target.vendor_id();
        let product_id = target.product_id();
        let manufacturer = target
            .manufacturer_string()
            .unwrap_or("RDMCTMZT")
            .to_string();
        let product = target
            .product_string()
            .unwrap_or("EPOMAKER EK21")
            .to_string();
        let serial = target.serial_number().unwrap_or("").to_string();

        let device = target
            .open_device(&api)
            .map_err(|e| format_open_error(&e.to_string()))?;

        let mut session = Self {
            device,
            info: DeviceInfo {
                vendor_id,
                product_id,
                manufacturer,
                product,
                serial,
                protocol_version: 0,
                layer_count: 0,
                macro_count: 0,
                macro_buffer_size: 0,
            },
        };

        let proto = session.send(&[CMD_GET_PROTOCOL_VERSION])?;
        session.info.protocol_version = parse_u16_be(proto[1], proto[2]);

        let layers = session.send(&[CMD_GET_LAYER_COUNT])?;
        session.info.layer_count = layers[1];

        let macro_cnt = session.send(&[CMD_MACRO_GET_COUNT])?;
        session.info.macro_count = macro_cnt[1];

        let macro_sz = session.send(&[CMD_MACRO_GET_BUFFER_SIZE])?;
        session.info.macro_buffer_size = parse_u16_be(macro_sz[1], macro_sz[2]);

        Ok(session)
    }

    fn send(&self, args: &[u8]) -> Result<[u8; REPORT_SIZE], String> {
        let pkt = build_packet(args);
        self.device
            .write(&pkt)
            .map_err(|e| format!("HID write failed: {e}"))?;
        let mut resp = [0u8; REPORT_SIZE];
        let n = self
            .device
            .read_timeout(&mut resp, 800)
            .map_err(|e| format!("HID read failed: {e}"))?;
        if n == 0 {
            return Err("HID read timed out. Check wired connection.".to_string());
        }
        if resp[0] == 0xFF {
            return Err(format!(
                "Unsupported VIA command 0x{:02X}",
                args.first().copied().unwrap_or(0)
            ));
        }
        Ok(resp)
    }

    pub fn read_snapshot(&self) -> Result<DeviceSnapshot, String> {
        let active: HashSet<(usize, usize)> = ACTIVE_KEYS.iter().copied().collect();
        let mut layers = Vec::with_capacity(self.info.layer_count as usize);

        for layer in 0..self.info.layer_count {
            let mut keys = vec![vec![0u16; MATRIX_COLS]; MATRIX_ROWS];
            for (r, row_slots) in keys.iter_mut().enumerate().take(MATRIX_ROWS) {
                for (c, slot) in row_slots.iter_mut().enumerate().take(MATRIX_COLS) {
                    if !active.contains(&(r, c)) {
                        continue;
                    }
                    let resp = self.send(&[CMD_GET_KEYCODE, layer, r as u8, c as u8])?;
                    *slot = parse_u16_be(resp[4], resp[5]);
                }
            }
            let ccw_resp = self.send(&[CMD_GET_ENCODER, layer, 0, 0])?;
            let cw_resp = self.send(&[CMD_GET_ENCODER, layer, 0, 1])?;
            layers.push(LayerState {
                keys,
                encoder: EncoderState {
                    ccw: parse_u16_be(ccw_resp[4], ccw_resp[5]),
                    cw: parse_u16_be(cw_resp[4], cw_resp[5]),
                },
            });
        }

        let rgb = self.get_rgb()?;
        let macros = self.get_macros()?;
        let macro_bytes_used = macro_used_bytes(&macros);

        Ok(DeviceSnapshot {
            info: self.info.clone(),
            layers,
            rgb,
            macros,
            macro_bytes_used,
        })
    }

    pub fn set_keycode(
        &self,
        layer: u8,
        row: usize,
        col: usize,
        keycode: u16,
    ) -> Result<(), String> {
        validate_key_coords(layer, self.info.layer_count, row, col)?;
        let hi = (keycode >> 8) as u8;
        let lo = (keycode & 0xFF) as u8;
        self.send(&[CMD_SET_KEYCODE, layer, row as u8, col as u8, hi, lo])?;
        Ok(())
    }

    pub fn set_encoder(&self, layer: u8, clockwise: bool, keycode: u16) -> Result<(), String> {
        if layer >= self.info.layer_count {
            return Err(format!("Layer {} out of range", layer));
        }
        let dir = u8::from(clockwise);
        let hi = (keycode >> 8) as u8;
        let lo = (keycode & 0xFF) as u8;
        self.send(&[CMD_SET_ENCODER, layer, 0, dir, hi, lo])?;
        Ok(())
    }

    pub fn get_rgb(&self) -> Result<RgbState, String> {
        let brightness = self.send(&[CMD_CUSTOM_GET_VALUE, RGB_CHANNEL, RGB_VAL_BRIGHTNESS])?[3];
        let effect = self.send(&[CMD_CUSTOM_GET_VALUE, RGB_CHANNEL, RGB_VAL_EFFECT])?[3];
        let speed = self.send(&[CMD_CUSTOM_GET_VALUE, RGB_CHANNEL, RGB_VAL_SPEED])?[3];
        let color = self.send(&[CMD_CUSTOM_GET_VALUE, RGB_CHANNEL, RGB_VAL_COLOR])?;
        Ok(RgbState {
            brightness,
            effect,
            speed,
            hue: color[3],
            sat: color[4],
        })
    }

    pub fn set_rgb(&self, rgb: &RgbState, save: bool) -> Result<(), String> {
        self.send(&[
            CMD_CUSTOM_SET_VALUE,
            RGB_CHANNEL,
            RGB_VAL_BRIGHTNESS,
            rgb.brightness,
        ])?;
        self.send(&[
            CMD_CUSTOM_SET_VALUE,
            RGB_CHANNEL,
            RGB_VAL_EFFECT,
            rgb.effect,
        ])?;
        self.send(&[CMD_CUSTOM_SET_VALUE, RGB_CHANNEL, RGB_VAL_SPEED, rgb.speed])?;
        self.send(&[
            CMD_CUSTOM_SET_VALUE,
            RGB_CHANNEL,
            RGB_VAL_COLOR,
            rgb.hue,
            rgb.sat,
        ])?;
        if save {
            self.save_rgb()?;
        }
        Ok(())
    }

    pub fn save_rgb(&self) -> Result<(), String> {
        self.send(&[CMD_CUSTOM_SAVE, RGB_CHANNEL])?;
        Ok(())
    }

    pub fn get_macros(&self) -> Result<Vec<String>, String> {
        let total = self.info.macro_buffer_size as usize;
        let mut raw = Vec::with_capacity(total);
        let mut offset = 0usize;
        while offset < total {
            let chunk = (total - offset).min(MACRO_CHUNK_SIZE);
            let hi = (offset >> 8) as u8;
            let lo = (offset & 0xFF) as u8;
            let resp = self.send(&[CMD_MACRO_GET_BUFFER, hi, lo, chunk as u8])?;
            raw.extend_from_slice(&resp[4..4 + chunk]);
            offset += chunk;
        }
        Ok(decode_macros(&raw, self.info.macro_count as usize))
    }

    pub fn set_macros(&self, macros: &[String]) -> Result<usize, String> {
        let total = self.info.macro_buffer_size as usize;
        let encoded = encode_macros(macros, self.info.macro_count as usize, total)?;
        let mut offset = 0usize;
        while offset < total {
            let chunk = (total - offset).min(MACRO_CHUNK_SIZE);
            let mut args = Vec::with_capacity(4 + chunk);
            args.push(CMD_MACRO_SET_BUFFER);
            args.push((offset >> 8) as u8);
            args.push((offset & 0xFF) as u8);
            args.push(chunk as u8);
            args.extend_from_slice(&encoded[offset..offset + chunk]);
            self.send(&args)?;
            offset += chunk;
        }
        Ok(macro_used_bytes(macros))
    }

    pub fn apply_profile(&self, profile: &ProfileData) -> Result<DeviceSnapshot, String> {
        if profile.layers.len() > self.info.layer_count as usize {
            return Err("Profile layer count exceeds device capacity.".to_string());
        }
        let active: HashSet<(usize, usize)> = ACTIVE_KEYS.iter().copied().collect();
        for (layer_idx, layer) in profile.layers.iter().enumerate() {
            for (r, row_keys) in layer.keys.iter().enumerate().take(MATRIX_ROWS) {
                for (c, &keycode) in row_keys.iter().enumerate().take(MATRIX_COLS) {
                    if !active.contains(&(r, c)) {
                        continue;
                    }
                    self.set_keycode(layer_idx as u8, r, c, keycode)?;
                }
            }
            self.set_encoder(layer_idx as u8, false, layer.encoder.ccw)?;
            self.set_encoder(layer_idx as u8, true, layer.encoder.cw)?;
        }
        self.set_rgb(&profile.rgb, true)?;
        self.set_macros(&profile.macros)?;
        self.read_snapshot()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn packet_prepends_zero_report_id_and_pads() {
        let pkt = build_packet(&[0x04, 0x01, 0x02, 0x03]);
        assert_eq!(pkt.len(), REPORT_SIZE + 1);
        assert_eq!(pkt[0], 0x00);
        assert_eq!(&pkt[1..5], &[0x04, 0x01, 0x02, 0x03]);
        assert!(pkt[5..].iter().all(|&b| b == 0));
    }

    #[test]
    fn parse_u16_big_endian() {
        assert_eq!(parse_u16_be(0x52, 0x22), 0x5222);
        assert_eq!(parse_u16_be(0x00, 0xA8), 0x00A8);
    }

    #[test]
    fn macro_roundtrip_and_overflow_check() {
        let input = vec!["hello".to_string(), "".to_string(), "world!".to_string()];
        let encoded = encode_macros(&input, 4, 32).expect("should fit");
        assert_eq!(encoded.len(), 32);
        let decoded = decode_macros(&encoded, 4);
        assert_eq!(decoded, vec!["hello", "", "world!", ""]);

        assert!(encode_macros(&["a".repeat(20)], 1, 16).is_err());
        assert!(encode_macros(&["a\0b".to_string()], 1, 16).is_err());
        assert!(encode_macros(&["a".to_string(), "b".to_string()], 1, 16).is_err());
    }

    #[test]
    fn key_coordinate_validation() {
        assert!(validate_key_coords(0, 4, 5, 3).is_ok());
        assert!(validate_key_coords(4, 4, 0, 0).is_err());
        assert!(validate_key_coords(0, 4, 6, 0).is_err());
        assert!(validate_key_coords(0, 4, 0, 4).is_err());
    }

    #[test]
    fn open_error_formatting_adds_actionable_hints() {
        let busy = format_open_error("hid_open_path: (0xE00002C5) exclusive access");
        assert!(busy.contains("already in use"));
        assert!(busy.contains("0xE00002C5"));

        let perm = format_open_error("hid_open_path: (0xE00002E2) not permitted");
        if cfg!(target_os = "linux") {
            assert!(perm.contains("udev"));
        } else {
            assert!(perm.contains("Input Monitoring"));
        }

        let other = format_open_error("unknown io failure");
        assert!(other.contains("Close any other app"));
    }

    #[test]
    #[ignore = "requires physical EK21 connected over wired USB"]
    fn live_read_snapshot() {
        let session = ViaSession::open_ek21().expect("open EK21");
        let snap = session.read_snapshot().expect("read snapshot");
        assert_eq!(snap.info.vendor_id, EK21_VID);
        assert_eq!(snap.info.product_id, EK21_PID);
        assert_eq!(snap.info.protocol_version, 12);
        assert_eq!(snap.layers.len(), snap.info.layer_count as usize);
        assert_eq!(snap.macros.len(), snap.info.macro_count as usize);
    }
}
