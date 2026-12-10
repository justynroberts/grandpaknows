import type { Config } from 'tailwindcss'
import animate from 'tailwindcss-animate'

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Golos Text Variable', 'system-ui', 'sans-serif'],
        serif: ['Literata Variable', 'Georgia', 'serif'],
        mono: ['Azeret Mono Variable', 'ui-monospace', 'monospace'],
      },
      colors: {
        border: 'hsl(var(--border) / calc(var(--border-a, 1) * <alpha-value>))',
        input: 'hsl(var(--input) / calc(var(--input-a, 1) * <alpha-value>))',
        ring: 'hsl(var(--ring) / <alpha-value>)',
        background: 'hsl(var(--background) / calc(var(--background-a, 1) * <alpha-value>))',
        foreground: 'hsl(var(--foreground) / <alpha-value>)',
        primary: {
          DEFAULT: 'hsl(var(--primary) / <alpha-value>)',
          foreground: 'hsl(var(--primary-foreground) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary) / calc(var(--secondary-a, 1) * <alpha-value>))',
          foreground: 'hsl(var(--secondary-foreground) / <alpha-value>)',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive) / <alpha-value>)',
          foreground: 'hsl(var(--destructive-foreground) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted) / calc(var(--muted-a, 1) * <alpha-value>))',
          foreground: 'hsl(var(--muted-foreground) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent) / calc(var(--accent-a, 1) * <alpha-value>))',
          foreground: 'hsl(var(--accent-foreground) / <alpha-value>)',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover) / calc(var(--popover-a, 1) * <alpha-value>))',
          foreground: 'hsl(var(--popover-foreground) / <alpha-value>)',
        },
        card: {
          DEFAULT: 'hsl(var(--card) / calc(var(--card-a, 1) * <alpha-value>))',
          foreground: 'hsl(var(--card-foreground) / <alpha-value>)',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [animate],
}

export default config
