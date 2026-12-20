import js from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import vue from 'eslint-plugin-vue'

import ignore from './ignore.js'
import imports from './imports.js'
import { environments, general } from './js.js'
import { recommended, typed } from './ts.js'
import rules from './vue.js'
export function config(full) {
  return [
    ignore,
    js.configs.recommended,
    ...recommended,
    ...vue.configs['flat/recommended'],
    ...environments,
    general,
    typed(full),
    ...rules,
    imports,
    prettier,
  ]
}
