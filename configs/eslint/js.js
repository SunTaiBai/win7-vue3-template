/**
 * @file JavaScript 运行环境与通用检查规则。
 * @author SGJ
 */
import globals from 'globals'
/** 按文件使用场景声明可用的全局变量。 */
export const environments = [
  { files: ['src/**/*.{ts,vue,js}'], languageOptions: { globals: globals.browser } },
  {
    files: ['*.{js,cjs,mjs,ts}', 'configs/**/*.js', 'tests/**/*.ts', 'build/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
]
/** 各类脚本共用的基础规则。 */
export const general = {
  rules: {
    'no-debugger': 'error',
    'no-var': 'error',
    'prefer-const': 'error',
    eqeqeq: 'error',
    'no-unreachable': 'error',
    'no-useless-return': 'error',
    'object-shorthand': 'error',
    curly: 'error',
    radix: 'error',
    'no-constant-condition': ['error', { checkLoops: false }],
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'no-else-return': 'warn',
    'prefer-template': 'warn',
    'no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
  },
}
