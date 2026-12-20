import type { Config } from 'tailwindcss'
export default {
  darkMode: 'class',
  corePlugins: { preflight: false },
  content: [
    './index.html',
    './src/**/*.{vue,ts,tsx,js,jsx}',
    '!./src/{layouts,layout-presets}/**/*',
    '!./src/views/layout-demo/**/*',
  ],
  theme: {
    extend: {
      colors: Object.fromEntries(
        'primary primary-hover primary-pressed on-primary accent on-hover on-pressed hover selected background surface elevated default foreground secondary disabled success warning error info'
          .split(' ')
          .map((key) => [key, `rgb(var(--color-${key}) / <alpha-value>)`]),
      ),
      borderRadius: { control: 'var(--radius)' },
      fontSize: { body: 'var(--font-size)' },
    },
  },
} satisfies Config
