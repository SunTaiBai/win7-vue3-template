import { computed, onBeforeUnmount, shallowReactive } from 'vue'

import type { DockProps, DockScreen } from '../types'

// 只在当前会话持有浏览器句柄。布局操作统一由 windows/actions 管理。
export function usePopouts(
  notify: (message: string) => void,
  props: DockProps,
  dismiss: (id: string) => Promise<boolean>,
) {
  // 副屏的生命周期独立于布局树，移走最后一个面板后仍能接收拖放和撤销。
  const targets = shallowReactive(new Map<string, HTMLElement>())
  const limit = computed(() =>
    Number.isSafeInteger(props.maxWindows) ? Math.max(0, props.maxWindows ?? 1) : 1,
  )
  const stops = new Map<string, () => void>()
  function release(id: string) {
    stops.get(id)?.()
  }
  function recallAll() {
    for (const stop of stops.values()) stop()
  }
  function show({ id, title, width = 900, height = 600 }: DockScreen) {
    const old = targets.get(id)?.ownerDocument.defaultView
    if (old && !old.closed) {
      old.focus()
      return true
    }
    if (targets.size >= limit.value) return false
    const popup = window.open(
      '',
      '_blank',
      `popup,width=${Math.round(width)},height=${Math.round(height)}`,
    )
    if (!popup) {
      notify('浏览器拦截了新窗口，请允许此站点弹出窗口')
      return
    }
    const doc = popup.document
    doc.title = title || '独立工作区'
    doc.documentElement.lang = document.documentElement.lang
    const base = doc.createElement('base')
    base.href = document.baseURI
    doc.head.append(base)
    const app = doc.createElement('div')
    app.id = 'app'
    app.style.height = '100vh'
    const host = doc.createElement('div')
    host.className = 'dk-root dk-popout'
    app.append(host)
    doc.body.append(app)
    const syncTheme = () => {
      doc.documentElement.style.cssText = document.documentElement.style.cssText
      doc.documentElement.className = document.documentElement.className
    }
    const syncStyles = () => {
      doc.head.querySelectorAll('style,link[rel="stylesheet"]').forEach((n) => n.remove())
      for (const node of document.head.querySelectorAll('style,link[rel="stylesheet"]'))
        doc.head.append(node.cloneNode(true))
    }
    syncStyles()
    syncTheme()
    const theme = new MutationObserver(syncTheme),
      styles = new MutationObserver(syncStyles)
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'class'],
    })
    styles.observe(document.head, { childList: true })
    const release = () => {
      popup.removeEventListener('pagehide', close)
      theme.disconnect()
      styles.disconnect()
      stops.delete(id)
      targets.delete(id)
    }
    stops.set(id, () => {
      release()
      if (!popup.closed) popup.close()
    })
    const close = () => void onDismiss()
    async function onDismiss() {
      // 关闭检查可能异步返回。释放浏览器句柄后，受保护的面板仍归原副屏所有。
      release()
      try {
        if (!(await dismiss(id)) && !targets.has(id))
          notify('副屏内容受保护，已保留，可在「副屏」中重新打开')
      } catch {
        notify('关闭检查失败，已保留副屏内容')
      }
    }
    popup.addEventListener('pagehide', close, { once: true })
    targets.set(id, host)
    return true
  }
  window.addEventListener('pagehide', recallAll)
  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', recallAll)
    recallAll()
  })
  return { targets, limit, show, release, recallAll }
}
