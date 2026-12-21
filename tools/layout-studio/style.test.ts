/**
 * @file 验证普通外观的覆盖顺序、主题变量、旧字段迁移与工业隔离。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { colorCss } from '@/core/theme/colorReference'
import { resolveLayout } from '@/layouts/modes'
import { access, displayConfig } from '@/layouts/preferences/access'
import { appearanceGroups } from '@/layouts/preferences/appearance'
import { readImport, styleFile, updateValue } from '@/layouts/preferences/editor'
import { itemStyle } from '@/layouts/styles/menu'
import { resolveStyle, styleVariables } from '@/layouts/styles/resolve'

void test('默认外观保持原始圆角和明暗高亮，工业布局跳过解析', () => {
  assert.equal(resolveStyle({}, {}, {})?.menu.radius, 8)
  assert.equal(resolveStyle({ mode: 'mixed' }, {}, {})?.topRadius, 6)
  assert.equal(resolveStyle({ mode: 'horizontal' }, {}, {})?.menu.radius, 6)
  assert.equal(resolveStyle({}, { dark: true }, {})?.menu.active.background, 'foreground/8')
  const industrial = resolveLayout({ mode: 'industrial', appearance: { preset: 'compact' } })
  assert.equal(resolveStyle(industrial, { dark: true }), undefined)
  assert.equal(industrial.navigation?.gap, -12)
  assert.equal(industrial.menu?.item?.color, '#c4e4ff')
})
void test('预设、项目、模式与实例分层覆盖，零值和 false 有效', () => {
  const style = resolveStyle(
    { mode: 'mixed', appearance: { menu: { radius: 0 }, dark: { tabs: { showIcon: false } } } },
    { dark: true },
    {
      preset: 'rounded',
      menu: { radius: 9 },
      dark: { sidebar: { background: 'elevated' } },
      modes: { mixed: { menu: { gap: 5 } } },
    },
  )
  assert.equal(style?.menu.radius, 0)
  assert.equal(style?.topRadius, 0)
  assert.equal(style?.menu.gap, 5)
  assert.equal(style?.tabs.showIcon, false)
  assert.equal(style?.tabs.style, 'card')
  assert.equal(style?.sidebar.background, 'elevated')
  assert.equal(resolveStyle({}, {}, {})?.menu.gap, 2)
})
void test('颜色保留主题引用，拒绝无效透明度、外部图片和未知字段', () => {
  assert.equal(colorCss('primary/0'), 'rgb(var(--color-primary) / 0%)')
  assert.equal(colorCss('on-primary'), 'rgb(var(--color-on-primary) / 100%)')
  assert.equal(colorCss('var(--brand)'), 'var(--brand)')
  assert.equal(colorCss('primary/101'), undefined)
  const style = resolveStyle(
    { appearance: JSON.parse('{"menu":{"active":{"color":"url(x)"},"bad":1}}') },
    {},
    {},
  )
  assert.equal(style?.menu.active.color, 'accent')
  const vars = styleVariables(style)
  assert.equal(
    vars?.['--_jsj-menu-active-background'],
    'var(--jsj-menu-active-background, rgb(var(--color-primary) / 15%))',
  )
  assert.equal(vars?.['--_jsj-menu-bad'], undefined)
})
void test('旧菜单字段迁移只发生在副本，新旧权限与工业背景隔离', () => {
  const old = { navigation: { gap: 5 }, menu: { item: { color: '#ABCDEF', fontSize: 17 } } }
  const current = resolveLayout(old)
  assert.equal(current.appearance?.menu?.normal?.color, '#ABCDEF')
  assert.equal(current.appearance?.menu?.gap, 5)
  assert.equal(current.menu?.item?.fontSize, undefined)
  assert.equal(old.menu.item.fontSize, 17)
  assert.deepEqual(resolveLayout(current), current)
  assert.ok(access({ allow: ['menu.item.fontSize'] }).can('appearance.menu.fontSize'))
  assert.ok(!access({ allow: ['background'] }).can('appearance.menu.active.background'))
  const filtered = displayConfig(
    {},
    {
      mode: 'sidebar',
      configs: {
        sidebar: {
          appearance: {
            preset: 'card',
            menu: { active: { background: 'primary', color: 'on-primary' } },
          },
        },
      },
    },
    { allow: ['appearance.menu.active.background'] },
  )
  assert.deepEqual(filtered.appearance, { menu: { active: { background: 'primary' } } })
})

void test('未设置的字号和圆角跟随主题，模式覆盖与主题切换互相独立', () => {
  const tokens = { radius: 10, fontSize: 16 }
  const base = resolveStyle({ mode: 'mixed' }, tokens, {})
  assert.equal(base?.menu.radius, 12)
  assert.equal(base?.topRadius, 10)
  assert.equal(base?.tabs.radius, 11)
  assert.equal(base?.menu.fontSize, 16)
  assert.equal(resolveStyle({}, { radius: 0 }, {})?.menu.radius, 0)
  const config = readImport(
    '{"mode":"sidebar","appearance":{"menu":{"radius":4},"dark":{"menu":{"radius":0}}}}',
  )
  assert.equal(resolveStyle(config, tokens, {})?.menu.radius, 4)
  assert.equal(resolveStyle(config, { ...tokens, dark: true }, {})?.menu.radius, 0)
  const reset = updateValue(config, 'appearance.dark.menu.radius', undefined)
  assert.equal(resolveStyle(reset, { ...tokens, dark: true }, {})?.menu.radius, 4)
  assert.equal(config.appearance?.dark?.menu?.radius, 0)
})

void test('外观面板只保留授权字段和可见区域，工业模式完全隔离', () => {
  const policy = access({ allow: ['appearance.menu.active.background'] })
  const groups = appearanceGroups(resolveLayout(), policy.can)
  assert.deepEqual(
    groups.map((g) => g.title),
    ['菜单'],
  )
  assert.equal(groups[0]?.fields.length, 0)
  assert.deepEqual(
    groups[0]?.states.map((s) => s.label),
    ['选中'],
  )
  assert.deepEqual(
    groups[0]?.states[0]?.fields.map((f) => f.key),
    ['appearance.menu.active.background'],
  )
  assert.deepEqual(appearanceGroups(resolveLayout(), access({ allow: ['background'] }).can), [])
  assert.deepEqual(
    appearanceGroups(resolveLayout({ mode: 'industrial' }), () => true),
    [],
  )
  assert.deepEqual(
    appearanceGroups(resolveLayout({ mode: 'screen' }), () => true).map((g) => g.title),
    ['内容区域', '动画'],
  )
})

void test('导出的外观只记录当前模式差异，保留语义色和 CSS 变量', () => {
  const config = resolveLayout({
    mode: 'mixed',
    brand: { title: '不导出业务标题' },
    appearance: {
      preset: 'simple',
      menu: { active: { background: 'primary/19' } },
      dark: { header: { background: 'var(--brand)' } },
    },
  })
  const file = styleFile(config)
  assert.match(file, /defineLayoutStyle\(/)
  assert.match(file, /"mixed"/)
  assert.match(file, /primary\/19/)
  assert.match(file, /var\(--brand\)/)
  assert.doesNotMatch(file, /不导出业务标题|--color-primary|collapsedWidth/)
  assert.throws(() => styleFile({ mode: 'industrial' }))
})
void test('将实例差异写入模式配置后，两种主题结果仍与预览一致', () => {
  const project = {
    modes: { sidebar: { dark: { menu: { radius: 18, gap: 5 } } }, mixed: { menu: { gap: 8 } } },
  }
  const config = resolveLayout({ appearance: { menu: { radius: 0 }, light: { menu: { gap: 3 } } } })
  const file = styleFile(config, project)
  const exported = JSON.parse(
    file.slice(
      file.indexOf('defineLayoutStyle(') + 'defineLayoutStyle('.length,
      file.lastIndexOf(')'),
    ),
  )
  assert.deepEqual(exported.modes.mixed, project.modes.mixed)
  for (const dark of [true, false]) {
    assert.deepEqual(resolveStyle({}, { dark }, exported), resolveStyle(config, { dark }, project))
  }
  assert.equal(project.modes.sidebar.dark.menu.radius, 18)
})
void test('通栏与分离侧栏独立组合，默认值与移动前的混合标题兼容', () => {
  for (const mode of ['sidebar', 'mixed'] as const) {
    const config = resolveLayout({
      mode,
      header: { placement: 'full' },
      sidebar: { detached: true },
    })
    assert.equal(config.brand?.position, 'start')
    assert.equal(
      resolveLayout({ ...config, brand: { position: 'sidebar' } }).brand?.position,
      'sidebar',
    )
    const style = resolveStyle(config, {}, {})
    assert.equal(style?.sidebar.margin, 12)
    assert.equal(style?.sidebar.radius, 12)
    assert.equal(styleVariables(style)?.['--_jsj-work-margin'], '12px 12px 12px 0px')
    const custom = resolveStyle(
      {
        ...config,
        appearance: { sidebar: { margin: [2, 3, 4, 5], padding: [1, 2, 3, 4], radius: 0 } },
      },
      {},
      {},
    )
    assert.equal(custom?.sidebar.radius, 0)
    assert.equal(styleVariables(custom)?.['--_jsj-work-margin'], '2px 5px 4px 0px')
  }
  assert.equal(resolveStyle({}, {}, {})?.sidebar.margin, 0)
})
void test('顶部、侧栏和弹出菜单分别继承，按原始层级和业务键叠加', () => {
  const style = resolveStyle(
    {
      mode: 'mixed',
      appearance: {
        menu: { gap: 4 },
        topMenu: { active: { background: 'primary' } },
        sideMenu: { fontSize: 16 },
        dark: { popupMenu: { gap: 8 } },
      },
    },
    { dark: true },
    {},
  )
  assert.equal(style?.sideMenu.gap, 4)
  assert.equal(style?.topMenu.active.background, 'primary')
  assert.equal(style?.sideMenu.active.background, 'foreground/8')
  assert.equal(style?.popupMenu.gap, 8)
  assert.equal(style?.popupMenu.fontSize, 14)
  const config = {
    item: { fontSize: 10 },
    levels: { 2: { fontSize: 13, active: { color: 'accent' } } },
    overrides: { unit: { fontSize: 17 } },
  }
  assert.equal(itemStyle(config, 2, 'other').fontSize, 13)
  assert.deepEqual(itemStyle(config, 2, 'unit', true), {
    fontSize: 17,
    active: { color: 'accent' },
  })
  assert.equal(config.item.fontSize, 10)
  assert.deepEqual(
    appearanceGroups(
      resolveLayout({ mode: 'sidebar' }),
      access({ allow: ['appearance.topMenu'] }).can,
    ),
    [],
  )
})
