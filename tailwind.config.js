/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ["'Courier New'", "Consolas", "monospace"],
      },
      colors: {
        bg: {
          primary: "#1a1a2e",
          secondary: "#16213e",
          tertiary: "#0f3460",
          panel: "#1e2a45",
        },
        work: "#e05252",
        "short-break": "#52b788",
        "long-break": "#4895ef",
        border: "#2a3a5c",
        track: "#2a3a5c",
      },
      animation: {
        pulse: "pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};
