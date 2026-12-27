pub mod via;

use std::sync::Mutex;
use tauri::State;
use via::{DeviceSnapshot, ProfileData, RgbState, ViaSession};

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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running EK21 Studio");
}
