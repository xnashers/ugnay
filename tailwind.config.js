// Colours are CSS variables (see app/globals.css) so the whole app re-themes
// between light and dark by switching a class on <html>.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}", "./lib/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Space Grotesk", "Inter", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
        display: ["Orbitron", "Space Grotesk", "system-ui", "sans-serif"],
      },
      colors: {
        white: v("white"),
        gray: { 50: v("gray-50"), 100: v("gray-100"), 200: v("gray-200"), 300: v("gray-300"), 400: v("gray-400"), 500: v("gray-500"), 600: v("gray-600"), 700: v("gray-700"), 900: v("gray-900") },
        blue: { 50: v("blue-50"), 100: v("blue-100"), 200: v("blue-200"), 600: v("blue-600"), 700: v("blue-700") },
        neon: v("neon"),
      },
      keyframes: {
        "fade-up": { from: { opacity: 0, transform: "translateY(10px)" }, to: { opacity: 1, transform: "none" } },
        "pop-in": { from: { opacity: 0, transform: "scale(.92) translateY(6px)" }, to: { opacity: 1, transform: "none" } },
        "toast-in": { from: { opacity: 0, transform: "translateX(24px) scale(.96)" }, to: { opacity: 1, transform: "none" } },
        "ping-soft": { "0%": { transform: "scale(1)", opacity: 0.7 }, "100%": { transform: "scale(2.4)", opacity: 0 } },
      },
      animation: {
        "fade-up": "fade-up .35s ease-out both",
        "pop-in": "pop-in .25s cubic-bezier(.2,.9,.3,1.2) both",
        "toast-in": "toast-in .35s cubic-bezier(.2,.9,.3,1.1) both",
        "ping-soft": "ping-soft 1.6s ease-out infinite",
      },
    },
  },
  plugins: [],
};
