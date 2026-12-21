/**
 * @file 验证静态检查规则和格式化行为。
 * @author SGJ
 */
import { ESLint } from 'eslint'
import assert from 'node:assert/strict'
import test from 'node:test'
import { format, resolveConfig } from 'prettier'
void test('lint negative examples and effective rules', async () => {
  const lint = new ESLint()
  const ts = 'src/main.ts',
    vue = 'src/App.vue'
  for (const filePath of [ts, vue]) {
    const config = await lint.calculateConfigForFile(filePath)
    assert.equal(config.rules['@typescript-eslint/no-floating-promises'][0], 2)
    assert.equal(config.rules['no-unused-vars'][0], 0)
    if (filePath === vue) {
      assert.equal(config.languageOptions.parser.meta.name, 'vue-eslint-parser')
    }
  }
  const results = await Promise.all([
    lint.lintText('const unused:any=1; Promise.resolve(1)', { filePath: ts }),
    lint.lintText(
      '<script setup lang="ts">const props=defineProps<{n:number}>();props.n=1</script><template><div v-for="i in 3">{{i}}</div></template>',
      { filePath: vue },
    ),
  ])
  const ids = results.flat().flatMap((r) => r.messages.map((m) => m.ruleId))
  for (const name of [
    '@typescript-eslint/no-explicit-any',
    '@typescript-eslint/no-unused-vars',
    '@typescript-eslint/no-floating-promises',
    'vue/no-mutating-props',
    'vue/require-v-for-key',
  ]) {
    assert.ok(ids.includes(name), ids.join(','))
  }
})
void test('import groups, side effects and formatting', async () => {
  const lint = new ESLint({ fix: true, overrideConfigFile: 'configs/eslint/fast.js' })
  const code = `import type {Ref} from 'vue'
import z from './z'
import '@/z.css'
import '@/a.css'
import a from '@/a'
import b from 'dayjs'
import {ref} from 'vue'
export {a,b,ref,z}
export type {Ref}`
  const [result] = await lint.lintText(code, { filePath: 'src/main.ts' })
  const out = result?.output ?? ''
  let last = -1
  for (const term of ['z.css', 'a.css', '{ ref }', 'dayjs', "@/a'", './z', 'import type']) {
    const i = out.replace('{ref}', '{ ref }').indexOf(term)
    assert.ok(i > last, out)
    last = i
  }
  const settings = await resolveConfig('src/App.vue')
  const formatted = await format(
    '<template><button title="sample long attribute for a button" class="text-primary flex p-4" aria-label="name">ok</button></template>',
    { ...settings, parser: 'vue' },
  )
  assert.match(formatted, /flex p-4 text-primary/)
  assert.match(formatted, /\n +aria-label/)
})
