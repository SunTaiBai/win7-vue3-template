import { onBeforeUnmount, shallowReactive, watch } from 'vue'

import { tabs } from './tree'

import type { DockState } from './types'
import type { ShallowRef } from 'vue'

// 窗口句柄仅在本次会话中有效。重新载入时，同一棵树由主工作台按悬浮组合接管。
export function usePopouts(
  state: ShallowRef<DockState>,
  notify: (message: string) => void,
  returnToDock: (id: string) => void,
) {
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
    function close() {
      release()
      if (!floating) returnToDock(id)
    }
    popup.addEventListener('pagehide', close)
    targets.set(id, host)
    return true
  }
  watch(state, (s) => {
    if (!stops.size) return
    for (const [id, stop] of stops) {
      const frame = s.windows.find((f) => f.id === id)
      if (s.windows.some((f) => f.host === id)) continue
      if (!frame || frame.parked || !tabs(frame.tree).length) stop()
    }
  })
  window.addEventListener('pagehide', recallAll)
  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', recallAll)
    recallAll()
  })
  return { targets, show, recall, recallAll }
}
