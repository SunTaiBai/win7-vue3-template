/**
 * @file 代码格式与 Tailwind 类名排序约定。
 * @author SGJ
 */
export default {
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
  semi: false,
  singleQuote: true,
  jsxSingleQuote: false,
  trailingComma: 'all',
  bracketSpacing: true,
  bracketSameLine: false,
  arrowParens: 'always',
  endOfLine: 'lf',
  vueIndentScriptAndStyle: false,
  singleAttributePerLine: true,
  overrides: [{ files: '*.vue', options: { htmlWhitespaceSensitivity: 'ignore' } }],
  tailwindFunctions: ['cn', 'clsx'],
  plugins: ['prettier-plugin-tailwindcss'],
}
