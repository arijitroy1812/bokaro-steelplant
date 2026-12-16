import type { Config } from 'tailwindcss';

const c = (v: string) => `rgb(var(--c-${v}) / <alpha-value>)`;
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { primary: c('primary'), royal: c('royal'), accent: c('accent'), danger: c('danger'), success: c('success'), surface: c('bg') },
      boxShadow: { card: '0 1px 2px rgb(16 24 40 / 0.06), 0 1px 3px rgb(16 24 40 / 0.08)' },
    },
  },
  plugins: [],
};
export default config;
