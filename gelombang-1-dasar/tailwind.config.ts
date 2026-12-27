import type { Config } from "tailwindcss";

// Asumsi Tailwind v3.4. (Tailwind v4 memakai konfigurasi CSS-first; sesuaikan bila memakai v4.)
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { navy: "#153E75", gold: "#B58B45", offwhite: "#F7F5F2", charcoal: "#2E3137" },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        heading: ["var(--font-sora)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
} satisfies Config;
