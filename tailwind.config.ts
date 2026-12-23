import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: 'rgb(var(--c-navy) / <alpha-value>)',
        royal: 'rgb(var(--c-royal) / <alpha-value>)',
        electric: 'rgb(var(--c-electric) / <alpha-value>)',
        cyan: 'rgb(var(--c-cyan) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        mist: 'rgb(var(--c-mist) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
      },
      fontFamily: { sans: ['var(--font-sans)', 'system-ui', 'sans-serif'] },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
};
export default config;
