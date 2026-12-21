/**
 * @file 校验离线图标索引和自定义素材约束。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'vite'

import { checkedSvg, iconFiles, iconLibrary } from '../build/iconLibrary'

void test('离线图标库包含完整的菜单示例与许可', () => {
  const files = iconFiles()
  for (const name of ['layers', 'desktop', 'open', 'sunny', 'list', 'construct'])
    assert.ok(files.has(`ion/${name}-outline.svg`))
  assert.ok(files.has('LICENSE-ionicons.txt'))
  assert.ok(files.size > 1300)
  assert.throws(() => iconFiles(new Set(['ion:missing-icon'])))
})
void test('自定义图标仅允许几何元素和安全属性', () => {
  const sample =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12"><path d="M0 0L2 2"/></svg>'
  assert.equal(checkedSvg(sample), sample)
  for (const value of [
    '<script/>',
    '<path onclick="run()"/>',
    '<path fill="url(foo)"/>',
    '<image/>',
    '<style/>',
  ])
    assert.throws(() => checkedSvg(sample.replace('</svg>', `${value}</svg>`)))
})
void test('生产构建仅输出引用的图标和后台清单', async () => {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [
      {
        name: 'mock-entry',
        resolveId(id) {
          return id === 'mock-icons' ? id : null
        },
        load(id) {
          return id === 'mock-icons' ? 'window.icon = "ion:layers-outline"' : null
        },
      },
      iconLibrary('ion:open-outline'),
    ],
    build: { write: false, rollupOptions: { input: 'mock-icons' } },
  })
  if (!('output' in result)) throw new Error('预期单次构建')
  const svg = result.output.map((v) => v.fileName).filter((v) => v.endsWith('.svg'))
  assert.deepEqual(svg.sort(), [
    'icon-library/ion/layers-outline.svg',
    'icon-library/ion/open-outline.svg',
  ])
})
