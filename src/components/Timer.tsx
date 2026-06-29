import { useEffect, useRef, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useTimerStore, Phase, phaseDuration } from "../store/timerStore";

export const PHASE_LABELS: Record<Phase, string> = {
  work: "Focus",
  shortBreak: "Short Break",
  longBreak: "Long Break",
};

export const PHASE_COLORS: Record<Phase, string> = {
  work: "#e05252",
  shortBreak: "#52b788",
  longBreak: "#4895ef",
};

const NEXT_PHASE_LABEL: Record<Phase, string> = {
  work: "Break",
  shortBreak: "Focus",
  longBreak: "Focus",
};

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

const RING = 200;
const STROKE = 10;
const R = (RING - STROKE * 2) / 2;
const CIRC = 2 * Math.PI * R;

export default function Timer() {
  const {
    phase, secondsLeft, isRunning, settings,
    tick, start, pause, reset, skipPhase, completePhase, setPhase, snoozeTimer,
  } = useTimerStore();

  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const doneRef = useRef(false);
  const appWindow = getCurrentWindow();

  const total = phaseDuration(phase, settings);
  const progress = secondsLeft / total;
  const dashOffset = CIRC * (1 - progress);
  const color = PHASE_COLORS[phase];

  // Update title + tray tooltip
  useEffect(() => {
    const t = `${fmt(secondsLeft)} — ${PHASE_LABELS[phase]}`;
    document.title = `${t} | Pomodoro`;
    invoke("update_tray_tooltip", { tooltip: t }).catch(() => {});
  }, [secondsLeft, phase]);

  // Tick
  useEffect(() => {
    if (isRunning) {
      tickRef.current = setInterval(tick, 1000);
    } else {
      if (tickRef.current) clearInterval(tickRef.current);
    }
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [isRunning, tick]);

  // Phase completion → bring main window to front
  useEffect(() => {
    if (secondsLeft === 0 && isRunning && !doneRef.current) {
      doneRef.current = true;
      pause();
      
      // Pop the main window up
      appWindow.show().catch(() => {});
      appWindow.setFocus().catch(() => {});
      appWindow.setAlwaysOnTop(true).catch(() => {});
      
      setTimeout(() => { doneRef.current = false; }, 600);
    }
    if (secondsLeft > 0) doneRef.current = false;
  }, [secondsLeft, isRunning, pause, appWindow]);

  const toggle = useCallback(() => (isRunning ? pause() : start()), [isRunning, start, pause]);

  const handleSnooze = async () => {
    snoozeTimer(5);
    await appWindow.setAlwaysOnTop(false).catch(() => {});
  };

  const handleProceed = async () => {
    completePhase();
    start();
    await appWindow.setAlwaysOnTop(false).catch(() => {});
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      {/* Phase tabs */}
      <div className="flex gap-1.5 bg-bg-secondary rounded-full p-1 border border-border">
        {(["work", "shortBreak", "longBreak"] as Phase[]).map((p) => (
          <button
            key={p}
            onClick={() => setPhase(p)}
            style={phase === p ? { borderBottomColor: PHASE_COLORS[p] } : {}}
            className={[
              "px-3.5 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap border-b-2",
              phase === p
                ? "bg-bg-tertiary text-white border-b-2 shadow-md"
                : "text-slate-500 hover:text-slate-300 hover:bg-white/5 border-transparent",
            ].join(" ")}
          >
            {PHASE_LABELS[p]}
          </button>
        ))}
      </div>

      {/* Ring */}
      <div className="relative">
        <svg width={RING} height={RING} className="drop-shadow-xl">
          <circle
            cx={RING / 2} cy={RING / 2} r={R}
            fill="none" stroke="#2a3a5c" strokeWidth={STROKE}
          />
          <circle
            cx={RING / 2} cy={RING / 2} r={R}
            fill="none"
            stroke={color}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
            style={{ transition: "stroke-dashoffset 0.8s linear, stroke 0.4s ease" }}
          />
          <text
            x="50%" y="44%"
            dominantBaseline="middle" textAnchor="middle"
            className="font-mono font-bold"
            fill="#e0e0e0"
            fontSize="42"
            fontFamily="'Courier New', Consolas, monospace"
            fontWeight="700"
          >
            {fmt(secondsLeft)}
          </text>
          <text
            x="50%" y="62%"
            dominantBaseline="middle" textAnchor="middle"
            fill={color}
            fontSize="11"
            fontWeight="600"
            letterSpacing="2"
            style={{ textTransform: "uppercase" }}
          >
            {PHASE_LABELS[phase]}
          </text>
        </svg>
      </div>

      {/* Controls */}
      {secondsLeft === 0 ? (
        <div className="flex flex-col items-center gap-3 w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="text-center mb-1">
            <p className="text-[15px] font-bold text-white">Phase Complete!</p>
          </div>
          <div className="flex gap-3 w-full max-w-[280px]">
            <button
              onClick={handleSnooze}
              className="flex-1 py-2.5 rounded-xl bg-bg-tertiary border border-border text-slate-300 text-[13px] font-medium hover:bg-white/10 hover:text-white transition-all"
            >
              +5m Snooze
            </button>
            <button
              onClick={handleProceed}
              style={{ backgroundColor: PHASE_COLORS[phase === 'work' ? 'shortBreak' : 'work'] }}
              className="flex-1 py-2.5 rounded-xl text-white text-[13px] font-bold shadow-lg hover:brightness-110 transition-all"
            >
              {NEXT_PHASE_LABEL[phase]} →
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <button
            onClick={reset}
            className="w-10 h-10 rounded-full border border-border bg-bg-secondary text-slate-400 hover:bg-bg-tertiary hover:text-slate-100 transition-all text-lg flex items-center justify-center"
            aria-label="Reset"
            title="Reset"
          >
            ↺
          </button>
          <button
            onClick={toggle}
            style={{ backgroundColor: color, borderColor: color, boxShadow: `0 4px 20px ${color}55` }}
            className="px-10 py-3 rounded-full text-white font-bold text-[15px] border-2 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 transition-all min-w-[140px]"
          >
            {isRunning ? "⏸ Pause" : "▶ Start"}
          </button>
          <button
            onClick={skipPhase}
            className="w-10 h-10 rounded-full border border-border bg-bg-secondary text-slate-400 hover:bg-bg-tertiary hover:text-slate-100 transition-all text-lg flex items-center justify-center"
            aria-label="Skip"
            title="Skip phase"
          >
            ⏭
          </button>
        </div>
      )}
    </div>
  );
}
