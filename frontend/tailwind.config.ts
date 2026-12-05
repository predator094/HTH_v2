import type { Config } from 'tailwindcss'

/**
 * Myobu design tokens.
 * Theme-dependent colours (ink, soft, parch, line, …) are CSS variables set per
 * time-of-day in app/globals.css; fixed brand accents live here.
 */
const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      screens: { short: { raw: '(min-width: 640px) and (max-height: 760px)' } },
      colors: {
        ink:    'var(--ink)',
        soft:   'var(--soft)',
        parch:  'var(--parch)',
        line:   'var(--line)',
        danger: 'var(--danger)',
        'ember-ink': 'var(--ember-ink)',
        'moss-ink':  'var(--moss-ink)',
        // 500/600 are darkened from the original #d98f54/#b96f4c so white button text passes AA
        ember: { 300: '#e3a86b', 400: '#d98f54', 500: '#b5643b', 600: '#9a5234' },
        moss:  { 400: '#7a8b5a', 500: '#6c7d4d', 600: '#53653c' },
        gold:  { 300: '#e9c877', 400: '#caa86a' },
        dusk:  { 500: '#5b6b8c', 600: '#4a5980' },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Fredoka', 'system-ui', 'sans-serif'],
        body:    ['var(--font-body)', 'Nunito', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '26px',
      },
      boxShadow: {
        card:  '0 18px 50px -18px rgba(74,65,51,.32), 0 2px 0 rgba(255,255,255,.6) inset',
        chip:  '0 5px 16px -10px rgba(74,65,51,.5)',
        tab:   '0 2px 7px -2px rgba(74,65,51,.25)',
        ember: '0 10px 22px -8px rgba(168,91,59,.6)',
        moss:  '0 8px 18px -6px rgba(83,101,60,.5)',
        danger:'0 6px 16px -5px rgba(160,58,58,.45)',
      },
      keyframes: {
        viewin: { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        viewin: 'viewin .4s ease both',
      },
    },
  },
  plugins: [],
}
export default config
