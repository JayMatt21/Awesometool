/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#F9FAF9",
          subtle: "#F0F4F0",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          elevated: "#F5F9F5",
        },
        primary: {
          DEFAULT: "#2D6A4F",
          hover: "#1F4F3A",
          muted: "#D8F3DC",
        },
        secondary: {
          DEFAULT: "#52B788",
          hover: "#3FA374",
        },
        text: {
          DEFAULT: "#1B4332",
          muted: "#4B6B57",
          subtle: "#7A9282",
        },
        border: {
          DEFAULT: "#B7C4B8",
          light: "#D6E0D8",
        },
        danger: {
          DEFAULT: "#B91C1C",
          muted: "#FEE2E2",
        },
        warning: {
          DEFAULT: "#B45309",
          muted: "#FEF3C7",
        },
        success: {
          DEFAULT: "#15803D",
          muted: "#DCFCE7",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};