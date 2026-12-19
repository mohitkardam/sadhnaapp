import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        saffron: {
          50:  "#fff8f0",
          100: "#ffecd4",
          200: "#ffd4a8",
          300: "#ffb570",
          400: "#ff8c35",
          500: "#ff6b0a",
          600: "#f04f00",
          700: "#c73a00",
          800: "#9e3005",
          900: "#7f290b",
          950: "#451204",
        },
        lotus: {
          50:  "#fdf4ff",
          100: "#fae8ff",
          200: "#f5d0fe",
          300: "#f0abfc",
          400: "#e879f9",
          500: "#d946ef",
          600: "#c026d3",
          700: "#a21caf",
          800: "#86198f",
          900: "#701a75",
          950: "#4a044e",
        },
        gold: {
          50:  "#fffbeb",
          100: "#fef3c7",
          200: "#fde68a",
          300: "#fcd34d",
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
          700: "#b45309",
          800: "#92400e",
          900: "#78350f",
        },
      },
      backgroundImage: {
        "divine-gradient": "linear-gradient(135deg, #1a0a2e 0%, #2d1b4e 30%, #4a1942 60%, #7c2d12 100%)",
        "card-gradient": "linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)",
        "saffron-gradient": "linear-gradient(135deg, #ff6b0a 0%, #f59e0b 100%)",
        "lotus-gradient": "linear-gradient(135deg, #d946ef 0%, #c026d3 100%)",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-in-out",
        "slide-up": "slideUp 0.4s ease-out",
        "pulse-soft": "pulseSoft 2s infinite",
        "shimmer": "shimmer 2s infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Playfair Display", "Georgia", "serif"],
      },
      boxShadow: {
        "divine": "0 0 40px rgba(255, 107, 10, 0.15), 0 4px 24px rgba(0,0,0,0.3)",
        "card": "0 4px 24px rgba(0,0,0,0.25), 0 1px 4px rgba(0,0,0,0.1)",
        "glow-saffron": "0 0 20px rgba(255, 107, 10, 0.4)",
        "glow-gold": "0 0 20px rgba(245, 158, 11, 0.4)",
      },
    },
  },
  plugins: [],
};
export default config;
