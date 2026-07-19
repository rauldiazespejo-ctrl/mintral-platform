/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Manrope Variable"', 'system-ui', 'sans-serif'],
        display: ['"Barlow Condensed"', '"Arial Narrow"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        popover: { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        success: { DEFAULT: "#3f8c87", bg: "rgba(63, 140, 135, 0.14)" },
        warning: { DEFAULT: "#e3a83b", bg: "rgba(227, 168, 59, 0.14)" },
        error: { DEFAULT: "#d9675f", bg: "rgba(217, 103, 95, 0.14)" },
        info: { DEFAULT: "#4d91b3", bg: "rgba(77, 145, 179, 0.14)" },
        chart: {
          amber: "#c8753d",
          emerald: "#3f8c87",
          blue: "#4d91b3",
          red: "#d9675f",
        },
      },
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 2px)", sm: "calc(var(--radius) - 4px)" },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      fontSize: {
        display: ['clamp(2rem, 4vw, 3.5rem)', { lineHeight: '0.95', letterSpacing: '-0.02em', fontWeight: '700' }],
        h2: ['1.15rem', { lineHeight: '1.3', fontWeight: '650' }],
        body: ['0.875rem', { lineHeight: '1.6' }],
        'body-sm': ['0.8125rem', { lineHeight: '1.5' }],
        caption: ['0.72rem', { lineHeight: '1.45' }],
        overline: ['0.68rem', { lineHeight: '1.2', letterSpacing: '0.14em', fontWeight: '700' }],
        'mono-lg': ['1.35rem', { lineHeight: '1.2', fontWeight: '500' }],
      },
    },
  },
  plugins: [],
}
