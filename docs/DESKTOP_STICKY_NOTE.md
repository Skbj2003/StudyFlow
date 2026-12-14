# Desktop Sticky Note & Multi-Window Architecture

StudyFlow includes a native Windows **Desktop Sticky Note** widget so students can keep today's tasks, quick study jots, and a live mini focus timer pinned above PDFs, lecture videos, or IDEs.

## How It Works

1. **Async Native Window Creation**: `open_sticky_note` in `src-tauri/src/lib.rs` runs as an `async` Tauri command (preventing Windows WebView2 `WebMessageReceived` UI-thread re-entrancy blocks) and spawns a frameless (`decorations: false`), native DWM-shadowed (`shadow: true`), always-on-top (`always_on_top: true`) window labeled `"sticky-note"`.
2. **Synchronous Window Detection**: `isStickyNoteWindow()` in `src/services/desktop/stickyWindowService.ts` inspects `window.__TAURI_INTERNALS__.metadata.currentWindow.label === 'sticky-note'` on initial render so `App.tsx` mounts `<DesktopStickyNote />` immediately.
3. **Real-Time Two-Way Sync**: Mutations in either window broadcast `studyflow:data-changed` over Tauri's event bus (`@tauri-apps/api/event`) and `BroadcastChannel`, keeping task checkoffs, new tasks, and active timers synchronized across windows.
4. **Single-Instance Protection**: `tauri-plugin-single-instance` ensures double-clicking `StudyFlow.exe` focuses or recreates the main window cleanly even when only the sticky note is open.
