/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#10131b",
        panel: "#171b25",
        line: "#292f3d",
        muted: "#8d96a8",
        accent: "#a78bfa",
        mint: "#71e0c1",
      },
      boxShadow: {
        soft: "0 24px 80px rgba(0,0,0,.28)",
      },
    },
  },
  plugins: [],
};