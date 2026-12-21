/**
 * @file 图标源码位置、动态引用与构建清单回归检查。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { checkOutput, productionNames } from '../build/iconBundle'
import { scanIconSource } from '../build/iconReferences'
import { iconDeclarations } from '../build/iconTypes'

void test('生产扫描跳过注释、代码样例与动态拼接，只识别完整字面量', () => {
  const names = new Set<string>()
  productionNames(
    [
      '// "ion:help"',
      'window.sample = \'<AppIcon name="ion:home" />\'',
      'window.icon = `tabler:settings`',
      'window.backup = "ion:open-outline"',
      'window.dynamic = "ion:arrow-" + window.direction',
      'window.another = `ion:arrow-${window.direction}`',
    ].join('\n'),
    names,
  )
  assert.deepEqual([...names].sort(), ['ion:open-outline', 'tabler:settings'])
})

void test('核对真实 SVG 字节和索引，拒绝遗漏、冗余和泄漏的压缩包', () => {
  const names = ['ion:home']
  const files = new Map([
    ['icon-library/ion/home.svg', '<svg/>'],
    ['icon-library/index.json', JSON.stringify(names)],
  ])
  assert.deepEqual(checkOutput(names, files), { 'ion:home': 6 })
  assert.throws(() => checkOutput(names, new Map()), /缺少图标/)
  assert.throws(() => checkOutput([], files), /未引用图标/)
  assert.throws(
    () => checkOutput([], new Map([['assets/tabler-0.13.0.json.gz', 'data']])),
    /压缩文件/,
  )
  files.set('icon-library/index.json', '[]')
  assert.throws(() => checkOutput(names, files), /索引/)
})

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

void test('独立的图库前缀提示核对清单，直接传入无效图标名仍须报错', () => {
  const result = scanIconSource(
    'src/demo.vue',
    `<script setup>const prefix = 'ion:'</script>
    <template><AppIcon :name="prefix + id" fallback="tabler:" /></template>`,
  )
  assert.deepEqual(
    result.dynamic.map((item) => item.name),
    ['ion:'],
  )
  assert.deepEqual(
    result.references.map((item) => item.name),
    ['tabler:'],
  )
})
