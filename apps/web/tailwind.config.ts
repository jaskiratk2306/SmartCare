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
        // Home Page Government-Tech & Agricultural Tokens
        home: {
          green: "#14532D",       // Deep agricultural green (primary)
          "green-mid": "#166534", // Hover / secondary green
          "green-soft": "#DCFCE7",// Soft mint tint
          gold: "#D97706",        // Warm wheat-gold (accent)
          "gold-light": "#FEF3C7",// Soft wheat wash
          bg: "#FAF9F5",          // Off-white warm background
          surface: "#FFFFFF",     // Card surface
          ink: "#111827",         // Dark primary text
          muted: "#4B5563",       // Secondary text
          border: "#E5E7EB",      // Subtle border
        },
        // Enchanted Forest Palette
        forest: {
          crimson: "#EF233C",    // Color 1: Bright Crimson Red
          mint: "#D5F2E3",       // Color 2: Pale Mint / Sage Wash
          sage: "#73BA9B",       // Color 3: Muted Jade / Seafoam Green
          pine: "#003E1F",       // Color 4: Deep Pine / Forest Green
          cardinal: "#D90429",   // Color 5: Deep Cardinal Red
          "pine-hover": "#002D16",
          "sage-hover": "#62A789",
          "crimson-hover": "#D31B32",
        },
        // Blue & Midnight Slate tailored for Dark Mode
        navy: {
          950: "#060D1A",        // Deepest dark mode background
          900: "#0A1325",        // Dark mode surface
          850: "#0E1A32",
          800: "#11203E",        // Dark mode card background
          750: "#16274B",
          700: "#1B305C",        // Dark mode borders
          600: "#24407B",
          500: "#2B52A1",
          400: "#3B82F6",        // Accent electric blue
          300: "#60A5FA",
          200: "#93C5FD",
          100: "#DBEAFE",
        },
        // Brand mapping
        brand: {
          50: "#EAF9F1",
          100: "#D5F2E3",
          500: "#73BA9B",
          600: "#003E1F",
          700: "#002D16",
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
