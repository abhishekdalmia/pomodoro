import { getCurrentWindow } from "@tauri-apps/api/window";

const appWindow = getCurrentWindow();

export default function TitleBar() {
  return (
    <div className="flex items-center h-9 bg-bg-secondary border-b border-border select-none flex-shrink-0">
      {/* Drag area — drag on mousedown, maximize on double-click */}
      <div
        className="flex-1 flex items-center h-full px-3 cursor-move"
        onMouseDown={(e) => {
          if (e.button === 0) appWindow.startDragging();
        }}
        onDoubleClick={() => appWindow.toggleMaximize()}
      >
        <span className="text-xs font-semibold text-slate-400 tracking-wide pointer-events-none">
          🍅 Pomodoro
        </span>
      </div>

      {/* Window control buttons — completely separate from drag area */}
      <div className="flex items-center px-1 gap-0.5">
        <button
          onClick={() => appWindow.minimize()}
          className="w-8 h-8 rounded text-slate-500 hover:bg-white/10 hover:text-slate-200 transition-colors flex items-center justify-center text-base leading-none"
          title="Minimize"
        >
          ─
        </button>
        <button
          onClick={() => appWindow.toggleMaximize()}
          className="w-8 h-8 rounded text-slate-500 hover:bg-white/10 hover:text-slate-200 transition-colors flex items-center justify-center text-sm leading-none"
          title="Maximize / Restore"
        >
          ▢
        </button>
        <button
          onClick={() => appWindow.hide()}
          className="w-8 h-8 rounded text-slate-500 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center text-base leading-none"
          title="Minimize to tray"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
