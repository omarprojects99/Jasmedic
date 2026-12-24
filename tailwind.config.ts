import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "sage-deep": "#4a5c4a",
        "sage-soft": "#a6bb9a",
        peach: "#e7cbb3",
        ivory: "#f7f3ec",
      },
    },
  },
  plugins: [],
} satisfies Config;
