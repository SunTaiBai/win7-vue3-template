/**
 * @file 将主题变量映射到 Tailwind 工具类。
 * @author SGJ
 */
import type { Config } from 'tailwindcss'
export default {
  darkMode: 'class',
  corePlugins: { preflight: false },
  /** 排除可选布局及其演示页面，避免引入无关工具类。 */
  content: [
    './index.html',
    './src/**/*.{vue,ts,tsx,js,jsx}',
    '!./src/{layouts,layout-presets}/**/*',
    '!./src/views/layout-demo/**/*',
  ],
  theme: {
    extend: {
      /** 从语义颜色名生成支持透明度修饰符的 CSS 变量引用。 */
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
