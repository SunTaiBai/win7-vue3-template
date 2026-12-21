/**
 * @file 校验离线图标索引和自定义素材约束。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'vite'

import { checkedSvg, iconFiles, iconLibrary } from '../build/iconLibrary'
import { iconFile, iconSetOf } from '../src/components/icons/names'
import { createIconIndex, searchIcons } from '../src/components/icons/search'

void test('离线索引覆盖全部图库，每个名称都能找到本地 SVG', () => {
  const files = iconFiles()
  for (const name of ['layers', 'desktop', 'open', 'sunny', 'list', 'construct']) {
    assert.ok(files.has(`ion/${name}-outline.svg`))
  }
  const index = JSON.parse(files.get('index.json') ?? '[]') as string[]
  const counts: Record<string, number> = {}
  for (const name of index) {
    const prefix = iconSetOf(name)
    assert.ok(prefix, name)
    if (prefix !== 'custom') {
      counts[prefix] = (counts[prefix] ?? 0) + 1
    }
    const svg = files.get(iconFile(name))
    assert.ok(svg && svg.startsWith('<svg ') && svg.endsWith('</svg>'), name)
    assert.doesNotMatch(svg, /<script|<foreignObject|href\s*=|url\((?!#)/i)
  }
  assert.deepEqual(counts, {
    fluent: 10070,
    ionicons4: 696,
    ionicons5: 1332,
    ion: 1356,
    antd: 789,
    fa: 1609,
    material: 10555,
    tabler: 1518,
    carbon: 1898,
    lucide: 2199,
    base: 6,
  })
  assert.equal(new Set(index).size, index.length)
  assert.equal(iconFiles(new Set()).size, 0)
  assert.throws(() => iconFiles(new Set(['custom:../evil'])))
  assert.throws(() => iconFiles(new Set(['unknown:settings'])))
  assert.throws(() => iconFiles(new Set(['ion:missing-icon'])))
})
void test('离线搜索兼容中文、组合关键词、卡片标题与完整图标名', () => {
  const entries = createIconIndex([
    'tabler:settings',
    'lucide:house',
    'carbon:cognitive',
    'material:alarm-add-outlined',
    'ion:settings-outline',
    'material:admin-panel-settings-filled',
    'ion:home-outline',
  ])
  const find = (query: string) => searchIcons(entries, query).map((icon) => icon.name)
  assert.deepEqual(find('设置'), [
    'tabler:settings',
    'ion:settings-outline',
    'material:admin-panel-settings-filled',
  ])
  assert.deepEqual(find('首页'), ['lucide:house', 'ion:home-outline'])
  assert.deepEqual(find('闹钟 添加'), ['material:alarm-add-outlined'])
  assert.deepEqual(find('AlarmAddOutlined'), ['material:alarm-add-outlined'])
  assert.deepEqual(find('tabler:settings'), ['tabler:settings'])
  assert.deepEqual(find('未知名称'), [])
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
  ]) {
    assert.throws(() => checkedSvg(sample.replace('</svg>', `${value}</svg>`)))
  }
})

async function buildIcons(code: string, extra = '') {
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
          return id === 'mock-icons' ? code : null
        },
      },
      iconLibrary(extra),
    ],
    build: { write: false, rollupOptions: { input: 'mock-icons' } },
  })
  if (!('output' in result)) {
    throw new Error('预期单次构建')
  }
  return result.output.filter((v) => v.fileName.startsWith('icon-library/'))
}

void test('生产仅输出保留的字面量、后台清单、对应许可和精简索引', async () => {
  const assets = await buildIcons(
    `const unused = 'fluent:album-20-filled'
    window.icons = ["ion:layers-outline", 'tabler:settings', 'ion:layers-outline']
    if (import.meta.env.DEV) window.demo = 'material:alarm-add-outlined'`,
    ' lucide:settings,ion:layers-outline ',
  )
  assert.deepEqual(assets.map((v) => v.fileName).sort(), [
    'icon-library/LICENSE-ionicons.txt',
    'icon-library/LICENSE-lucide.txt',
    'icon-library/LICENSE-tabler.txt',
    'icon-library/index.json',
    'icon-library/ion/layers-outline.svg',
    'icon-library/lucide/settings.svg',
    'icon-library/tabler/settings.svg',
  ])
  const index = assets.find((v) => v.fileName.endsWith('index.json'))
  assert.ok(index?.type === 'asset')
  assert.equal(
    index.source,
    JSON.stringify(['ion:layers-outline', 'lucide:settings', 'tabler:settings']),
  )
})

void test('没有静态引用就没有生产图库，错误清单终止构建', async () => {
  assert.deepEqual(await buildIcons("window.name = 'ion:' + window.id"), [])
  await assert.rejects(buildIcons('window.name = 1', 'tabler:no-such-icon'), /找不到离线图标/)
})
