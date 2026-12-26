/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],

  theme: {
    extend: {
      colors: {
        primary: "#2563EB",
        primaryDark: "#1D4ED8",
        gold: "#B68A3A",
        heading: "#111827",
        body: "#4B5563",
        background: "#F8FAFC",
        footerBlue: "#EFF6FF",
        success: "#15803D",
      },

      fontFamily: {
        sans: ["Inter Variable", "sans-serif"],
        display: ["Playfair Display Variable", "serif"],
      },

      boxShadow: {
        card: "0 4px 16px rgba(0, 0, 0, 0.06)",
        navbar: "0 2px 10px rgba(0, 0, 0, 0.04)",
        dropdown: "0 8px 30px rgba(0, 0, 0, 0.10)",
      },
    },
  },

  plugins: [],
};
