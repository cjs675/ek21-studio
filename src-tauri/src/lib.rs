pub mod via;

use serde::Serialize;
use std::process::Command;
use std::sync::Mutex;
use tauri::{AppHandle, State};
use tauri_plugin_updater::UpdaterExt;
use via::{DeviceSnapshot, ProfileData, RgbState, ViaSession};

const ALLOWED_URL_PREFIX: &str = "https://github.com/cjs675/ek21-studio/";

#[derive(Debug, Clone, Serialize)]
struct AppInfo {
    version: &'static str,
    os: &'static str,
    arch: &'static str,
}

#[derive(Debug, Clone, Serialize)]
struct UpdateInfo {
    available: bool,
    current_version: String,
    version: Option<String>,
    notes: Option<String>,
}

fn validate_release_url(url: &str) -> Result<(), String> {
    if url.starts_with(ALLOWED_URL_PREFIX)
        && !url.chars().any(|c| c.is_control() || c.is_whitespace())
    {
        Ok(())
    } else {
        Err("Only EK21 Studio GitHub release URLs are allowed.".to_string())
    }
}

struct AppState {
    session: Mutex<Option<ViaSession>>,
}

fn with_session<T, F>(state: &State<'_, AppState>, f: F) -> Result<T, String>
where
    F: FnOnce(&ViaSession) -> Result<T, String>,
{
    let guard = state
        .session
        .lock()
        .map_err(|_| "Device lock poisoned".to_string())?;
    let session = guard
        .as_ref()
        .ok_or_else(|| "EK21 not connected. Click Connect.".to_string())?;
    f(session)
}

#[tauri::command]
fn connect_device(state: State<'_, AppState>) -> Result<DeviceSnapshot, String> {
    let session = ViaSession::open_ek21()?;
    let snapshot = session.read_snapshot()?;
    let mut guard = state
        .session
        .lock()
        .map_err(|_| "Device lock poisoned".to_string())?;
    *guard = Some(session);
    Ok(snapshot)
}

#[tauri::command]
fn disconnect_device(state: State<'_, AppState>) -> Result<(), String> {
    let mut guard = state
        .session
        .lock()
        .map_err(|_| "Device lock poisoned".to_string())?;
    *guard = None;
    Ok(())
}

#[tauri::command]
fn refresh_snapshot(state: State<'_, AppState>) -> Result<DeviceSnapshot, String> {
    with_session(&state, |s| s.read_snapshot())
}

#[tauri::command]
fn set_keycode(
    state: State<'_, AppState>,
    layer: u8,
    row: usize,
    col: usize,
    keycode: u16,
) -> Result<(), String> {
    with_session(&state, |s| s.set_keycode(layer, row, col, keycode))
}

#[tauri::command]
fn set_encoder(
    state: State<'_, AppState>,
    layer: u8,
    clockwise: bool,
    keycode: u16,
) -> Result<(), String> {
    with_session(&state, |s| s.set_encoder(layer, clockwise, keycode))
}

#[tauri::command]
fn set_rgb(state: State<'_, AppState>, rgb: RgbState, save: bool) -> Result<(), String> {
    with_session(&state, |s| s.set_rgb(&rgb, save))
}

#[tauri::command]
fn save_rgb(state: State<'_, AppState>) -> Result<(), String> {
    with_session(&state, |s| s.save_rgb())
}

#[tauri::command]
fn set_macros(state: State<'_, AppState>, macros: Vec<String>) -> Result<usize, String> {
    with_session(&state, |s| s.set_macros(&macros))
}

#[tauri::command]
fn apply_profile(
    state: State<'_, AppState>,
    profile: ProfileData,
) -> Result<DeviceSnapshot, String> {
    with_session(&state, |s| s.apply_profile(&profile))
}

#[tauri::command]
fn get_app_info() -> AppInfo {
    AppInfo {
        version: env!("CARGO_PKG_VERSION"),
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
    }
}

#[tauri::command]
fn open_release_url(url: String) -> Result<(), String> {
    validate_release_url(&url)?;
    let opener = if cfg!(target_os = "macos") {
        "open"
    } else if cfg!(target_os = "linux") {
        "xdg-open"
    } else {
        return Err("Opening external links is not supported on this OS.".to_string());
    };
    Command::new(opener)
        .arg(&url)
        .spawn()
        .map_err(|e| format!("Failed to open browser: {e}"))?;
    Ok(())
}

#[tauri::command]
async fn check_app_update(app: AppHandle) -> Result<UpdateInfo, String> {
    let updater = app
        .updater()
        .map_err(|e| format!("Updater init failed: {e}"))?;
    let current_version = env!("CARGO_PKG_VERSION").to_string();
    match updater
        .check()
        .await
        .map_err(|e| format!("Update check failed: {e}"))?
    {
        Some(update) => Ok(UpdateInfo {
            available: true,
            current_version,
            version: Some(update.version),
            notes: update.body,
        }),
        None => Ok(UpdateInfo {
            available: false,
            current_version,
            version: None,
            notes: None,
        }),
    }
}

#[tauri::command]
async fn install_app_update(app: AppHandle) -> Result<(), String> {
    let updater = app
        .updater()
        .map_err(|e| format!("Updater init failed: {e}"))?;
    let update = updater
        .check()
        .await
        .map_err(|e| format!("Update check failed: {e}"))?
        .ok_or_else(|| "Already on the latest version.".to_string())?;
    update
        .download_and_install(|_, _| {}, || {})
        .await
        .map_err(|e| format!("Update install failed: {e}"))?;
    app.restart();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(AppState {
            session: Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![
            connect_device,
            disconnect_device,
            refresh_snapshot,
            set_keycode,
            set_encoder,
            set_rgb,
            save_rgb,
            set_macros,
            apply_profile,
            get_app_info,
            open_release_url,
            check_app_update,
            install_app_update,
        ])
        .run(tauri::generate_context!())
        .expect("error while running EK21 Studio");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn release_url_allowlist_blocks_other_origins() {
        assert!(
            validate_release_url("https://github.com/cjs675/ek21-studio/releases/tag/v0.1.0")
                .is_ok()
        );
        assert!(validate_release_url(
            "https://github.com/cjs675/ek21-studio/releases/download/v0.1.0/app.dmg"
        )
        .is_ok());
        assert!(validate_release_url("https://evil.example/app.dmg").is_err());
        assert!(validate_release_url("https://github.com/cjs675/other/releases").is_err());
        assert!(validate_release_url("file:///etc/passwd").is_err());
        assert!(
            validate_release_url("https://github.com/cjs675/ek21-studio/releases bad").is_err()
        );
    }
}
