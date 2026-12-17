export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  prefix: 'tw-',
  darkMode: ['selector', '[data-theme="dark"]'],
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        surface: 'var(--paper)',
        ground: 'var(--bg)',
        text: 'var(--ink)',
        muted: 'var(--dim)',
        edge: 'var(--line)',
        raised: 'var(--lift)',
        brand: 'var(--accent)',
        highlight: 'var(--warm)',
        tint: 'var(--active)',
      },
      keyframes: {
        enter: {
          from: { opacity: 0, transform: 'translateY(8px)' },
          to: { opacity: 1, transform: 'none' },
        },
        slide: { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
        draw: { from: { strokeDashoffset: 1 }, to: { strokeDashoffset: 0 } },
      },
      animation: {
        enter: 'enter .32s cubic-bezier(.16,1,.3,1) both',
        slide: 'slide .26s cubic-bezier(.16,1,.3,1)',
        draw: 'draw .5s ease-out both',
      },
    },
  },
}
