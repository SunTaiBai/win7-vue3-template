/**
 * @file 图库与表单选择器共用的本地收藏和最近使用记录。
 * @author SGJ
 */
import { computed, shallowRef } from 'vue'

import { browserStorage } from '@/core/utils/storage'

import { iconSetOf } from './names'

import type { StoragePort } from '@/core/utils/storage'

const key = 'jsj:icons:v1'
const limit = 50
function valid(name: unknown): name is string {
  return typeof name === 'string' && !!iconSetOf(name)
}

function read(storage?: StoragePort) {
  const favorites = new Map<string, string>()
  const recent = new Set<string>()
  try {
    const data = JSON.parse(storage?.getItem(key) ?? '{}') as {
      favorites?: unknown
      recent?: unknown
    }
    if (Array.isArray(data.favorites)) {
      for (const item of data.favorites) {
        if (Array.isArray(item) && valid(item[0]) && typeof item[1] === 'string') {
          favorites.set(item[0], item[1])
        }
      }
    }
    if (Array.isArray(data.recent)) {
      for (const name of data.recent) {
        if (valid(name)) {
          recent.add(name)
        }
        if (recent.size === limit) {
          break
        }
      }
    }
  } catch {
    // 旧记录损坏或禁用存储时仍可在当前页面使用。
  }
  return { favorites, recent: [...recent] }
}

export function createIconCollection(storage?: StoragePort) {
  const initial = read(storage)
  const favorites = shallowRef(initial.favorites)
  const recent = shallowRef(initial.recent)
  const groups = computed(() => [...new Set(favorites.value.values())].filter(Boolean))

  function save() {
    try {
      storage?.setItem(
        key,
        JSON.stringify({ favorites: [...favorites.value], recent: recent.value }),
      )
    } catch {
      // 配额不足时保留内存中的操作结果。
    }
  }

  /** 空字符串表示未分组，null 表示取消收藏。 */
  function favorite(name: string, group: string | null) {
    if (!valid(name)) {
      return
    }
    const next = new Map(favorites.value)
    if (group === null) {
      next.delete(name)
    } else {
      next.set(name, group.trim())
    }
    favorites.value = next
    save()
  }
  function remember(name: string) {
    if (!valid(name) || recent.value[0] === name) {
      return
    }
    recent.value = [name, ...recent.value.filter((item) => item !== name)].slice(0, limit)
    save()
  }
  function clearRecent() {
    recent.value = []
    save()
  }
  return { favorites, recent, groups, favorite, remember, clearRecent }
}

export const iconCollection = createIconCollection(browserStorage())
