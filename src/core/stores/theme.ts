/**
 * @file 管理全局和独立作用域的主题偏好及持久化。
 * @author SGJ
 */
import { usePreferredDark } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, hasInjectionContext, inject, shallowReactive } from 'vue'

import { resolveTheme } from '@/core/theme'
import { normalize, pickPreferences } from '@/core/theme/preferences'
import { themePersistenceKey } from '@/core/theme/scope'
import { key, readOverrides, save, themeStorage } from '@/core/theme/storage'

import type { ThemePreferences as P } from '@/core/theme'
import type { PreferenceOverrides } from '@/core/theme/preferences'

/** 管理全局及独立主题，始终读写最近进入且未退出的作用域。 */
export const useThemeStore = defineStore('theme', () => {
  /** 关闭持久化时不访问浏览器存储。 */
  const storage =
    !hasInjectionContext() || inject(themePersistenceKey, true) ? themeStorage() : undefined
  /** 系统深色偏好，仅跟随系统模式使用。 */
  const system = usePreferredDark()
  // 每个作用域只保存用户改过的字段。关闭持久化时仍可在本次会话内切换。
  const profiles = shallowReactive(
    new Map<string, PreferenceOverrides>([[key, readOverrides(storage)]]),
  )
  /** 按进入顺序保留尚未退出的作用域。 */
  const scopes = shallowReactive<
    {
      /** 隔离不同作用域的持久化键。 */
      storageKey: string
      /** 当前作用域未被用户覆盖时采用的完整偏好。 */
      defaults: P
    }[]
  >([])
  /** 栈顶作用域优先，栈空时回到全局。 */
  const active = computed(() => scopes[scopes.length - 1])
  /** 当前作用域中用户明确设置的字段。 */
  const overrides = computed({
    /** 读取当前作用域明确修改过的字段。 */
    get: () => profiles.get(active.value?.storageKey ?? key) ?? {},
    /** 同步更新当前作用域的内存记录与持久化记录。 */
    set(changes: PreferenceOverrides) {
      const storageKey = active.value?.storageKey ?? key
      profiles.set(storageKey, changes)
      save(storage, changes, undefined, storageKey)
    },
  })
  /** 以当前作用域默认值补齐未指定的偏好。 */
  const preferences = computed(() => normalize(overrides.value, undefined, active.value?.defaults))
  /** 同时驱动页面 CSS 变量和组件主题的解析结果。 */
  const resolved = computed(() =>
    resolveTheme(preferences.value, preferences.value.mode === 'system' && system.value),
  )

  /** 进入命名作用域并返回可重复调用的退出函数，退出时仅移除本次登记。 */
  function enterScope(name: string, defaults: PreferenceOverrides) {
    const storageKey = `${key}:${name}`
    if (!profiles.has(storageKey)) profiles.set(storageKey, readOverrides(storage, storageKey))
    const scope = { storageKey, defaults: normalize(defaults) }
    scopes.push(scope)
    /** 按实例移除，避免先卸载的布局误弹出后进入的作用域。 */
    return () => {
      const index = scopes.indexOf(scope)
      if (index >= 0) scopes.splice(index, 1)
    }
  }

  /** 合并并校验偏好，移除值为 undefined 的覆盖项。 */
  function update(patch: PreferenceOverrides) {
    // 只比较已保存的覆盖，首次主动选择与项目默认相同的值仍须记住。
    const keys = Object.keys(patch) as (keyof PreferenceOverrides)[]
    if (keys.every((key) => patch[key] === overrides.value[key])) return
    overrides.value = pickPreferences({ ...overrides.value, ...patch })
  }

  // 非空对象仅更新指定字段，传入 {} 或 undefined 保留旧版的全部撤销行为。
  function setComponents(components?: P['components']) {
    const next =
      components && Object.keys(components).length
        ? { ...overrides.value.components, ...components }
        : undefined
    update({ components: next })
  }

  /** 撤销单个组件字段，保留其他组件设置。 */
  function resetComponent(key: keyof NonNullable<P['components']>) {
    setComponents({ [key]: undefined })
  }

  return {
    enterScope,
    overrides,
    preferences,
    resolved,
    /** 替换按明暗模式保存的高级样式覆盖。 */
    setEdits: (edits: P['edits']) => update({ edits }),
    /** 选择浅色、深色或跟随系统。 */
    setMode: (mode: P['mode']) => update({ mode }),
    /** 切换皮肤并清除自定义主色，使新皮肤原色生效。 */
    setPreset: (preset: P['preset']) => update({ preset, primaryColor: undefined }),
    /** 设置六位十六进制主色，传 null 恢复皮肤原色。 */
    setPrimaryColor: (primaryColor: P['primaryColor']) => update({ primaryColor }),
    /** 更新全局控件圆角，单位为像素。 */
    setRadius: (radius: number) => update({ radius }),
    /** 更新基础字号，单位为像素。 */
    setFontSize: (fontSize: number) => update({ fontSize }),
    /** 切换控件高度档位。 */
    setDensity: (density: P['density']) => update({ density }),
    setComponents,
    resetComponent,
    /** 仅清空当前作用域的用户覆盖，恢复其默认偏好。 */
    resetTheme: () => {
      overrides.value = {}
    },
  }
})
