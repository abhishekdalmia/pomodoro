import { useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import TitleBar from "./components/TitleBar";
import Timer from "./components/Timer";
import SessionDots from "./components/SessionDots";
import Settings from "./components/Settings";
import NotificationBanner from "./components/NotificationBanner";

const WINDOW_LABEL = getCurrentWindow().label;

export default function App() {
  const [showSettings, setShowSettings] = useState(false);

  // Notification window: render only the banner
  if (WINDOW_LABEL === "notification") {
    return <NotificationBanner />;
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-gradient-to-b from-bg-primary to-bg-secondary overflow-hidden">
      <TitleBar />

      {/* Settings button */}
      <div className="flex justify-end px-4 pt-3">
        <button
          onClick={() => setShowSettings(true)}
          className="w-8 h-8 rounded-lg text-slate-500 hover:bg-white/10 hover:text-slate-200 transition-colors text-base flex items-center justify-center"
          aria-label="Settings"
          title="Settings"
        >
          ⚙
        </button>
      </div>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-6 gap-6">
        <Timer />
        <SessionDots />
      </main>

      {showSettings && <Settings onClose={() => setShowSettings(false)} />}
    </div>
  );
}
