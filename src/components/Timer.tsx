import { useEffect, useRef, useCallback } from "react";
import { sendNotification } from "@tauri-apps/plugin-notification";
import { invoke } from "@tauri-apps/api/core";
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

function playBeep(freq: number, dur: number, vol: number) {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch { /* noop */ }
}

function playDone() {
  playBeep(660, 0.2, 0.3);
  setTimeout(() => playBeep(880, 0.2, 0.3), 220);
  setTimeout(() => playBeep(1100, 0.3, 0.4), 440);
}

const RING = 200;
const STROKE = 10;
const R = (RING - STROKE * 2) / 2;
const CIRC = 2 * Math.PI * R;

export default function Timer() {
  const {
    phase, secondsLeft, isRunning, settings,
    tick, start, pause, reset, skipPhase, completePhase, setPhase,
  } = useTimerStore();

  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const doneRef = useRef(false);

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

  // Phase completion
  useEffect(() => {
    if (secondsLeft === 0 && isRunning && !doneRef.current) {
      doneRef.current = true;
      if (settings.soundEnabled) playDone();
      if (settings.notificationsEnabled) {
        sendNotification({
          title: `${PHASE_LABELS[phase]} complete!`,
          body: `Time for ${NEXT_PHASE_LABEL[phase]}`,
        }).catch(() => {});
      }
      completePhase();
      setTimeout(() => { doneRef.current = false; }, 500);
    }
    if (secondsLeft > 0) doneRef.current = false;
  }, [secondsLeft, isRunning, phase, settings, completePhase]);

  const toggle = useCallback(() => (isRunning ? pause() : start()), [isRunning, start, pause]);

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
    </div>
  );
}
