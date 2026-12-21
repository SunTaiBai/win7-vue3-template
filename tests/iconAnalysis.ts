/**
 * @file 图标源码位置、动态引用与构建清单回归检查。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { scanIconSource } from '../build/iconReferences'
import { iconDeclarations } from '../build/iconTypes'

void test('类型按库生成，包含自定义图标且不依赖资源排列顺序', () => {
  const names = ['custom:pump', 'ion:home', 'tabler:settings']
  const code = iconDeclarations(names)
  assert.equal(iconDeclarations(names.reverse()), code)
  assert.match(code, /custom:\s+\| 'custom:pump'/)
  assert.match(code, /lucide: never/)
  assert.throws(() => iconDeclarations(['custom:../x']))
})

void test('Vue 源码追踪精确到列，跳过注释、样式与类型，保留同一行的重复引用', () => {
  const source = [
    '<script setup lang="ts">',
    '// "ion:settings"',
    'type Test = "ion:type-only"',
    'const title = "tabler:settings"',
    '</script>',
    '<template>',
    '<!-- "ion:help" -->',
    '<AppIcon name="ion:home" fallback="ion:help" />',
    "<AppIcon :name=\"ok ? 'ion:home' : 'ion:home'\" />",
    '<AppIcon :name="\'custom:\' + id" />',
    '</template>',
    '<style>p::before{content:"ion:test"}</style>',
  ].join('\r\n')
  const result = scanIconSource('src/测试 例子.vue', source)
  assert.deepEqual(
    result.references.map((item) => item.name),
    ['tabler:settings', 'ion:home', 'ion:help', 'ion:home', 'ion:home'],
  )
  for (const item of result.references) {
    const line = source.split('\r\n')[item.line - 1]
    assert.equal(line?.slice(item.column - 1, item.column - 1 + item.name.length), item.name)
    assert.ok(item.editor.endsWith(`:${item.line}:${item.column}`))
    assert.ok(item.editor.startsWith('vscode://file/'))
    assert.ok(!item.editor.includes(' '))
  }
  assert.deepEqual(
    result.dynamic.map((item) => item.line),
    [10],
  )
})

void test('模板字符串提示动态拼接，JSON 识别未知图库以便报告', () => {
  const result = scanIconSource('src/demo.ts', 'const name = `ion:${kind}`')
  assert.equal(result.dynamic.length, 1)
  assert.equal(
    scanIconSource('src/demo.json', '{"icon":"typo:settings"}').references[0]?.name,
    'typo:settings',
  )
})
