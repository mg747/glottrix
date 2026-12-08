/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        obsidian: "#F7F5F0",
        paper: "#F7F5F0",
        cardbg: "rgba(255, 255, 255, 0.96)",
        cyanpulse: "#0F766E",
        cobaltglow: "#0369A1",
        violetcore: "#4338CA",
        mintspark: "#059669",
      },
      boxShadow: {
        neon: "0 4px 16px rgba(15, 118, 110, 0.14)",
        violet: "0 4px 16px rgba(67, 56, 202, 0.14)",
        card: "0 2px 12px rgba(24, 24, 27, 0.05)",
      },
    },
  },
  plugins: [],
};
