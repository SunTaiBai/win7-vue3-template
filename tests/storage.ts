/**
 * @file 验证主题存储迁移、独立偏好与清理行为。
 * @author SGJ
 */
import { createPinia, disposePinia, setActivePinia } from 'pinia'

import assert from 'node:assert/strict'
import test from 'node:test'

import { defaults } from '@/config/theme'
import { useThemeStore } from '@/core/stores/theme'
import { resolveTheme } from '@/core/theme'
import { applyTheme } from '@/core/theme/apply'
import { normalize } from '@/core/theme/preferences'
import { key, readOverrides, restore, save, themeStorage } from '@/core/theme/storage'

import type { ThemePreferences } from '@/core/theme'

/** 用独立内存映射模拟浏览器存储，避免测试共享用户数据。 */
function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (name: string) => data.get(name) ?? null,
    setItem: (name: string, value: string) => data.set(name, value),
    removeItem: (name: string) => data.delete(name),
  }
}

void test('migration, invalid fields, future version and unavailable storage', () => {
  const storage = memoryStorage()
  storage.setItem(key, 'bad')
  assert.deepEqual(restore(storage, true), defaults)
  storage.setItem(key, '{"version":0,"dark":true,"color":"#ffffff"}')
  assert.equal(restore(storage, true).primaryColor, '#FFFFFF')
  assert.equal(restore(storage, true).mode, 'dark')
  storage.setItem(key, '{"version":0,"radius":12}')
  assert.deepEqual(readOverrides(storage), { radius: 12 })
  assert.deepEqual(
    normalize({ preset: 'constructor', radius: 99, fontSize: 3, primaryColor: 'transparent' }),
    defaults,
  )
  storage.setItem(key, '{"version":2}')
  assert.deepEqual(restore(storage, true), defaults)
  assert.equal(save(storage, defaults, true), false)
  assert.equal(save(storage, {}, true), false)
  assert.equal(storage.getItem(key), '{"version":2}')
  storage.setItem(key, '{}')
  assert.ok(save(storage, defaults, true))
  assert.deepEqual(restore(storage, true), defaults)
  /** 模拟浏览器拒绝访问存储的异常路径。 */
  const fail = (): never => {
    throw Error('denied')
  }
  assert.deepEqual(restore({ ...storage, getItem: fail }, true), defaults)
  assert.equal(save({ ...storage, getItem: fail }, defaults, true), false)
  assert.equal(save({ ...storage, setItem: fail }, defaults, true), false)
  assert.equal(save({ ...storage, removeItem: fail }, {}, true), false)
})

void test('sparse preferences follow new defaults but preserve explicit choices and v1 snapshots', () => {
  const storage = memoryStorage()
  storage.setItem('another:app', 'keep')
  const changed: ThemePreferences = {
    ...defaults,
    mode: 'dark',
    density: 'compact',
    fontSize: 19,
    radius: 12,
  }
  assert.ok(save(storage, { radius: defaults.radius }, true))
  assert.deepEqual(JSON.parse(storage.getItem(key) ?? 'null'), {
    version: 1,
    radius: defaults.radius,
  })
  assert.deepEqual(normalize(readOverrides(storage), undefined, changed), {
    ...changed,
    radius: defaults.radius,
  })
  const explicit = { mode: 'system', density: 'medium' } as const
  assert.ok(save(storage, explicit, true))
  assert.deepEqual(normalize(readOverrides(storage), undefined, changed), {
    ...changed,
    ...explicit,
  })
  storage.setItem(key, JSON.stringify({ ...changed, primaryColor: '#123456' }))
  assert.deepEqual(restore(storage, true), { ...changed, primaryColor: '#123456' })
  assert.ok(save(storage, {}, true))
  assert.equal(storage.getItem(key), null)
  assert.equal(storage.getItem('another:app'), 'keep')
})

void test('自定义默认主色仅在用户未选皮肤时生效，清空偏好后恢复', () => {
  const custom = { ...defaults, primaryColor: '#123456' }
  assert.equal(normalize({ radius: 3 }, undefined, custom).primaryColor, '#123456')
  assert.equal(normalize({ preset: defaults.preset }, undefined, custom).primaryColor, null)
  assert.equal(normalize({ primaryColor: null }, undefined, custom).primaryColor, null)
  assert.equal(normalize({ primaryColor: '#ABCDEF' }, undefined, custom).primaryColor, '#ABCDEF')
  assert.deepEqual(normalize({}, undefined, custom), custom)
})

void test('persistence disabled skips all storage operations', () => {
  let calls = 0
  const storage = {
    getItem() {
      calls++
      return null
    },
    setItem() {
      calls++
    },
    removeItem() {
      calls++
    },
  }
  assert.equal(themeStorage(false), undefined)
  assert.deepEqual(restore(storage, false), defaults)
  assert.equal(save(storage, { mode: 'dark' }, false), false)
  assert.equal(save(storage, {}, false), false)
  assert.equal(calls, 0)
})

void test('system mode, actions and reset', () => {
  for (const system of [false, true]) {
    assert.equal(resolveTheme({ ...defaults, mode: 'system' }, system).dark, system)
    assert.equal(resolveTheme({ ...defaults, mode: 'dark' }, system).dark, true)
    assert.equal(resolveTheme({ ...defaults, mode: 'light' }, system).dark, false)
  }
  const pinia = createPinia()
  setActivePinia(pinia)
  const s = useThemeStore()
  s.setRadius(defaults.radius)
  assert.deepEqual(s.overrides, { radius: defaults.radius })
  s.setMode('dark')
  s.setFontSize(16)
  s.setRadius(12)
  s.setDensity('loose')
  s.setPrimaryColor('#123456')
  s.setPreset(defaults.preset)
  assert.deepEqual(s.preferences, {
    ...defaults,
    mode: 'dark',
    fontSize: 16,
    radius: 12,
    density: 'loose',
    preset: defaults.preset,
    primaryColor: null,
  })
  s.resetTheme()
  assert.deepEqual(s.preferences, defaults)
  assert.deepEqual(s.overrides, {})
  disposePinia(pinia)
})

void test('component preferences merge, remove one, clear all and reset without leaking invalid values', () => {
  const pinia = createPinia()
  setActivePinia(pinia)
  const s = useThemeStore()
  s.setRadius(8)
  s.setComponents({ tableHeader: '#ABCDEF' })
  s.setComponents({ buttonRadius: 12 })
  assert.deepEqual(s.preferences.components, { tableHeader: '#ABCDEF', buttonRadius: 12 })
  assert.equal(s.resolved.tokens.components.header, '#ABCDEF')
  assert.equal(s.resolved.tokens.components.buttonRadius, 12)
  s.resetComponent('buttonRadius')
  assert.deepEqual(s.preferences.components, { tableHeader: '#ABCDEF' })
  s.setComponents({ buttonRadius: 999 })
  assert.deepEqual(s.preferences.components, { tableHeader: '#ABCDEF' })
  s.setComponents({})
  assert.deepEqual(s.overrides, { radius: 8 })
  s.setComponents({ buttonRadius: 0 })
  assert.equal(s.resolved.tokens.components.buttonRadius, 0)
  s.setComponents(undefined)
  assert.deepEqual(s.overrides, { radius: 8 })
  s.resetTheme()
  assert.deepEqual(s.preferences, defaults)
  disposePinia(pinia)
})

void test('独立主题支持个人覆盖和重置，退出时恢复全局偏好', () => {
  const pinia = createPinia()
  const s = useThemeStore(pinia)
  s.setMode('light')
  s.setPrimaryColor('#123456')
  const global = s.preferences
  const profile = { mode: 'dark', preset: 'industrial' } as const
  const leave = s.enterScope('layout:industrial', profile)
  assert.equal(s.resolved.dark, true)
  assert.equal(s.preferences.preset, profile.preset)
  assert.equal(s.preferences.primaryColor, null)
  s.setMode('light')
  s.setPrimaryColor('#456789')
  leave()
  assert.deepEqual(s.preferences, global)
  const exit = s.enterScope('layout:industrial', profile)
  assert.equal(s.preferences.mode, 'light')
  assert.equal(s.preferences.primaryColor, '#456789')
  s.resetTheme()
  assert.equal(s.preferences.mode, 'dark')
  assert.equal(s.preferences.primaryColor, null)
  exit()
  assert.deepEqual(s.preferences, global)
  disposePinia(pinia)
})

void test('独立主题存储、重置均不修改全局记录', () => {
  const storage = memoryStorage()
  const scoped = `${key}:layout:industrial`
  save(storage, { mode: 'light' }, true)
  save(storage, { mode: 'dark' }, true, scoped)
  assert.deepEqual(readOverrides(storage, scoped), { mode: 'dark' })
  save(storage, {}, true, scoped)
  assert.equal(storage.getItem(scoped), null)
  assert.deepEqual(readOverrides(storage), { mode: 'light' })
})

void test('首次显式选择默认模式仍会保存，再次点击不重新计算主题', () => {
  const pinia = createPinia()
  const store = useThemeStore(pinia)
  store.setMode(defaults.mode)
  assert.equal(store.overrides.mode, defaults.mode)
  const first = store.resolved
  store.setMode(defaults.mode)
  assert.equal(store.resolved, first)
  disposePinia(pinia)
})

void test('主题只写变更的变量并移除失效字段', () => {
  const values = new Map<string, string>()
  const writes: string[] = []
  const el = {
    style: {
      setProperty(name: string, value: string) {
        writes.push(name)
        values.set(name, value)
      },
      removeProperty: values.delete.bind(values),
    },
    classList: { toggle: () => false },
  } as unknown as HTMLElement
  applyTheme(el, { '--old': '1', '--keep': '3', '--color': 'red' })
  writes.length = 0
  applyTheme(el, { '--new': '2', '--keep': '3', '--color': 'blue' })
  assert.deepEqual(writes, ['--new', '--color'])
  assert.deepEqual(Object.fromEntries(values), { '--new': '2', '--keep': '3', '--color': 'blue' })
})
