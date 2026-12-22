/**
 * @file 从实际布局拾取背景编辑区域并清理高亮。
 * @author SGJ
 */
import { ref, watch } from 'vue'
/** 按匹配优先级排列的布局选择器和区域名称。 */
const targets: Record<string, string> = {
  '.jsj-brand': '系统标题',
  '.jsj-menu button': '菜单项',
  '.jsj-flyout': '弹出菜单容器',
  '.jsj-tabs': '标签页',
  '.jsj-layout > aside': '侧边栏',
  '.jsj-layout > header': '顶部导航',
  '.jsj-body > main': '内容区域',
  '.jsj-body > footer': '页脚',
  '.jsj-layout': '布局',
}
/** 在指定布局内捕获指针操作，支持按 Esc 取消。 */
export function usePicker(
  root: () => HTMLElement | undefined,
  done: (area?: string, state?: string, menuKey?: string) => void,
) {
  /** 仅在拾取期间拦截布局内的点击事件。 */
  const picking = ref(false)
  /** 当前高亮元素，切换或退出时移除标记。 */
  let marked: HTMLElement | undefined
  /** 移除上一个目标的高亮，再标记当前目标。 */
  function mark(el?: HTMLElement) {
    if (marked === el) return
    marked?.classList.remove('lab-picked')
    marked = el
    el?.classList.add('lab-picked')
  }
  /** 退出拾取并回传区域名，取消时不传名称。 */
  function finish(area?: string, state?: string, menuKey?: string) {
    picking.value = false
    mark()
    done(area, state, menuKey)
  }
  /** 移动时高亮命中区域，点击时拦截原操作并确认。 */
  function handle(event: MouseEvent) {
    if (!(event.target instanceof Element) || !root()?.contains(event.target)) return mark()
    for (const [selector, label] of Object.entries(targets)) {
      const el = event.target.closest<HTMLElement>(selector)
      if (!el) continue
      if (event.type === 'click') {
        event.preventDefault()
        event.stopImmediatePropagation()
        const zone =
          label === '菜单项'
            ? el.closest<HTMLElement>('[data-menu-area]')?.dataset.menuArea
            : undefined
        const name =
          zone === 'topMenu'
            ? '顶部菜单'
            : zone === 'sideMenu'
              ? '侧边菜单'
              : zone === 'popupMenu'
                ? '弹出菜单'
                : label
        const state = el.dataset.state
        finish(
          name,
          state === 'active'
            ? '选中'
            : state === 'disabled'
              ? '禁用'
              : state === 'hover'
                ? '悬停'
                : '普通',
          el.dataset.menuKey,
        )
      } else mark(el)
      break
    }
  }
  /** 全局捕获只在拾取期间启用，退出拾取或卸载布局时统一释放。 */
  watch(picking, (active, _, cleanup) => {
    if (!active) return
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish()
    }
    window.addEventListener('mousemove', handle, true)
    window.addEventListener('click', handle, true)
    window.addEventListener('keydown', cancel, true)
    cleanup(() => {
      // Chromium 72 会忽略 addEventListener 的 signal，需按相同捕获阶段显式解绑。
      window.removeEventListener('mousemove', handle, true)
      window.removeEventListener('click', handle, true)
      window.removeEventListener('keydown', cancel, true)
      mark()
    })
  })
  return { picking, finish }
}
