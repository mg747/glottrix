/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        obsidian: "#0B0F16",
        paper: "#F7F5F0",
        cyanpulse: "#14B8A6",
        cobaltglow: "#0369A1",
        violetcore: "#4338CA",
        mintspark: "#10B981",
      },
      boxShadow: {
        card: "0 2px 12px rgba(0, 0, 0, 0.14)",
      },
    },
  },
  plugins: [],
};
