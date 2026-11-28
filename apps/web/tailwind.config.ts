import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // User's custom palette from image
        agri: {
          gold: "#F4BF35",       // Color 1: Warm Harvest Gold
          "gold-hover": "#DEAC2A",
          yellow: "#EEDB5E",     // Color 2: Sunlight Wheat / Soft Yellow
          "yellow-hover": "#DCC84B",
          crop: "#729618",       // Color 3: Fresh Crop Green
          "crop-hover": "#628214",
          earth: "#577624",      // Color 4: Deep Earth / Forest Green
          "earth-hover": "#47611D",
        },
        // Blue palette tailored for Dark Mode
        navy: {
          950: "#070D1E",        // Deepest dark mode body bg
          900: "#0B132B",        // Dark mode primary surface bg
          850: "#0F1A38",
          800: "#111D38",        // Dark mode card bg
          750: "#162547",
          700: "#1A2D54",        // Dark mode borders / dividers
          600: "#233B6C",        // Dark mode subtle hover / active
          500: "#2563EB",        // Dark mode accent royal blue
          400: "#3B82F6",        // Electric blue highlight
          300: "#60A5FA",        // Light blue
          200: "#93C5FD",
          100: "#DBEAFE",
        },
        // Retain brand references pointing to user palette
        brand: {
          50: "#F7FAEE",
          100: "#EDF5D6",
          500: "#729618",
          600: "#577624",
          700: "#47611D",
          900: "#2B3C10",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
