/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        obsidian: "#05070e",
        cardbg: "rgba(13, 18, 34, 0.72)",
        cyanpulse: "#00F0FF",
        cobaltglow: "#1B74FF",
        violetcore: "#9D4EDD",
        mintspark: "#00FFAA",
      },
      boxShadow: {
        neon: "0 0 25px rgba(0, 240, 255, 0.25)",
        violet: "0 0 25px rgba(157, 78, 221, 0.25)",
      },
    },
  },
  plugins: [],
};
