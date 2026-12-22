/**
 * @file 验证项目配置分支、授权和主题隔离。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { readTextFile } from '@/core/utils/readTextFile'
import { resolveLayout } from '@/layouts/config/modes'
import { displayConfig } from '@/layouts/preferences/access'
import { readBackup } from '@/layouts/preferences/editor/backup'
import { layoutFile, snapshot } from '@/layouts/preferences/editor/transfer'
import { brand, dimensions, menu, visibility } from '@/layouts/preferences/fields/definitions'
import { controls, visibleStyle } from '@/layouts/preferences/fields/sections'
import { defineLayout, modeConfig, modeTheme } from '@/layouts/project'
import { resolveStyle } from '@/layouts/styles/resolve'

const project = defineLayout({
  mode: 'mixed',
  common: { brand: { title: '园区' }, content: { keepAlive: true } },
  modes: {
    mixed: {
      header: { placement: 'full' },
      sidebar: { detached: true },
      appearance: { preset: 'brand' },
    },
    horizontal: { brand: { title: '车间' } },
    industrial: { navigation: { gap: -24 } },
  },
  preferences: { allow: ['mode', 'sidebar.width'], modes: ['mixed', 'horizontal', 'industrial'] },
})
void test('切换模式时重新合并共同值，不继承其他布局的结构、外观或越权草稿', () => {
  const base = modeConfig(project)
  const other = displayConfig(
    base,
    { mode: 'horizontal', configs: { horizontal: { brand: { title: '非法修改' } } } },
    project.preferences,
    project,
  )
  assert.equal(other.brand?.title, '车间')
  assert.equal(other.content?.keepAlive, true)
  assert.equal(other.header?.placement, undefined)
  assert.equal(other.appearance, undefined)
  assert.equal(modeConfig(project, 'screen').brand, undefined)
  const industrial = displayConfig(base, { mode: 'industrial', configs: {} }, true, project)
  assert.equal(industrial.navigation?.gap, -24)
  assert.deepEqual(industrial.header?.background, [{ image: 'industrial/nav-steel.png' }])
  assert.deepEqual(modeTheme('industrial', project), { preset: 'industrial', mode: 'dark' })
  assert.equal(modeTheme('industrial', { modes: { industrial: { theme: false } } }), false)
  assert.equal(modeTheme('mixed', project), false)
  assert.equal(base.brand?.title, '园区')
})

// @ts-expect-error 顶部导航没有侧栏
defineLayout({ modes: { horizontal: { sidebar: { width: 300 } } } })
// @ts-expect-error 工业布局不暴露普通外观
defineLayout({ modes: { industrial: { appearance: { preset: 'brand' } } } })
// @ts-expect-error 全屏模式不渲染菜单
defineLayout({ modes: { screen: { appearance: { menu: { radius: 4 } } } } })
void test('精简和展开快照都能还原工业布局，保留零值、关停、空图层和主题引用', () => {
  const project = defineLayout({
    mode: 'industrial',
    modes: {
      sidebar: {
        appearance: {
          menu: { radius: 0, active: { background: 'primary/19' } },
          dark: { header: { background: 'var(--brand)' } },
        },
      },
      industrial: {
        navigation: { gap: 0 },
        brand: { background: [] },
        header: { enabled: false },
        theme: false,
      },
    },
  })
  for (const full of [true, false]) {
    const output = snapshot(project, undefined, full)
    const source = layoutFile(output)
    assert.match(source, /defineLayout\(/)
    assert.match(source, /primary\/19/)
    assert.match(source, /var\(--brand\)/)
    assert.doesNotMatch(source, /--color-primary/)
    assert.equal(output.modes?.industrial?.theme, false)
    assert.equal(output.modes?.industrial?.header?.enabled, false)
    assert.equal(output.modes?.industrial?.navigation?.gap, 0)
    assert.deepEqual(output.modes?.industrial?.brand?.background, [])
    const backup = readBackup(JSON.stringify(output), ['industrial', 'sidebar'], {
      mode: 'sidebar',
      configs: {},
    })
    assert.deepEqual(backup.configs.industrial, resolveLayout(modeConfig(project)))
    assert.deepEqual(backup.configs.sidebar, resolveLayout(modeConfig(project, 'sidebar')))
  }
  assert.equal(snapshot(project, undefined, false, true).modes?.sidebar, undefined)
  assert.deepEqual(snapshot({ mode: 'industrial' }), { mode: 'industrial', preferences: false })
})
void test('没有 Blob.text 的内核也能读取含中文标题的布局备份', async () => {
  const file = new Blob([JSON.stringify({ mode: 'sidebar', brand: { title: '调度中心' } })])
  Object.defineProperty(file, 'text', { value: undefined })
  const draft = readBackup(await readTextFile(file), ['sidebar'], { mode: 'sidebar', configs: {} })
  assert.equal(draft.configs.sidebar?.brand?.title, '调度中心')
})
void test('一份 JSON 可以跨模式恢复，不写入授权或非开放的布局', () => {
  const changed = resolveLayout({ ...modeConfig(project), sidebar: { detached: true, width: 280 } })
  const output = snapshot(project, { mode: 'mixed', configs: { mixed: changed } })
  assert.equal(output.modes?.mixed?.sidebar?.width, 280)
  assert.equal(output.modes?.mixed?.brand?.title, undefined)
  assert.equal(output.modes?.horizontal?.brand?.title, '车间')
  const restored = readBackup(JSON.stringify({ ...output, preferences: true }), ['mixed'], {
    mode: 'mixed',
    configs: {},
  })
  assert.equal(restored.configs.horizontal, undefined)
  assert.equal(restored.configs.mixed?.sidebar?.width, 280)
  assert.equal('preferences' in restored, false)
  assert.throws(() => readBackup(JSON.stringify(output), ['industrial'], restored))
})
void test('通栏的标题位置相对通栏默认值精简，保留显式选择的侧栏顶部', () => {
  const project = defineLayout({
    mode: 'mixed',
    modes: { mixed: { header: { placement: 'full' }, brand: { position: 'sidebar' } } },
  })
  const result = snapshot(project)
  assert.equal(result.modes?.mixed?.brand?.position, 'sidebar')
  assert.equal(resolveLayout(modeConfig(result)).brand?.position, 'sidebar')
  assert.equal(
    snapshot({ mode: 'mixed', modes: { mixed: { header: { placement: 'full' } } } }).modes?.mixed
      ?.brand,
    undefined,
  )
})
void test('隐藏区域同步隐藏其尺寸和样式选项，仍保留重新启用入口', () => {
  const config = resolveLayout({
    mode: 'sidebar',
    sidebar: { enabled: false },
    brand: { enabled: false },
    tabbar: { enabled: false },
  })
  const { visible } = controls(config, [], resolveStyle(config), () => true)
  const fields = [...visibility, ...dimensions, ...menu, ...brand].filter(visible)
  const keys = fields.map((f) => f.key)
  for (const key of ['sidebar.enabled', 'brand.enabled', 'tabbar.enabled'])
    assert.ok(keys.includes(key))
  for (const key of [
    'sidebar.width',
    'sidebar.collapsed',
    'tabbar.height',
    'menu.item.height',
    'brand.height',
    'header.placement',
  ])
    assert.ok(!keys.includes(key))
  assert.equal(dimensions.find((f) => f.key === 'sidebar.width')?.unit, 'px')
  assert.equal(dimensions.find((f) => f.key === 'content.maxCache')?.unit, undefined)
})

void test('抽屉按方向显示菜单组和标题序号，字段文档完整列出每个配置路径一次', () => {
  const menus = ['设备', '运维', '报表'].map((title) => ({ key: title, title }))
  const config = resolveLayout({ mode: 'horizontal', brand: { position: 1 } })
  const fields = controls(config, menus, resolveStyle(config), () => true)
  const collect = (groups: ReturnType<typeof fields.sections>) =>
    Object.values(groups).flatMap((items) => items.flatMap((g) => g.fields))
  const all = collect(fields.sections()).map((f) => f.key)
  const left = collect(fields.sections({ side: 'left' }))
  const right = collect(fields.sections({ side: 'right' }))
  assert.deepEqual(left.filter((f) => f.key === 'brand.position').map(fields.display), ['index', 1])
  assert.equal(new Set(all).size, all.length)
  assert.deepEqual(new Set([...left, ...right].map((f) => f.key)), new Set(all))
  assert.ok(left.some((f) => f.key === 'navigation.left.align'))
  assert.ok(!left.some((f) => f.key === 'navigation.right.align'))
  assert.ok(right.some((f) => f.key === 'navigation.right.align'))

  const mixed = resolveLayout({ mode: 'mixed', header: { placement: 'full' } })
  const mixedFields = controls(mixed, menus, resolveStyle(mixed), () => true)
  const position = collect(mixedFields.sections()).find((f) => f.key === 'brand.position')
  assert.deepEqual(position?.choices, { start: '顶栏左侧', sidebar: '侧栏顶部' })
})

void test('抽屉和字段文档共用模式、授权及图片轮廓条件', () => {
  const menus = [{ key: 'a', title: '运维' }]
  function keys(mode: 'industrial' | 'mixed' | 'horizontal' | 'screen') {
    const config = resolveLayout({ mode })
    const { visible } = controls(
      config,
      menus,
      resolveStyle(config),
      (key) => key !== 'tabbar.enabled',
    )
    return [...visibility, ...menu].filter(visible).map((f) => f.key)
  }
  assert.ok(keys('mixed').includes('sidebar.detached'))
  assert.ok(!keys('mixed').includes('tabbar.enabled'))
  assert.ok(!keys('industrial').includes('menu.item.shape'))
  assert.ok(!keys('horizontal').includes('sidebar.enabled'))
  assert.deepEqual(keys('screen'), ['content.keepAlive'])
  const field = {
    key: 'appearance.sidebar.shadowSize',
    kind: 'select',
    label: '投影',
    help: '',
  } as const
  assert.equal(visibleStyle(field, resolveStyle({})), false)
  assert.equal(visibleStyle(field, resolveStyle({ sidebar: { detached: true } })), true)
})
