/**
 * @file 同步目标元素的主题变量并清理过期值。
 * @author SGJ
 */
/** 保存上次写入的快照，旧内核重复设置相同值也会触发样式更新。 */
const applied = new WeakMap<HTMLElement, Readonly<Record<string, string>>>()

/** 将计算后的 CSS 变量与明暗类名应用到目标 DOM 元素，并清理上次残留的旧变量。 */
export function applyTheme(target: HTMLElement, variables: Readonly<Record<string, string>>): void {
  const previous = applied.get(target)
  for (const k of Object.keys(previous ?? {})) {
    if (!(k in variables)) {
      target.style.removeProperty(k)
    }
  }
  for (const [key, value] of Object.entries(variables)) {
    if (previous?.[key] !== value) target.style.setProperty(key, value)
  }
  target.classList.toggle('dark', variables['color-scheme'] === 'dark')
  applied.set(target, { ...variables })
}
