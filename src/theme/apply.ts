const applied = new WeakMap<HTMLElement, string[]>()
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
