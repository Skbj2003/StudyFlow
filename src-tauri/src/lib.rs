use std::sync::Mutex;
use tauri::{Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_sql::{Migration, MigrationKind};

struct PinnedStickyState(Mutex<Option<String>>);

fn create_or_focus_main_window(app: &tauri::AppHandle) -> Result<(), String> {
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.unminimize();
        let _ = main_win.show();
        let _ = main_win.set_focus();
        return Ok(());
    }

    WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
        .title("StudyFlow")
        .inner_size(1060.0, 700.0)
        .min_inner_size(760.0, 520.0)
        .resizable(true)
        .center()
        .build()
        .map_err(|e| e.to_string())?;

    Ok(())
}

// IMPORTANT: Must be `async` on Windows so WebView2 creation runs off the WebMessageReceived UI callback thread
#[tauri::command]
async fn open_sticky_note(
    app: tauri::AppHandle,
    state: tauri::State<'_, PinnedStickyState>,
    task_id: Option<String>,
) -> Result<(), String> {
    if let Ok(mut guard) = state.0.lock() {
        *guard = task_id.clone();
    }

    if let Some(existing) = app.get_webview_window("sticky-note") {
        let _ = existing.unminimize();
        let _ = existing.show();
        let _ = existing.set_focus();
        if let Some(id) = task_id {
            let _ = app.emit("studyflow:sticky-focus-task", id);
        }
        return Ok(());
    }

    WebviewWindowBuilder::new(&app, "sticky-note", WebviewUrl::App("index.html".into()))
        .title("StudyFlow Sticky Note")
        .inner_size(340.0, 455.0)
        .min_inner_size(285.0, 320.0)
        .decorations(false)
        .shadow(true)
        .always_on_top(true)
        .resizable(true)
        .build()
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
fn get_pinned_sticky_task(state: tauri::State<'_, PinnedStickyState>) -> Option<String> {
    state.0.lock().ok().and_then(|g| g.clone())
}

#[tauri::command]
async fn show_main_window(app: tauri::AppHandle) -> Result<(), String> {
    create_or_focus_main_window(&app)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create_initial_studyflow_schema",
            sql: include_str!("../migrations/001_initial.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "add_exam_preparation_and_backup_filename",
            sql: include_str!("../migrations/002_exam_prep_and_sync.sql"),
            kind: MigrationKind::Up,
        },
    ];

    tauri::Builder::default()
        .manage(PinnedStickyState(Mutex::new(None)))
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            let app_handle = app.clone();
            tauri::async_runtime::spawn(async move {
                let _ = create_or_focus_main_window(&app_handle);
            });
        }))
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:studyflow.db", migrations)
                .build(),
        )
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            open_sticky_note,
            get_pinned_sticky_task,
            show_main_window
        ])
        .run(tauri::generate_context!())
        .expect("error while running StudyFlow");
}
