import { useState } from "react";
import { useTimerStore, DEFAULT_SETTINGS, TimerSettings } from "../store/timerStore";
import ResetConfirmModal from "./ResetConfirmModal";

interface Props {
  onClose: () => void;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative w-10 h-[22px] rounded-full transition-colors duration-200 flex-shrink-0 ${
        checked ? "bg-work" : "bg-track"
      }`}
    >
      <span
        className={`absolute top-[3px] left-[3px] w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
          checked ? "translate-x-[18px]" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function NumInput({
  label,
  value,
  onChange,
  max = 99,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  max?: number;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] text-slate-400">{label}</span>
      <input
        type="number"
        min={1}
        max={max}
        value={value}
        onChange={(e) => onChange(Math.max(1, Math.min(max, parseInt(e.target.value) || 1)))}
        className="bg-bg-secondary border border-border rounded-lg px-2 py-2 text-center text-[15px] font-bold text-slate-100 outline-none focus:border-work transition-colors [appearance:textfield] [&::-webkit-inner-spin-button]:opacity-50"
      />
    </label>
  );
}

export default function Settings({ onClose }: Props) {
  const { settings, updateSettings, pomodorosCompleted, resetProgress } = useTimerStore();
  const [local, setLocal] = useState<TimerSettings>({ ...settings });
  const [showResetModal, setShowResetModal] = useState(false);

  const set = <K extends keyof TimerSettings>(key: K, value: TimerSettings[K]) =>
    setLocal((s) => ({ ...s, [key]: value }));

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-bg-panel border border-border rounded-xl w-full max-w-[340px] max-h-[85vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border">
          <h2 className="text-[15px] font-bold text-slate-100">Settings</h2>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-slate-100 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="px-5 py-4 space-y-5">
          {/* Durations */}
          <section>
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">
              Timer Durations (minutes)
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <NumInput label="Work" value={local.workDuration} onChange={(v) => set("workDuration", v)} />
              <NumInput label="Short Break" value={local.shortBreakDuration} onChange={(v) => set("shortBreakDuration", v)} />
              <NumInput label="Long Break" value={local.longBreakDuration} onChange={(v) => set("longBreakDuration", v)} />
              <NumInput label="Long Break Every" value={local.longBreakInterval} onChange={(v) => set("longBreakInterval", v)} max={20} />
            </div>
          </section>

          {/* Auto-start */}
          <section>
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">
              Auto-start
            </h3>
            <div className="space-y-3">
              {([
                ["autoStartBreaks", "Auto-start Breaks"],
                ["autoStartWork", "Auto-start Work"],
              ] as [keyof TimerSettings, string][]).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-[13px] text-slate-300">{label}</span>
                  <Toggle checked={local[key] as boolean} onChange={() => set(key, !local[key])} />
                </div>
              ))}
            </div>
          </section>

          {/* Notifications */}
          <section>
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">
              Notifications &amp; Sound
            </h3>
            <div className="space-y-3">
              {([
                ["notificationsEnabled", "Desktop Notifications"],
                ["soundEnabled", "Sound"],
              ] as [keyof TimerSettings, string][]).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-[13px] text-slate-300">{label}</span>
                  <Toggle checked={local[key] as boolean} onChange={() => set(key, !local[key])} />
                </div>
              ))}
            </div>
          </section>

          {/* Reset Progress */}
          <section>
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">
              Progress
            </h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[13px] text-slate-300">Reset Session Count</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{pomodorosCompleted} pomodoro{pomodorosCompleted !== 1 ? "s" : ""} completed</p>
              </div>
              <button
                onClick={() => setShowResetModal(true)}
                className="px-3 py-1.5 rounded-lg border border-red-800/60 text-red-400 text-[12px] font-medium hover:bg-red-900/30 transition-colors"
              >
                Clear data
              </button>
            </div>
          </section>
        </div>

        {/* Actions */}
        <div className="flex gap-2 px-5 pb-5 pt-2 border-t border-border">
          <button
            onClick={() => setLocal({ ...DEFAULT_SETTINGS })}
            className="flex-1 py-2 rounded-lg border border-border text-[13px] text-slate-400 hover:bg-white/5 hover:text-slate-200 transition-colors"
          >
            Reset
          </button>
          <button
            onClick={() => { updateSettings(local); onClose(); }}
            className="flex-1 py-2 rounded-lg bg-work text-white text-[13px] font-semibold hover:brightness-110 transition-all shadow-[0_4px_16px_rgba(224,82,82,0.3)]"
          >
            Save
          </button>
        </div>
      </div>

      {showResetModal && (
        <ResetConfirmModal
          onConfirm={() => { resetProgress(); setShowResetModal(false); }}
          onCancel={() => setShowResetModal(false)}
        />
      )}
    </div>
  );
}
