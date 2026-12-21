/**
 * @file 静态检查排除范围。
 * @author SGJ
 */
export default {
  ignores: [
    '**/node_modules/**',
    'types/icon-names.generated.d.ts',
    'dist/**',
    'docs/.vitepress/dist/**',
    'docs/.vitepress/cache/**',
    'coverage/**',
    '.npm-cache/**',
    '**/.vite/**',
  ],
}
