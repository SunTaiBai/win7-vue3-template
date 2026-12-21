/**
 * @file 同步目标元素的主题变量并清理过期值。
 * @author SGJ
 */
/** 按元素记录上次写入的属性，便于下次删除已失效的变量。 */
const applied = new WeakMap<HTMLElement, string[]>()

/** 将计算后的 CSS 变量与明暗类名应用到目标 DOM 元素，并清理上次残留的旧变量。 */
export function applyTheme(target: HTMLElement, variables: Readonly<Record<string, string>>): void {
  for (const k of applied.get(target) ?? []) {
    if (!(k in variables)) {
      target.style.removeProperty(k)
    }
  }
  for (const [key, value] of Object.entries(variables)) {
    target.style.setProperty(key, value)
  }
  target.classList.toggle('dark', variables['color-scheme'] === 'dark')
  applied.set(target, Object.keys(variables))
}
