/**
 * @file 验证普通外观的覆盖顺序、主题变量、旧字段迁移与工业隔离。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { colorCss } from '@/core/theme/colorReference'
import { resolveLayout } from '@/layouts/config/modes'
import { access, displayConfig } from '@/layouts/preferences/access'
import {
  appearanceGroups,
  appearanceTargets,
  baseSections,
  statePeers,
} from '@/layouts/preferences/appearance/groups'
import { readImport } from '@/layouts/preferences/editor/backup'
import { updateValue } from '@/layouts/preferences/editor/values'
import { itemStyle } from '@/layouts/styles/menu'
import { gradientCss, hasImage, isPaint, layerImage } from '@/layouts/styles/paint'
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
    ['整体背景', '内容区域', '动画'],
  )
})
void test('公共菜单和分区分别继承普通图片，显式状态覆盖始终优先于预设', () => {
  const common = [{ image: '/common.png' }]
  const side = [{ image: '/side.png' }]
  const style = resolveStyle(
    {
      mode: 'mixed',
      appearance: {
        preset: 'brand',
        menu: { normal: { background: common }, disabled: { background: 'transparent' } },
        sideMenu: { normal: { background: side }, hover: { background: 'primary/10' } },
        dark: { topMenu: { active: { background: 'primary' } } },
      },
    },
    { dark: true },
  )
  assert.deepEqual(style?.menu.hover.background, common)
  assert.deepEqual(style?.menu.active.background, common)
  assert.deepEqual(style?.sideMenu.active.background, side)
  assert.deepEqual(style?.topMenu.hover.background, common)
  assert.equal(style?.sideMenu.hover.background, 'primary/10')
  assert.equal(style?.topMenu.active.background, 'primary')
  assert.equal(style?.sideMenu.disabled.background, 'transparent')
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
void test('普通背景图层保留主题色、遮罩、交互状态和明暗差异', () => {
  const gradient = { angle: 125, colors: ['primary/14', 'surface', 'elevated'] }
  assert.equal(
    gradientCss(gradient),
    'linear-gradient(125deg, rgb(var(--color-primary) / 14%), rgb(var(--color-surface) / 100%), rgb(var(--color-elevated) / 100%))',
  )
  const layers = [
    { gradient },
    { image: '/assets/nav.png', mask: 'background', maskOpacity: 0.55, fadeMask: true },
  ]
  assert.equal(isPaint(layers), true)
  assert.match(
    layerImage(layers[1] ?? {}, '/assets/nav.png') ?? '',
    /55%, transparent.*url\("\/assets\/nav.png"\)/,
  )
  assert.equal(isPaint({ gradient: { colors: ['primary', 'bad'] } }), false)
  assert.equal(isPaint({ image: 'javascript:bad' }), false)
  const style = resolveStyle(
    {
      mode: 'mixed',
      appearance: {
        topMenu: { normal: { background: layers }, active: { background: 'primary' } },
        header: { background: layers },
        dark: { sidebar: { background: { image: '/night.jpg' } } },
      },
    },
    { dark: true },
    {},
  )
  assert.deepEqual(style?.topMenu.hover.background, layers)
  assert.equal(style?.topMenu.active.background, 'primary')
  assert.ok(!hasImage(style?.sideMenu.normal.background))
  assert.ok(hasImage(style?.sidebar.background))
  assert.equal(
    styleVariables(style)?.['--_jsj-header-background'],
    'var(--jsj-header-background, transparent)',
  )
  assert.equal(styleVariables(style)?.['--_jsj-header-background-0-gradient-angle'], undefined)
})
void test('受限背景权限仅接受纯色，整组权限可编辑图片，旧工业权限不能解锁普通图层', () => {
  const colorOnly = access({ allow: ['appearance.sidebar.background.color'] })
  const fields = appearanceGroups(resolveLayout(), colorOnly.can).flatMap((group) =>
    group.fields.map((f) => f.key),
  )
  assert.deepEqual(fields, ['appearance.sidebar.background'])
  const draft = {
    mode: 'sidebar',
    configs: {
      sidebar: {
        mode: 'sidebar',
        appearance: { sidebar: { background: [{ image: '/a.png' }] } },
        header: { background: { image: '/b.png' } },
      },
    },
  } as const
  const saved = JSON.parse(JSON.stringify(draft))
  assert.equal(
    displayConfig({}, saved, { allow: ['appearance.sidebar.background.color'] }).appearance?.sidebar
      ?.background,
    undefined,
  )
  assert.equal(
    displayConfig({}, saved, { allow: ['background'] }).appearance?.header?.background,
    undefined,
  )
  assert.deepEqual(
    displayConfig({}, saved, { allow: ['appearance.sidebar.background'] }).appearance?.sidebar
      ?.background,
    [{ image: '/a.png' }],
  )
  saved.configs.sidebar.appearance.sidebar.background = 'primary/20'
  assert.equal(
    displayConfig({}, saved, { allow: ['appearance.sidebar.background.color'] }).appearance?.sidebar
      ?.background,
    'primary/20',
  )
})
void test('兼容原区域和菜单图层，新路径优先，工业预设不迁移', () => {
  const original = {
    header: { background: { image: 'original.png' } },
    menu: { item: { active: { background: [{ image: 'active.png' }] } } },
  }
  const standard = resolveLayout({ ...original, appearance: { header: { background: 'primary' } } })
  assert.equal(standard.appearance?.header?.background, 'primary')
  assert.equal(standard.header?.background, undefined)
  assert.deepEqual(standard.appearance?.menu?.active?.background, [{ image: 'active.png' }])
  const background = { gradient: { colors: ['surface', 'primary/10'] } }
  const edited = resolveLayout({
    ...original,
    menu: { item: { active: { background: { image: 'old.png' } } } },
    appearance: { header: { background }, menu: { active: { background } } },
  })
  assert.deepEqual(edited.appearance?.header?.background, background)
  assert.deepEqual(edited.appearance?.menu?.active?.background, background)
  assert.equal(original.header.background.image, 'original.png')
  assert.equal(resolveLayout({ mode: 'industrial' }).appearance, undefined)
})
void test('清透和品牌预设使用主题色，顶栏文字不影响弹出菜单', () => {
  for (const dark of [false, true]) {
    const mist = resolveStyle({ mode: 'mixed' }, { dark }, { preset: 'mist' })
    assert.equal(mist?.topMenu.active.indicator, 'bottom')
    assert.deepEqual(mist?.sidebar.background, {
      color: 'surface',
      gradient: { angle: 165, colors: ['primary/12', 'transparent'] },
    })
    const brand = resolveStyle({ mode: 'mixed' }, { dark }, { preset: 'brand' })
    assert.equal(brand?.topMenu.normal.color, 'on-primary')
    assert.equal(brand?.popupMenu.normal.color, 'foreground/80')
    assert.equal(
      styleVariables(brand)?.['--_jsj-header-background'],
      `var(--jsj-header-background, ${colorCss('primary')})`,
    )
  }
})

void test('外观只展示当前可用对象，菜单交互状态和容器背景各自独立', () => {
  const objects = appearanceTargets(appearanceGroups(resolveLayout({ mode: 'mixed' }), () => true))
  const menus = objects.find((o) => o.title === '菜单')?.options
  assert.deepEqual(
    menus?.map((g) => g.menuArea),
    ['menu', 'topMenu', 'sideMenu', 'popupMenu'],
  )
  for (const g of menus ?? []) {
    assert.deepEqual(
      g.states.map((s) => s.key),
      ['normal', 'hover', 'active', 'disabled'],
    )
    for (const state of g.states)
      assert.ok(
        state.fields.every((f) => f.key.startsWith(`appearance.${g.menuArea}.${state.key}.`)),
      )
  }
  for (const obj of objects.filter((o) => o.title !== '菜单' && o.title !== '标签页')) {
    assert.equal(obj.options[0]?.states.length, 0)
  }
  const side = objects.find((o) => o.title === '侧边栏')?.options[0]
  assert.ok(side)
  const paths = baseSections(side, side.fields).flatMap((section) =>
    section.fields.map((f) => f.key),
  )
  assert.deepEqual(paths.sort(), side.fields.map((f) => f.key).sort())
  const allowed = appearanceTargets(
    appearanceGroups(
      resolveLayout({ mode: 'horizontal' }),
      access({ allow: ['appearance.topMenu.hover.background', 'appearance.sidebar'] }).can,
    ),
  )
  assert.deepEqual(
    allowed.map((t) => t.label),
    ['菜单项'],
  )
  assert.equal(allowed[0]?.options[0]?.menuArea, 'topMenu')
})
void test('按属性联动四种菜单状态，主题和区域独立，单项权限不能联动', () => {
  const key = 'appearance.dark.sideMenu.active.background'
  const peers = statePeers(key, () => true)
  assert.equal(peers.length, 4)
  assert.deepEqual(statePeers(key, access({ allow: ['appearance.dark.sideMenu.active'] }).can), [])
  assert.deepEqual(
    statePeers('appearance.menu.active.indicator', () => true),
    [],
  )
  assert.deepEqual(
    statePeers('appearance.sidebar.background', () => true),
    [],
  )
  assert.deepEqual(
    statePeers('appearance.tabs.active.color', () => true),
    ['appearance.tabs.hover.color', 'appearance.tabs.active.color'],
  )
  const original = resolveLayout({ mode: 'mixed' })
  const edited = updateValue(original, peers, [{ image: 'local.png' }])
  const menu = edited.appearance?.dark?.sideMenu
  assert.deepEqual(menu?.disabled?.background, [{ image: 'local.png' }])
  assert.notEqual(menu?.disabled?.background, menu?.hover?.background)
  assert.equal(edited.appearance?.dark?.topMenu, undefined)
  assert.equal(edited.appearance?.sideMenu, undefined)
  assert.equal(original.appearance, undefined)
  assert.equal(
    updateValue(edited, peers, undefined).appearance?.dark?.sideMenu?.hover?.background,
    undefined,
  )
})
