/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        surface: "#fff4f4",
        "surface-low": "#ffeced",
        "surface-container": "#ffe1e2",
        "surface-high": "#ffdadb",
        "surface-highest": "#ffd2d4",
        "surface-lowest": "#ffffff",
        primary: "#bb0003",
        "primary-container": "#ff7764",
        "primary-dim": "#a40002",
        "primary-fixed": "#ff7764",
        "on-primary": "#ffefed",
        "on-primary-container": "#4f0000",
        secondary: "#53578d",
        "secondary-container": "#ccceff",
        "on-secondary-container": "#3e4377",
        "secondary-fixed-dim": "#bbbffd",
        tertiary: "#4c5890",
        "tertiary-container": "#b2befd",
        "on-surface": "#4d2126",
        "on-surface-variant": "#824c51",
        outline: "#a1676c",
        "outline-variant": "#de9ca1",
      },
      fontFamily: {
        headline: ["Plus Jakarta Sans", "sans-serif"],
        body: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
