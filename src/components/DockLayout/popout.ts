import { onBeforeUnmount, shallowReactive } from 'vue'

// 窗口句柄仅在本次会话中有效。重新载入时，同一棵树由主工作台按悬浮组合接管。
export function usePopouts(
  notify: (message: string) => void,
  returnToDock: (id: string) => void,
  dismiss: (id: string) => Promise<boolean>,
) {
  // 副屏的生命周期独立于布局树，移走最后一个面板后仍能接收拖放和撤销。
  const targets = shallowReactive(new Map<string, HTMLElement>())
  const stops = new Map<string, (restore?: boolean) => void>()
  function recall(id: string) {
    stops.get(id)?.(true)
  }
  function recallAll() {
    for (const stop of stops.values()) stop()
  }
  function show(id: string, title: string, floating = false) {
    const old = targets.get(id)?.ownerDocument.defaultView
    if (old && !old.closed) {
      old.focus()
      return true
    }
    const popup = window.open('', '_blank', 'popup,width=900,height=600')
    if (!popup) {
      notify('浏览器拦截了新窗口，请允许此站点弹出窗口')
      return
    }
    const doc = popup.document
    doc.title = title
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
    stops.set(id, (restore = false) => {
      release()
      if (!popup.closed) popup.close()
      if (restore && !floating) returnToDock(id)
    })
    const close = () => void onDismiss()
    async function onDismiss() {
      // 浏览器关闭时先处理内容，再释放挂载点，避免组件短暂出现在主屏。
      try {
        if (!(await dismiss(id))) notify('独立窗口中的组件未能关闭，已在工作台保留')
      } catch {
        notify('关闭检查失败，已在工作台保留独立窗口中的组件')
      } finally {
        release()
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
  return { targets, show, recall, recallAll }
}
