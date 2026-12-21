/**
 * @file 验证普通外观的覆盖顺序、主题变量、旧字段迁移与工业隔离。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { resolveLayout } from '@/layouts/modes'
import { access, displayConfig } from '@/layouts/preferences/access'
import { colorCss } from '@/layouts/styles/colors'
import { resolveStyle, styleVariables } from '@/layouts/styles/resolve'

void test('默认外观保持原始圆角和明暗高亮，工业布局跳过解析', () => {
  assert.equal(resolveStyle({}, false, {})?.menu.radius, 8)
  assert.equal(resolveStyle({ mode: 'mixed' }, false, {})?.topRadius, 6)
  assert.equal(resolveStyle({ mode: 'horizontal' }, false, {})?.menu.radius, 6)
  assert.equal(resolveStyle({}, true, {})?.menu.active.background, 'foreground/8')
  const industrial = resolveLayout({ mode: 'industrial', appearance: { preset: 'compact' } })
  assert.equal(resolveStyle(industrial, true), undefined)
  assert.equal(industrial.navigation?.gap, -12)
  assert.equal(industrial.menu?.item?.color, '#c4e4ff')
})
void test('预设、项目、模式与实例分层覆盖，零值和 false 有效', () => {
  const style = resolveStyle(
    { mode: 'mixed', appearance: { menu: { radius: 0 }, dark: { tabs: { showIcon: false } } } },
    true,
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
  assert.equal(resolveStyle({}, false, {})?.menu.gap, 2)
})
void test('颜色保留主题引用，拒绝无效透明度、外部图片和未知字段', () => {
  assert.equal(colorCss('primary/0'), 'rgb(var(--color-primary) / 0%)')
  assert.equal(colorCss('on-primary'), 'rgb(var(--color-on-primary) / 100%)')
  assert.equal(colorCss('var(--brand)'), 'var(--brand)')
  assert.equal(colorCss('primary/101'), undefined)
  const style = resolveStyle(
    { appearance: JSON.parse('{"menu":{"active":{"color":"url(x)"},"bad":1}}') },
    false,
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
