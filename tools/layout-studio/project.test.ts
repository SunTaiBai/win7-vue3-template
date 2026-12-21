/**
 * @file 验证项目配置分支、授权和主题隔离。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { displayConfig } from '@/layouts/preferences/access'
import { defineLayout, modeConfig, modeTheme } from '@/layouts/project'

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
