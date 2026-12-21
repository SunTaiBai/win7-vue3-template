/**
 * @file 主题偏好的版本兼容、读取、写入和清除。
 * @author SGJ
 */
import themeConfig from '../../config/theme'
import { browserStorage } from '../utils/storage'
import { normalize, pickPreferences, record } from './preferences'

import type { StoragePort } from '../utils/storage'
import type { PreferenceOverrides } from './preferences'
import type { ThemePreferences } from './types'

/** 主题偏好在浏览器存储中的键名。 */
export const key = 'jsj:theme'

/**
 * 从存储端口读取并解析主题记录。
 * 获取存储本身就可能抛出异常；读取失败时禁止覆盖，坏 JSON 则可由下次有效操作修复。
 */
function readRecord(storage: StoragePort, storageKey: string): Record<string, unknown> {
  const raw = storage.getItem(storageKey)
  if (!raw) {
    return {}
  }
  try {
    const data: unknown = JSON.parse(raw)
    return record(data) ? data : {}
  } catch {
    return {}
  }
}

/** 判断存储记录的版本号是否受当前代码支持。 */
function supported(version: unknown): boolean {
  return version === undefined || version === 0 || version === 1
}

/** 按存储键读取独立偏好，兼容旧版完整记录，缺省键读取全局主题。 */
export function readOverrides(
  storage: StoragePort | undefined,
  storageKey = key,
): PreferenceOverrides {
  if (!storage) {
    return {}
  }
  try {
    const data = readRecord(storage, storageKey)
    if (!supported(data.version)) {
      return {}
    }
    if (data.version === 0) {
      if (typeof data.dark === 'boolean') {
        data.mode = data.dark ? 'dark' : 'light'
      }
      if (data.color !== undefined) {
        data.primaryColor = data.color
      }
    }
    return pickPreferences(data)
  } catch {
    return {}
  }
}

/** 首屏与运行时都通过此入口选择存储，关闭持久化时不访问 localStorage。 */
export function themeStorage(
  persist: boolean = themeConfig.persist,
  storage?: StoragePort,
): StoragePort | undefined {
  return persist ? (storage ?? browserStorage()) : undefined
}

/** 从存储恢复完整的主题偏好，缺失字段回退到默认配置。 */
export function restore(
  storage?: StoragePort,
  persist: boolean = themeConfig.persist,
): ThemePreferences {
  return normalize(readOverrides(themeStorage(persist, storage)))
}

/** 仅写入指定作用域的用户偏好，无覆盖时清除对应记录，无法保存时返回 false。 */
export function save(
  storage: StoragePort | undefined,
  preferences: Partial<ThemePreferences>,
  persist: boolean = themeConfig.persist,
  storageKey = key,
): boolean {
  if (!persist || !storage) {
    return false
  }
  try {
    // 写入和重置前都要复核版本，以保护另一个标签页写入的新版数据。
    if (!supported(readRecord(storage, storageKey).version)) {
      return false
    }
    const changes = pickPreferences(preferences)
    if (!Object.keys(changes).length && storage.removeItem) {
      storage.removeItem(storageKey)
    } else {
      storage.setItem(storageKey, JSON.stringify({ version: 1, ...changes }))
    }
    return true
  } catch {
    return false
  }
}
