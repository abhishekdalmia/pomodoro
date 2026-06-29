import { useState } from "react";

interface Props {
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ResetConfirmModal({ onConfirm, onCancel }: Props) {
  const [input, setInput] = useState("");
  const isValid = input.trim().toLowerCase() === "confirm";

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div className="bg-bg-panel border border-red-900/50 rounded-xl w-full max-w-[300px] p-5 shadow-2xl">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-red-400 text-lg">⚠</span>
          <h2 className="text-[14px] font-bold text-slate-100">Reset all progress?</h2>
        </div>

        <p className="text-[12px] text-slate-400 mb-4 leading-relaxed">
          This will permanently clear your entire session history. This cannot be undone.
        </p>

        <p className="text-[11px] text-slate-500 mb-2">
          Type <span className="font-mono text-slate-300 bg-white/10 px-1 rounded">confirm</span> to proceed:
        </p>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && isValid && onConfirm()}
          placeholder="confirm"
          autoFocus
          className="w-full bg-bg-secondary border border-border rounded-lg px-3 py-2 text-[13px] text-slate-100 placeholder-slate-600 outline-none focus:border-red-700 transition-colors mb-4"
        />

        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 py-2 rounded-lg border border-border text-[13px] text-slate-400 hover:bg-white/5 hover:text-slate-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!isValid}
            className="flex-1 py-2 rounded-lg bg-red-700 text-white text-[13px] font-semibold transition-all disabled:opacity-30 disabled:cursor-not-allowed enabled:hover:bg-red-600"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
