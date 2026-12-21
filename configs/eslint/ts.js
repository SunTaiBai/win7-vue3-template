/**
 * @file TypeScript 文件匹配和类型检查规则。
 * @author SGJ
 */
import ts from 'typescript-eslint'
/** 需要 TypeScript 解析器处理的文件范围。 */
export const files = ['**/*.ts', '**/*.vue']
/** 将推荐规则限定在上述文件范围内。 */
export const recommended = ts.configs.recommended.map((item) => ({ ...item, files }))
/** 完整检查启用项目类型服务，快速检查保留语法级规则。 */
export function typed(full) {
  return {
    files,
    languageOptions: {
      parserOptions: full ? { projectService: true, extraFileExtensions: ['.vue'] } : {},
    },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'separate-type-imports' },
      ],
      '@typescript-eslint/no-non-null-assertion': 'warn',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-empty-object-type': 'error',
      '@typescript-eslint/prefer-as-const': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      ...(full
        ? {
            '@typescript-eslint/consistent-type-exports': 'error',
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/no-misused-promises': 'error',
            '@typescript-eslint/await-thenable': 'error',
            '@typescript-eslint/no-unnecessary-type-assertion': 'error',
          }
        : {}),
    },
  }
}
