const { hairlineWidth } = require('nativewind/theme');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        // Palette. Values live as RGB channels in CSS variables in src/global.css (light and dark), so classes switch with the scheme and support opacity (e.g. /25).
        'bg-300': 'rgb(var(--bg-300) / <alpha-value>)',
        'bg-400': 'rgb(var(--bg-400) / <alpha-value>)',
        'bg-500': 'rgb(var(--bg-500) / <alpha-value>)',
        'fg-200': 'rgb(var(--fg-200) / <alpha-value>)',
        'fg-300': 'rgb(var(--fg-300) / <alpha-value>)',
        'fg-400': 'rgb(var(--fg-400) / <alpha-value>)',
        'fg-500': 'rgb(var(--fg-500) / <alpha-value>)',
        'primary-300': 'rgb(var(--primary-300) / <alpha-value>)',
        'primary-400': 'rgb(var(--primary-400) / <alpha-value>)',
        'primary-500': 'rgb(var(--primary-500) / <alpha-value>)',
        'secondary-300': 'rgb(var(--secondary-300) / <alpha-value>)',
        'secondary-400': 'rgb(var(--secondary-400) / <alpha-value>)',
        'secondary-500': 'rgb(var(--secondary-500) / <alpha-value>)',
        'tertiary-300': 'rgb(var(--tertiary-300) / <alpha-value>)',
        'tertiary-400': 'rgb(var(--tertiary-400) / <alpha-value>)',
        'tertiary-500': 'rgb(var(--tertiary-500) / <alpha-value>)',
        // Hours screen.
        'hours-accent': 'rgb(var(--hours-accent) / <alpha-value>)',
        'hours-ink': 'rgb(var(--hours-ink) / <alpha-value>)',
        'hours-text': 'rgb(var(--hours-text) / <alpha-value>)',
        'hours-muted': 'rgb(var(--hours-muted) / <alpha-value>)',
        'hours-cell': 'rgb(var(--hours-cell) / <alpha-value>)',
        'hours-locked': 'rgb(var(--hours-locked) / <alpha-value>)',
        'hours-surface': 'rgb(var(--hours-surface) / <alpha-value>)',
        'hours-line': 'rgb(var(--hours-line) / <alpha-value>)',
        // Climbing screens.
        'neon-page': 'rgb(var(--neon-page) / <alpha-value>)',
        'neon-panel': 'rgb(var(--neon-panel) / <alpha-value>)',
        'neon-control': 'rgb(var(--neon-control) / <alpha-value>)',
        'neon-option': 'rgb(var(--neon-option) / <alpha-value>)',
        'neon-sheet': 'rgb(var(--neon-sheet) / <alpha-value>)',
        'neon-text': 'rgb(var(--neon-text) / <alpha-value>)',
        'neon-muted': 'rgb(var(--neon-muted) / <alpha-value>)',
        'neon-accent': 'rgb(var(--neon-accent) / <alpha-value>)',
        'neon-line': 'rgb(var(--neon-line) / <alpha-value>)',
        'neon-empty': 'rgb(var(--neon-empty) / <alpha-value>)',
        'neon-track': 'rgb(var(--neon-track) / <alpha-value>)',
        'neon-edge': 'rgb(var(--neon-edge) / <alpha-value>)',
        'neon-disabled': 'rgb(var(--neon-disabled) / <alpha-value>)',
        'neon-danger': 'rgb(var(--neon-danger) / <alpha-value>)',
        'neon-band': 'rgb(var(--neon-band) / <alpha-value>)',
        'neon-picked': 'rgb(var(--neon-picked) / <alpha-value>)',
      },
      // One family per weight, because Android does not pick the weight of a custom font itself.
      fontFamily: {
        'neon-medium': ['Rajdhani-Medium'],
        'neon-semibold': ['Rajdhani-SemiBold'],
        'neon-bold': ['Rajdhani-Bold'],
        'neon-title': ['Orbitron-Bold'],
        'neon-mono': ['ShareTechMono-Regular'],
      },
      borderRadius: {
        sharp: '2px',
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      borderWidth: {
        hairline: hairlineWidth(),
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  future: {
    hoverOnlyWhenSupported: true,
  },
  plugins: [require('tailwindcss-animate')],
};
