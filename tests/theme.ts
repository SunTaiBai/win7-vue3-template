/**
 * @file 验证主题令牌、颜色可读性和组件适配。
 * @author SGJ
 */
import { readability } from '@ctrl/tinycolor'
import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

import themeConfig, { defaults } from '@/config/theme'
import {
  defineCommonTheme,
  defineTheme,
  defineThemeConfig,
  presets,
  resolveTheme,
} from '@/core/theme'
import { chartColors } from '@/core/theme/adapters/chart'
import { toCssVariables } from '@/core/theme/adapters/css'
import { createNaiveTheme } from '@/core/theme/adapters/naive'
import { alpha, solid } from '@/core/theme/algorithms/color'
import { defaultPreferences } from '@/core/theme/define'
import { formatThemeDefaults } from '@/core/theme/formatDefaults'
import { tokensFor } from '@/core/theme/tokens/semantic'
import { buttonTypes } from '@/core/theme/types'

import type { ThemeTokens } from '@/core/theme'

/** 检查主题交互状态的前景与背景对比度，失败时标明皮肤和模式。 */
function assertReadable(t: ThemeTokens, id: string) {
  const c = t.colors
  for (const state of Object.values(t.components.buttons).flatMap((button) =>
    Object.values(button),
  )) {
    for (const stop of state.image.match(/#[\da-f]{6}/gi) ?? [state.color]) {
      assert.ok(readability(state.text, stop) >= 4.5, `${id}：按钮文字与 ${stop} 对比度不足`)
    }
  }
  for (const [a, b] of [
    [c.foreground, c.background],
    [c.foreground, c.surface],
    [c.foreground, c.elevated],
    [c.foreground, t.components.modal],
    [c.foreground, t.components.rowHover],
    [c.foreground, t.components.rowSelected],
    [c.foreground, t.components.stripe],
    [c.foreground, t.components.selectActiveColor],
    [c.foreground, t.components.selectPendingColor],
    [c.accent, c.surface],
    [c.foreground, c.selected],
    [c.primary, c['on-primary']],
    [c['primary-hover'], t.onHover],
    [c['primary-pressed'], t.onPressed],
    [t.components.headerText, t.components.header],
  ] as const) {
    assert.ok(readability(a, b) >= 4.5, `${id}：${a} 与 ${b} 的对比度不足 4.5，请调整文字或背景`)
  }
  assert.equal(new Set([c.primary, c['primary-hover'], c['primary-pressed']]).size, 3)
}

// 遍历注册表中的实际皮肤，不要求项目保留某个特定默认值。
void test('所有已注册皮肤均可生成浅深两种主题，CSS 与 Naive UI 共用一组颜色', () => {
  for (const preset of Object.keys(presets) as (keyof typeof presets)[]) {
    for (const mode of ['light', 'dark'] as const) {
      const t = resolveTheme(
        { ...defaults, preset, mode, primaryColor: null },
        mode === 'light',
      ).tokens
      const css = toCssVariables(t),
        naive = createNaiveTheme(t)
      assert.equal(t.dark, mode === 'dark')
      assert.equal(t.colors.primary, presets[preset].primary)
      assert.equal(t.scale[500], t.colors.primary)
      assert.equal(Object.keys(t.scale).length, 11)
      assert.equal(css['background-color'], naive.common?.bodyColor)
      assert.equal(css['color-scheme'], mode)
      assert.equal(css['--height'], naive.common?.heightMedium)
      assert.equal(css['--font-size'], naive.common?.fontSize)
      assert.equal(css['--radius'], naive.common?.borderRadius)
      assertReadable(t, `${preset}.${mode}`)
    }
  }
})
void test('极端主色保留用户原色，分别计算交互文字与对比度', () => {
  for (const dark of [false, true]) {
    for (const primaryColor of ['#FEFEFE', '#000000', '#FFFFFF', '#FFFF00']) {
      const t = resolveTheme({ ...defaults, mode: 'system', primaryColor }, dark).tokens
      assert.equal(t.scale[500], primaryColor)
      assertReadable(t, primaryColor)
    }
  }
  assert.equal(solid('216 68% 36% / 45%'), false)
  assert.throws(() => alpha('#FFFFFF', 2))
})
void test('主按钮随主色生成渐变，支持纯色、按状态覆盖及明暗切换', () => {
  const gradient = 'linear-gradient(120deg, #123456, #234567, #345678)'
  const skin = defineTheme({
    name: '按钮',
    primary: '#123456',
    light: { components: { button: { background: gradient, pressedBackground: '#FFFFFF' } } },
    dark: { components: { button: { background: '#FFFFFF', hoverBackground: gradient } } },
  })
  const light = tokensFor(defaults, false, skin.primary, skin, {}, themeConfig.heights)
  const css = toCssVariables(light)
  assert.equal(css['--button-gradient'], gradient)
  assert.match(css['--button-hover-gradient'] ?? '', /^linear-gradient\(120deg/)
  assert.notEqual(css['--button-hover-gradient'], gradient)
  assert.equal(css['--button-pressed-gradient'], 'none')
  assert.equal(createNaiveTheme(light).Button?.textColorPressedPrimary, '#000000')
  const dark = tokensFor(defaults, true, skin.primary, skin, {}, themeConfig.heights)
  assert.equal(toCssVariables(dark)['--button-gradient'], 'none')
  assert.equal(toCssVariables(dark)['--button-hover-gradient'], gradient)
  assert.equal(toCssVariables(dark)['--button-pressed-gradient'], 'none')
  assert.notEqual(dark.components.button.pressed.color, '#ffffff')
  const auto = tokensFor(defaults, false, '#2563EB', {}, {}, themeConfig.heights)
  assert.match(auto.components.button.normal.image, /#2563EB/)
  assert.throws(
    () => defineTheme({ ...skin, components: { button: { background: 'url(bad)' } } }),
    /components\.button\.background/,
  )
})
void test('实心按钮按类型和交互状态独立合并，旧平铺字段仅作用于 primary', () => {
  const gradient = 'linear-gradient(90deg, #123456, #234567)'
  const common = defineCommonTheme({
    components: {
      button: { primary: { background: '#335577' }, success: { pressedBackground: '#004433' } },
    },
  })
  for (const type of buttonTypes) {
    const skin = defineTheme({
      name: type,
      primary: '#2563EB',
      components: { button: { background: '#112233', [type]: { background: gradient } } },
      dark: { components: { button: { [type]: { hoverBackground: '#FFFFFF' } } } },
    })
    const light = tokensFor(defaults, false, skin.primary, skin, common, themeConfig.heights)
    const dark = tokensFor(defaults, true, skin.primary, skin, common, themeConfig.heights)
    const buttons = dark.components.buttons
    assert.equal(buttons[type].normal.image, gradient)
    assert.equal(buttons[type].hover.image, 'none')
    assert.equal(buttons[type].hover.color, '#FFFFFF')
    assert.match(light.components.buttons[type].hover.image, /gradient/)
    assert.equal(buttons.success.pressed.color, '#004433')
    assert.equal(buttons.primary.normal.color, type === 'primary' ? '#123456' : '#112233')
    assert.equal(toCssVariables(dark)[`--button-${type}-normal`], `${gradient} #123456`)
    for (const other of buttonTypes) {
      if (other !== type) assert.notEqual(buttons[other].normal.image, gradient)
    }
  }
  assert.throws(
    () =>
      defineTheme({
        name: '异常',
        primary: '#123456',
        components: { button: { error: { pressedBackground: 'url(bad)' } } },
      }),
    /components\.button\.error\.pressedBackground/,
  )
})

void test('独立预览新增皮肤，无需改页面或项目默认值', () => {
  const original = resolveTheme(defaults, false).tokens
  const snapshot = structuredClone(original)
  const cyan = defineTheme({ name: '青色', primary: '#0891B2' })
  const next = resolveTheme(
    {
      ...defaults,
      preset: 'cyan',
      primaryColor: null,
      mode: 'dark',
      components: { buttonRadius: 15, tableHeader: '#ABCDEF' },
    },
    false,
    { ...presets, cyan },
  ).tokens
  assert.equal(chartColors(next)[0], cyan.primary)
  assert.equal(next.components.header, '#ABCDEF')
  assert.equal(next.components.buttonRadius, 15)
  assert.deepEqual(original, snapshot)
  assert.ok(Object.isFrozen(original.colors))
  assert.ok(Object.isFrozen(next.components))
})
void test('公共样式、皮肤、模式和用户逐字段覆盖，适配器不丢失表格与浮层样式', () => {
  const project = defineThemeConfig({
    ...themeConfig,
    mode: 'light',
    density: 'medium',
    heights: { compact: 31, medium: 38, loose: 46 },
  })
  const common = defineCommonTheme({
    components: {
      input: { radius: 4 },
      button: { radius: 3 },
      dataTable: { rowStriped: '#F1F5FA' },
    },
    light: { text: '#171717', components: { dataTable: { rowHover: '#EEEEEE' } } },
    dark: { background: '#121212', components: { button: { radius: 5 } } },
  })
  const p = defaultPreferences(project, presets)
  const gradient = 'linear-gradient(120deg, #E2EEFF, #EFF6FF)'
  const skin = defineTheme({
    name: '示例',
    primary: '#01579B',
    components: {
      button: { radius: 9 },
      input: { focusBorder: '#123456' },
      select: { radius: 0 },
      dataTable: { rowSelected: '#CCDDEE', rowHover: '#DEEFFF' },
    },
    light: {
      background: '#F8F8F8',
      border: '#CCDDEE',
      components: {
        dataTable: { headerBackground: '#EDF2F9' },
        select: { selectedBackground: gradient, pendingBackground: '#ECFEFF' },
        menu: { activeBackground: '#CCEEDD' },
        modal: { background: '#FEFAFA' },
      },
    },
    dark: { components: { button: { radius: 11 }, select: { selectedBackground: '#123456' } } },
  })
  const t = tokensFor(p, false, skin.primary, skin, common, project.heights)
  const naive = createNaiveTheme(t),
    css = toCssVariables(t)
  assert.equal(t.colors.foreground, '#171717')
  assert.equal(t.colors.default, '#CCDDEE')
  assert.equal(css['--color-background'], '248 248 248')
  assert.equal(naive.common?.heightMedium, '38px')
  assert.equal(naive.Button?.borderRadiusMedium, '9px')
  assert.equal(naive.Input?.borderRadius, '4px')
  assert.equal(naive.Input?.borderFocus, '1px solid #123456')
  assert.equal(naive.Select?.peers?.InternalSelection?.borderRadius, '0px')
  assert.equal(css['--select-gradient'], gradient)
  assert.equal(css['--pending-gradient'], 'none')
  assert.equal(naive.Select?.peers?.InternalSelectMenu?.optionColorPending, '#ECFEFF')
  assert.equal(naive.Menu?.itemColorActive, '#CCEEDD')
  assert.equal(naive.Modal?.peers?.Card?.colorModal, '#FEFAFA')
  assert.equal(naive.DataTable?.tdColorModal, '#FEFAFA')
  for (const k of ['thColor', 'thColorModal', 'thColorPopover'] as const) {
    assert.equal(naive.DataTable?.[k], '#EDF2F9')
  }
  assert.equal(naive.DataTable?.tdColorHoverModal, '#DEEFFF')
  assert.equal(naive.DataTable?.tdColorStriped, '#F1F5FA')
  assert.equal(t.components.rowSelected, '#CCDDEE')
  const night = tokensFor(p, true, skin.primary, skin, common, project.heights)
  assert.equal(night.colors.background, '#121212')
  assert.equal(night.components.buttonRadius, 11)
  assert.equal(toCssVariables(night)['--select-gradient'], 'none')
  assert.equal(
    createNaiveTheme(night).Select?.peers?.InternalSelectMenu?.optionColorActive,
    '#123456',
  )
  const personal = tokensFor(
    { ...p, components: { buttonRadius: 0, tableHeader: '#000000' } },
    false,
    skin.primary,
    skin,
    common,
    project.heights,
  )
  assert.equal(personal.components.buttonRadius, 0)
  assert.equal(personal.components.header, '#000000')
  assert.equal(personal.components.rowSelected, '#CCDDEE')
})
void test('公共下拉渐变按模式继承，皮肤只覆盖明确指定的状态', () => {
  const gradient = 'linear-gradient(180deg, #DBEAFE, #CCCCCC)'
  const common = defineCommonTheme({
    components: { select: { radius: 4, pendingBackground: '#123456' } },
    light: { components: { select: { selectedBackground: gradient } } },
    dark: { components: { select: { selectedBackground: '#112233' } } },
  })
  const skin = defineTheme({
    name: '示例',
    primary: '#2563EB',
    components: { select: { pendingBackground: '#654321' } },
    dark: { components: { select: { selectedBackground: '#222222' } } },
  })
  const light = tokensFor(defaults, false, skin.primary, skin, common, themeConfig.heights)
  const night = tokensFor(defaults, true, skin.primary, skin, common, themeConfig.heights)
  assert.equal(light.components.selectGradient, gradient)
  assert.equal(light.components.selectPendingColor, '#654321')
  assert.equal(night.components.selectRadius, 4)
  assert.equal(night.components.selectActiveColor, '#222222')
  assert.equal(night.components.selectGradient, 'none')
  assert.equal(common.dark?.components?.select?.selectedBackground, '#112233')
})

void test('面板导出的六项默认值可直接用于配置，保留系统模式和自定义主色', () => {
  for (const primaryColor of [null, '#1042AB']) {
    const input = {
      ...defaults,
      primaryColor,
      mode: 'system',
      radius: 0,
      fontSize: 20,
      density: 'compact',
      components: { buttonRadius: 3 },
    } as const
    const code = formatThemeDefaults(input)
    const values = runInNewContext(`({${code}})`) as Partial<typeof themeConfig>
    assert.deepEqual(Object.keys(values), [
      'preset',
      'mode',
      'primaryColor',
      'radius',
      'fontSize',
      'density',
    ])
    const config = defineThemeConfig({ ...themeConfig, ...values })
    assert.equal(config.heights, themeConfig.heights)
    assert.equal(config.persist, themeConfig.persist)
    assert.deepEqual(defaultPreferences(config, presets), {
      ...defaults,
      primaryColor,
      mode: 'system',
      radius: 0,
      fontSize: 20,
      density: 'compact',
    })
  }
})

void test('配置错误明确指出皮肤名和字段位置', () => {
  const valid = { name: '示例', primary: '#123456' }
  assert.throws(
    () =>
      defineCommonTheme({ light: { components: { select: { selectedBackground: 'url(bad)' } } } }),
    /common\.light\.components\.select\.selectedBackground/,
  )
  for (const key of ['components', 'light', 'dark']) {
    assert.throws(() => defineThemeConfig({ ...themeConfig, [key]: {} }), /themes\/common\.ts/)
  }
  assert.throws(() => defineCommonTheme({ ...valid, light: {} }), /common\.name/)
  assert.throws(() => defineTheme({ ...valid, primary: '#abc' }), /示例.*primary.*#RRGGBB/)
  assert.throws(() => defineTheme({ ...valid, dark: { text: 'red' } }), /dark\.text/)
  assert.throws(
    () =>
      defineTheme({
        ...valid,
        light: { components: { select: { selectedBackground: 'url(bad)' } } },
      }),
    /light\.components\.select\.selectedBackground/,
  )
  assert.throws(
    () => defineTheme({ ...valid, components: { input: { radius: 22 } } }),
    /input\.radius/,
  )
  assert.throws(() => defineThemeConfig({ ...themeConfig, radius: -1 }), /theme\.radius/)
  assert.throws(
    () => defineThemeConfig({ ...themeConfig, primaryColor: '#fff' }),
    /theme\.primaryColor/,
  )
  assert.throws(
    () => defineThemeConfig({ ...themeConfig, heights: { ...themeConfig.heights, loose: 0 } }),
    /heights\.loose/,
  )
  assert.throws(() => defaultPreferences(themeConfig, {}), /theme\.preset/)
  assert.throws(
    () => resolveTheme({ ...defaults, preset: 'broken' }, false, { broken: { primary: '#abc' } }),
    /presets\.broken\.primary/,
  )
})
