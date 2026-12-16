/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        theme: {
          app: 'var(--bg-app, #09090b)',
          surface: 'var(--bg-surface, #18181b)',
          surface2: 'var(--bg-surface-2, #27272a)',
          muted: 'var(--bg-muted, #27272a)',
          border: 'var(--border-color, #27272a)',
          text: 'var(--text-main, #f4f4f5)',
          'text-muted': 'var(--text-muted, #a1a1aa)',
          accent: 'var(--accent-color, #3b82f6)',
          'accent-hover': 'var(--accent-hover, #2563eb)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
