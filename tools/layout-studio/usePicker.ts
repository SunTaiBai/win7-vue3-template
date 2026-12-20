import { useEventListener } from '@vueuse/core'
import { onScopeDispose, ref } from 'vue'
const targets: Record<string, string> = {
  '.jsj-brand': '系统标题',
  '.jsj-menu button': '菜单项',
  '.jsj-tabs': '标签页',
  '.jsj-layout > aside': '侧边栏',
  '.jsj-body > header': '顶部导航',
  '.jsj-body > main': '内容区域',
  '.jsj-body > footer': '页脚',
  '.jsj-layout': '布局',
}
export function usePicker(root: () => HTMLElement | undefined, done: (area?: string) => void) {
  const picking = ref(false)
  let marked: HTMLElement | undefined
  function mark(el?: HTMLElement) {
    marked?.classList.remove('lab-picked')
    marked = el
    el?.classList.add('lab-picked')
  }
  function finish(area?: string) {
    picking.value = false
    mark()
    done(area)
  }
  function handle(event: MouseEvent) {
    if (!picking.value || !(event.target instanceof Element) || !root()?.contains(event.target))
      return
    for (const [selector, label] of Object.entries(targets)) {
      const el = event.target.closest<HTMLElement>(selector)
      if (!el) continue
      if (event.type === 'click') {
        event.preventDefault()
        event.stopImmediatePropagation()
        finish(label)
      } else mark(el)
      break
    }
  }
  useEventListener('mousemove', handle, true)
  useEventListener('click', handle, true)
  useEventListener('keydown', (e) => {
    if (e.key === 'Escape' && picking.value) finish()
  })
  onScopeDispose(() => mark())
  return { picking, finish }
}
