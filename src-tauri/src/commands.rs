use tauri::{AppHandle, Runtime};

#[tauri::command]
pub fn get_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

#[tauri::command]
pub fn update_tray_tooltip<R: Runtime>(app: AppHandle<R>, tooltip: String) {
    if let Some(tray) = app.tray_by_id("tray") {
        let _ = tray.set_tooltip(Some(&tooltip));
    }
}
