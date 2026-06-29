import { useEffect, useRef, useState } from "react";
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

  useEffect(() => {
    invoke<[string, string, string]>("get_notification_data")
      .then(([p, l, nl]) => {
        setPhase(p);
        setLabel(l);
        setNextLabel(nl);
      })
      .catch(console.error);
  }, []);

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
  const icon = PHASE_ICONS[phase] || "🍅";
  const action = NEXT_ACTION[phase] || "Start Break";
  const displayLabel = label || "Phase complete!";
  const displayNext = nextLabel ? `Time for ${nextLabel}` : "";

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "#1c2a45",
        fontFamily: "system-ui, -apple-system, sans-serif",
        overflow: "hidden",
        userSelect: "none",
        WebkitAppRegion: "drag",
      } as React.CSSProperties}
    >
      {/* Countdown bar */}
      <div style={{ height: 3, background: "#2a3a5c", flexShrink: 0 }}>
        <div
          style={{
            height: "100%",
            width: `${progress}%`,
            background: "#e05252",
            transition: "width 1s linear",
          }}
        />
      </div>

      {/* Content row */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "0 14px",
          WebkitAppRegion: "no-drag",
        } as React.CSSProperties}
      >
        <span style={{ fontSize: 22, flexShrink: 0, lineHeight: 1 }}>{icon}</span>

        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#e0e8ff", lineHeight: "1.2", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {displayLabel}
          </p>
          <p style={{ margin: 0, marginTop: 1, fontSize: 11, color: "#64748b", lineHeight: "1.2" }}>
            {displayNext}
            {countdown > 0 && (
              <span style={{ color: "#3d4f6e", marginLeft: 6 }}>· {countdown}s</span>
            )}
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <button
            onClick={handleSnooze}
            style={{
              padding: "5px 10px",
              borderRadius: 7,
              background: "#243250",
              border: "1px solid #2e4070",
              color: "#94a3b8",
              fontSize: 12,
              cursor: "pointer",
              fontFamily: "inherit",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.background = "#2d3f65"; }}
            onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.background = "#243250"; }}
          >
            +{SNOOZE_MINUTES}m snooze
          </button>
          <button
            onClick={handleProceed}
            style={{
              padding: "5px 12px",
              borderRadius: 7,
              background: "#e05252",
              border: "none",
              color: "#fff",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "inherit",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.background = "#ea6060"; }}
            onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.background = "#e05252"; }}
          >
            {action} →
          </button>
        </div>
      </div>
    </div>
  );
}
