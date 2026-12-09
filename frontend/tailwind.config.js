/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fdedec",
          100: "#fbd3d1",
          200: "#ffa896",
          300: "#f97965",
          400: "#de3f33",
          500: "#cd1c18",
          600: "#b21815",
          700: "#9b1313",
          800: "#6e0d0d",
          900: "#38000a",
        },
        accent: {
          50: "#fff4f1",
          500: "#ffa896",
          600: "#ff8a74",
        },
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};
