export interface StoragePort {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem?(key: string): void
}
export function browserStorage(): StoragePort | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}
