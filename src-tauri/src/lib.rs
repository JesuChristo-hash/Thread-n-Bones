/// The owner's key to the Dev Menu, if this machine has one (scripts/make-dev-key.mjs). The game checks it by its hash.
#[tauri::command]
fn read_dev_key() -> Option<String> {
    let home = std::env::var_os("USERPROFILE").or_else(|| std::env::var_os("HOME"))?;
    let key = std::fs::read_to_string(std::path::Path::new(&home).join(".thread-n-bones-dev.key")).ok()?;
    Some(key.trim().to_string())
}

/// Opens a web page in the player's own browser: the app's window opens no others by itself.
#[tauri::command]
fn open_in_browser(url: tauri::Url) -> Result<(), String> {
    if url.scheme() != "https" {
        return Err("Only https pages are opened".into());
    }
    #[cfg(target_os = "windows")]
    let mut command = {
        let root = std::env::var_os("SystemRoot").unwrap_or_else(|| "C:\\Windows".into());
        let mut c = std::process::Command::new(std::path::Path::new(&root).join("System32").join("rundll32.exe"));
        c.arg("url.dll,FileProtocolHandler");
        c
    };
    #[cfg(target_os = "macos")]
    let mut command = std::process::Command::new("open");
    #[cfg(all(unix, not(target_os = "macos")))]
    let mut command = std::process::Command::new("xdg-open");
    command.arg(url.as_str()).spawn().map(|_| ()).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![read_dev_key, open_in_browser])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
