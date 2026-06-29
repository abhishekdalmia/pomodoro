import { useTimerStore } from "../store/timerStore";

export default function SessionDots() {
  const { pomodorosCompleted, settings, phase } = useTimerStore();
  const interval = settings.longBreakInterval;
  const position = pomodorosCompleted % interval;
  const cycle = Math.floor(pomodorosCompleted / interval) + 1;

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
        Cycle {cycle}
      </span>
      <div className="flex gap-2 items-center">
        {Array.from({ length: interval }).map((_, i) => (
          <div
            key={i}
            className={[
              "w-2.5 h-2.5 rounded-full border transition-all duration-300",
              i < position
                ? "bg-work border-work shadow-[0_0_6px_rgba(224,82,82,0.6)]"
                : i === position && phase === "work"
                ? "border-work bg-transparent animate-pulse shadow-[0_0_8px_rgba(224,82,82,0.5)]"
                : "bg-transparent border-border",
            ].join(" ")}
          />
        ))}
      </div>
      <span className="text-[10px] text-slate-600">{pomodorosCompleted} total</span>
    </div>
  );
}
