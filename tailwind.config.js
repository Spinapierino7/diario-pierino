/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        paper: 'var(--bg-paper)',
        surface: 'var(--bg-surface)',
        'surface-2': 'var(--bg-surface-2)',
        ink: 'var(--text-ink)',
        muted: 'var(--text-muted)',
        borderc: 'var(--border-color)',
        accent: 'var(--accent)',
        'accent-soft': 'var(--accent-soft)',
        sage: 'var(--sage)',
        'sage-soft': 'var(--sage-soft)',
        danger: 'var(--danger)',
        'danger-soft': 'var(--danger-soft)',
        gold: 'var(--gold)',
        skyarg: 'var(--sky-arg)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        paper: '0 2px 10px rgba(42, 30, 22, 0.06), 0 1px 2px rgba(42, 30, 22, 0.04)',
        'paper-lg': '0 10px 30px rgba(42, 30, 22, 0.10), 0 2px 6px rgba(42, 30, 22, 0.05)',
        dark: '0 6px 24px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
};
