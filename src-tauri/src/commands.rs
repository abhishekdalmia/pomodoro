use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, Runtime, WebviewUrl, WebviewWindowBuilder};

// ─── Shared state ────────────────────────────────────────────────────────────

pub struct NotificationPayload {
    pub phase: String,
    pub label: String,
    pub next_label: String,
}

pub struct NotificationState(pub Mutex<Option<NotificationPayload>>);

// ─── Existing commands ────────────────────────────────────────────────────────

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

// ─── Notification commands ────────────────────────────────────────────────────

#[tauri::command]
pub fn get_notification_data(
    state: tauri::State<NotificationState>,
) -> (String, String, String) {
    match &*state.0.lock().unwrap() {
        Some(d) => (d.phase.clone(), d.label.clone(), d.next_label.clone()),
        None => (String::new(), String::new(), String::new()),
    }
}

#[tauri::command]
pub fn show_phase_notification<R: Runtime>(
    app: AppHandle<R>,
    state: tauri::State<NotificationState>,
    phase: String,
    label: String,
    next_label: String,
) -> Result<(), String> {
    *state.0.lock().unwrap() = Some(NotificationPayload {
        phase,
        label,
        next_label,
    });

    // Close any existing notification window first
    if let Some(old) = app.get_webview_window("notification") {
        let _ = old.destroy();
    }

    // Calculate top-center position on primary monitor
    let (x, y) = app
        .primary_monitor()
        .ok()
        .flatten()
        .map(|m| {
            let w = m.size().width as f64 / m.scale_factor();
            let nx = (w - 460.0) / 2.0;
            (nx.max(0.0), 24.0_f64)
        })
        .unwrap_or((500.0, 24.0));

    let window = WebviewWindowBuilder::new(&app, "notification", WebviewUrl::App("notification.html".into()))
        .title("")
        .inner_size(460.0, 80.0)
        .position(x, y)
        .decorations(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .focused(false)
        .build()
        .map_err(|e| e.to_string())?;

    #[cfg(debug_assertions)]
    window.open_devtools();

    Ok(())
}

#[tauri::command]
pub fn snooze_timer<R: Runtime>(app: AppHandle<R>, minutes: u32) {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.emit("snooze", minutes);
    }
    close_notification(&app);
}

#[tauri::command]
pub fn proceed_to_break<R: Runtime>(app: AppHandle<R>) {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.emit("proceed-break", ());
    }
    close_notification(&app);
}

fn close_notification<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window("notification") {
        let _ = w.destroy();
    }
}
