/**
 * @file 汇总项目静态检查规则。
 * @author SGJ
 */
import js from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import vue from 'eslint-plugin-vue'

import ignore from './ignore.js'
import imports from './imports.js'
import { environments, general } from './js.js'
import { recommended, typed } from './ts.js'
import rules from './vue.js'
/** 按应用顺序拼接规则，full 控制是否启用需要类型信息的检查。 */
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
