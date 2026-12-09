import type { Config } from "tailwindcss";
import {
  BRAND,
  CANVAS,
  INK,
  LINE,
  MUTED,
  PRIMARY_COLOR,
  PRIMARY_COLOR_LIGHT,
  SECONDARY_COLOR,
  leaf,
} from "./constants";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: BRAND,
        ink: INK,
        muted: MUTED,
        line: LINE,
        canvas: CANVAS,
        primary: PRIMARY_COLOR,
        primary_light: PRIMARY_COLOR_LIGHT,
        secondary: SECONDARY_COLOR,
        error: "#b3261e",
        gold: "#d99a00",
      },
      borderRadius: {
        md: "12px",
        lg: "16px",
        leaf: leaf(22, 6),
        "leaf-sm": leaf(12, 4),
        "leaf-lg": leaf(36, 10),
      },
      boxShadow: {
        sm: "0 1px 2px rgba(10, 61, 43, .06)",
        md: "0 1px 2px rgba(10, 61, 43, .05), 0 6px 20px -8px rgba(10, 61, 43, .14)",
        lg: "0 2px 4px rgba(10, 61, 43, .05), 0 18px 40px -16px rgba(10, 61, 43, .22)",
      },
      keyframes: {
        rise: {
          from: { transform: "translateY(10px)" },
          to: { transform: "none" },
        },
        draw: { to: { strokeDashoffset: "0" } },
        beat: {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.35)", opacity: ".55" },
        },
      },
      animation: {
        rise: "rise .35s cubic-bezier(.2,.7,.2,1) backwards",
        draw: "draw 1.8s cubic-bezier(.5,0,.2,1) .1s forwards",
        beat: "beat 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
