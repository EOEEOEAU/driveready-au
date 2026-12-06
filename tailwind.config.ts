import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        road: {
          bg: "#0F172A",
          card: "#1E293B",
          border: "#334155",
          surface: "#162033",
        },
        lplate: "#FACC15",
        pplate: "#E11D48",
        highway: "#16A34A",
        regulatory: "#2563EB",
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "Cascadia Code", "Consolas", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glowYellow: "0 0 24px -4px rgba(250, 204, 21, 0.35)",
        glowRed: "0 0 24px -4px rgba(225, 29, 72, 0.45)",
        glowGreen: "0 0 24px -4px rgba(22, 163, 74, 0.35)",
        glowBlue: "0 0 24px -4px rgba(37, 99, 235, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
