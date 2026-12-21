/**
 * @file 浏览器存储接口与受限环境下的访问保护。
 * @author SGJ
 */
/** 主题存储所需的最小接口，可替换为内存实现。 */
export interface StoragePort {
  /** 读取字符串，键不存在时返回 null。 */
  getItem(key: string): string | null
  /** 按键保存已序列化的内容。 */
  setItem(key: string, value: string): void
  /** 移除记录，允许只支持读写的实现省略。 */
  removeItem?(key: string): void
}
/** 尝试取得本地存储，浏览器限制访问时返回 undefined。 */
export function browserStorage(): StoragePort | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}
