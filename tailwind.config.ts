import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";
import plugin from "tailwindcss/plugin";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        mono: ["var(--font-mono)", "Fira Code", "Consolas", "Monaco", "monospace"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        terminal: {
          bg: "hsl(var(--terminal-bg))",
          "bg-alt": "hsl(var(--terminal-bg-alt))",
          border: "hsl(var(--terminal-border))",
          green: "hsl(var(--terminal-green))",
          cyan: "hsl(var(--terminal-cyan))",
          text: "hsl(var(--terminal-text))",
          muted: "hsl(var(--terminal-muted))",
          glow: "hsl(var(--terminal-glow))",
        },
        surface: {
          primary: "hsl(var(--surface-primary))",
          secondary: "hsl(var(--surface-secondary))",
          elevated: "hsl(var(--surface-elevated))",
        },
        "card-theme": {
          bg: "hsl(var(--card-bg))",
          border: "hsl(var(--card-border))",
        },
        "inner-card": {
          bg: "hsl(var(--inner-card-bg))",
          border: "hsl(var(--inner-card-border))",
        },
        products: {
          bg: "hsl(var(--products-bg))",
          overlay: "hsl(var(--products-overlay))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "cursor-blink": {
          "0%, 50%": {
            opacity: "1",
          },
          "51%, 100%": {
            opacity: "0",
          },
        },
        "float": {
          "0%, 100%": {
            transform: "translateY(0)",
          },
          "50%": {
            transform: "translateY(-10px)",
          },
        },
        "slide-up-fade": {
          from: {
            opacity: "0",
            transform: "translateY(8px)",
          },
          to: {
            opacity: "1",
            transform: "translateY(0)",
          },
        },
      },
      animation: {
        "cursor-blink": "cursor-blink 1s infinite",
        "float": "float 6s ease-in-out infinite",
        "slide-up-fade": "slide-up-fade 0.4s ease-out",
      },
      boxShadow: {
        "chat-panel": "0 25px 50px -12px rgba(0,0,0,0.5)",
        "chat-button": "0 0 30px rgba(0,255,136,0.4)",
        "chat-button-hover": "0 0 40px rgba(0,255,136,0.6)",
      },
      backdropBlur: {
        "xl": "20px",
        "2xl": "40px",
      },
    },
  },
  plugins: [
    typography,
    // the chat floats only on screens wide and tall enough; phones get it full screen either way up
    plugin(({ addVariant }) => {
      addVariant("chat-panel", "@media (min-width: 640px) and (min-height: 500px)");
    }),
  ],
};

export default config;
