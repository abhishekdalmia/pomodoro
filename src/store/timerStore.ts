import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Phase = "work" | "shortBreak" | "longBreak";

export interface TimerSettings {
  workDuration: number;       // minutes
  shortBreakDuration: number;
  longBreakDuration: number;
  longBreakInterval: number;  // pomodoros before long break
  autoStartBreaks: boolean;
  autoStartWork: boolean;
}

export const DEFAULT_SETTINGS: TimerSettings = {
  workDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  longBreakInterval: 4,
  autoStartBreaks: false,
  autoStartWork: false,
};

interface TimerState {
  settings: TimerSettings;
  phase: Phase;
  secondsLeft: number;
  isRunning: boolean;
  pomodorosCompleted: number;

  updateSettings: (s: Partial<TimerSettings>) => void;
  setPhase: (phase: Phase) => void;
  tick: () => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  skipPhase: () => void;
  completePhase: () => void;
  snoozeTimer: (minutes: number) => void;
  resetProgress: () => void;
}

export function phaseDuration(phase: Phase, s: TimerSettings): number {
  switch (phase) {
    case "work":       return s.workDuration * 60;
    case "shortBreak": return s.shortBreakDuration * 60;
    case "longBreak":  return s.longBreakDuration * 60;
  }
}

function nextPhase(current: Phase, pomodoros: number, s: TimerSettings): Phase {
  if (current === "work") {
    return pomodoros % s.longBreakInterval === 0 ? "longBreak" : "shortBreak";
  }
  return "work";
}

export const useTimerStore = create<TimerState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      phase: "work",
      secondsLeft: DEFAULT_SETTINGS.workDuration * 60,
      isRunning: false,
      pomodorosCompleted: 0,

      updateSettings: (partial) => {
        const newSettings = { ...get().settings, ...partial };
        set((state) => ({
          settings: newSettings,
          secondsLeft: state.isRunning
            ? state.secondsLeft
            : phaseDuration(state.phase, newSettings),
        }));
      },

      setPhase: (phase) =>
        set({ phase, secondsLeft: phaseDuration(phase, get().settings), isRunning: false }),

      tick: () => {
        const { secondsLeft } = get();
        if (secondsLeft > 0) set({ secondsLeft: secondsLeft - 1 });
      },

      start: () => set({ isRunning: true }),
      pause: () => set({ isRunning: false }),

      reset: () =>
        set({ secondsLeft: phaseDuration(get().phase, get().settings), isRunning: false }),

      skipPhase: () => {
        const { phase, pomodorosCompleted, settings } = get();
        const newCount = phase === "work" ? pomodorosCompleted + 1 : pomodorosCompleted;
        const next = nextPhase(phase, newCount, settings);
        set({ phase: next, secondsLeft: phaseDuration(next, settings), isRunning: false, pomodorosCompleted: newCount });
      },

      completePhase: () => {
        const { phase, pomodorosCompleted, settings } = get();
        const newCount = phase === "work" ? pomodorosCompleted + 1 : pomodorosCompleted;
        const next = nextPhase(phase, newCount, settings);
        const autoStart = next === "work" ? settings.autoStartWork : settings.autoStartBreaks;
        set({ phase: next, secondsLeft: phaseDuration(next, settings), isRunning: autoStart, pomodorosCompleted: newCount });
      },

      snoozeTimer: (minutes: number) =>
        set({ secondsLeft: minutes * 60, isRunning: true }),

      resetProgress: () =>
        set({ pomodorosCompleted: 0 }),
    }),
    {
      name: "pomodoro-settings",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ settings: s.settings, pomodorosCompleted: s.pomodorosCompleted }),
    }
  )
);
