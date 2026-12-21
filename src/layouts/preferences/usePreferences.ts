/**
 * @file 在当前会话内恢复和保存分模式布局偏好。
 * @author SGJ
 */
import { computed, ref, shallowRef, watch } from 'vue'

import { access, displayConfig, type Draft, type Preferences } from './access'

import type { LayoutProject } from '../project'
import type { LayoutConfig } from '../types'

/** 根据应用配置和权限恢复当前会话的分模式偏好。 */
export function usePreferences(
  base: () => LayoutConfig | undefined,
  options: () => Preferences | undefined,
  project?: () => LayoutProject | undefined,
) {
  /** 按最新开放范围重新计算访问策略。 */
  const policy = computed(() => access(options()))
  /** 存储不可用时仍允许本次页面内编辑。 */
  const saved = ref(true)
  /** 创建仅含初始模式的空草稿。 */
  const initial = (): Draft => ({ mode: base()?.mode ?? 'sidebar', configs: {} })
  /** 按模式保存个人编辑快照，更新时整体替换。 */
  const draft = shallowRef(initial())
  /** 切换存储键时重新加载对应会话。 */
  const key = computed(() => policy.value.storageKey)
  watch(
    [key, () => base()?.mode],
    ([k]) => {
      saved.value = true
      draft.value = initial()
      if (!k) return
      try {
        const value = JSON.parse(sessionStorage.getItem(k) ?? 'null')
        if (value?.configs && typeof value.configs === 'object') draft.value = value
      } catch {
        saved.value = false
      }
    },
    { immediate: true },
  )
  /** 合并基础配置与有权恢复的草稿，供布局直接渲染。 */
  const config = computed(() => displayConfig(base() ?? {}, draft.value, options(), project?.()))
  /** 立即应用草稿，配置存储键时同步保存，null 表示清除。 */
  function update(value: Draft | null) {
    draft.value = value ?? initial()
    if (!key.value) return
    try {
      if (value)
        sessionStorage.setItem(
          key.value,
          JSON.stringify(value, (k, v) => {
            // 刷新后临时地址会失效。仅跳过包含临时图片的背景，其他区域照常保存。
            if (
              (k === 'background' || k === 'collapsedBackground') &&
              Array.isArray(v) &&
              v.some((layer) => String(layer?.image).startsWith('blob:'))
            )
              return undefined
            return v
          }),
        )
      else sessionStorage.removeItem(key.value)
      saved.value = true
    } catch {
      saved.value = false
    }
  }
  return { draft, config, policy, saved, update }
}
