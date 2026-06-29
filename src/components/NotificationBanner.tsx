import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

const SNOOZE_MINUTES = 5;
const AUTO_DISMISS_SEC = 14;

const PHASE_ICONS: Record<string, string> = {
  work: "🍅",
  shortBreak: "☕",
  longBreak: "🌿",
};

const NEXT_ACTION: Record<string, string> = {
  work: "Start Break",
  shortBreak: "Back to Focus",
  longBreak: "Back to Focus",
};

export default function NotificationBanner() {
  const [phase, setPhase] = useState("");
  const [label, setLabel] = useState("");
  const [nextLabel, setNextLabel] = useState("");
  const [countdown, setCountdown] = useState(AUTO_DISMISS_SEC);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dismissedRef = useRef(false);

  // Make window background transparent so rounded corners show
  useLayoutEffect(() => {
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    const root = document.getElementById("root");
    if (root) root.style.background = "transparent";
  }, []);

  // Load notification data from Rust state
  useEffect(() => {
    invoke<[string, string, string]>("get_notification_data").then(
      ([p, l, nl]) => {
        setPhase(p);
        setLabel(l);
        setNextLabel(nl);
      }
    );
  }, []);

  // Auto-dismiss countdown
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(intervalRef.current!);
          if (!dismissedRef.current) {
            dismissedRef.current = true;
            invoke("proceed_to_break").catch(() => {});
          }
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, []);

  const handleSnooze = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    clearInterval(intervalRef.current!);
    invoke("snooze_timer", { minutes: SNOOZE_MINUTES }).catch(() => {});
  };

  const handleProceed = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    clearInterval(intervalRef.current!);
    invoke("proceed_to_break").catch(() => {});
  };

  const progress = (countdown / AUTO_DISMISS_SEC) * 100;
  const icon = PHASE_ICONS[phase] ?? "🍅";
  const action = NEXT_ACTION[phase] ?? "Start Break";

  return (
    <div
      style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
      className="h-screen flex flex-col rounded-xl overflow-hidden shadow-2xl border border-white/10 bg-[#1c2a45]/95 backdrop-blur-md"
    >
      {/* Countdown bar */}
      <div className="h-[3px] bg-white/10 flex-shrink-0">
        <div
          className="h-full bg-[#e05252] transition-all duration-1000 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Content */}
      <div
        style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
        className="flex-1 flex items-center gap-3 px-4"
      >
        <span className="text-2xl flex-shrink-0">{icon}</span>

        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold text-slate-100 leading-tight truncate">
            {label || "Phase complete!"}
          </p>
          <p className="text-[11px] text-slate-400 truncate">
            {nextLabel ? `Time for ${nextLabel}` : ""}
            {countdown > 0 && (
              <span className="ml-1 text-slate-600">· {countdown}s</span>
            )}
          </p>
        </div>

        <div className="flex gap-2 flex-shrink-0">
          <button
            onClick={handleSnooze}
            className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[12px] text-slate-300 hover:bg-white/10 hover:text-white transition-all active:scale-95"
          >
            +{SNOOZE_MINUTES}m snooze
          </button>
          <button
            onClick={handleProceed}
            className="px-3 py-1.5 rounded-lg bg-[#e05252] text-white text-[12px] font-semibold hover:brightness-110 transition-all active:scale-95"
          >
            {action} →
          </button>
        </div>
      </div>
    </div>
  );
}
