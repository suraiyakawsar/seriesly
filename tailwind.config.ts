import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#12181C",
          50: "#F4F6F7",
          100: "#E3E8EA",
          800: "#1B2329",
          900: "#12181C",
          950: "#0B0F12",
        },
        parchment: {
          DEFAULT: "#FDF8EF",
          100: "#FDF8EF",
          200: "#F3ECDC",
        },
        signal: {
          DEFAULT: "#E8A33D",
          light: "#F2B95F",
          dark: "#C3811F",
        },
        rose: {
          DEFAULT: "#C6577C",
          light: "#D97A99",
        },
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        body: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jbmono)", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(232,163,61,0.25), 0 0 24px rgba(232,163,61,0.15)",
      },
    },
  },
  plugins: [],
};
export default config;
