/**
 * @file Vue 单文件组件检查规则。
 * @author SGJ
 */
import ts from 'typescript-eslint'
import parser from 'vue-eslint-parser'
export default [
  {
    files: ['**/*.vue'],
    languageOptions: { parser, parserOptions: { parser: ts.parser } },
    rules: {
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
      'vue/component-name-in-template-casing': [
        'error',
        'PascalCase',
        { registeredComponentsOnly: false },
      ],
      'vue/define-macros-order': [
        'error',
        { order: ['defineOptions', 'defineProps', 'defineEmits', 'defineModel', 'defineSlots'] },
      ],
      'vue/no-v-html': 'warn',
      'vue/attributes-order': 'error',
      'vue/require-explicit-emits': 'error',
      'vue/no-mutating-props': 'error',
      'vue/no-unused-components': 'error',
      'vue/no-unused-vars': 'error',
      'vue/require-v-for-key': 'error',
      'vue/no-use-v-if-with-v-for': 'error',
      'vue/no-side-effects-in-computed-properties': 'error',
      'vue/no-async-in-computed-properties': 'error',
      'vue/multi-word-component-names': 'error',
    },
  },
  {
    files: ['src/views/**/index.vue', 'src/App.vue'],
    rules: { 'vue/multi-word-component-names': 'off' },
  },
]
