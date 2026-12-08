/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#fff9f0",
        ink: "#1d2b2a",
        brand: { DEFAULT: "#0b6b5c", soft: "#0f8774", deep: "#07483e", tint: "#def2ec" },
        sun: { DEFAULT: "#ffb52e", deep: "#f0a010" },
        line: "#eadfcd",
        danger: "#d3452f",
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
