import { onBeforeUnmount, shallowReactive, watch } from 'vue'

import { allTabs } from './tree'

import type { DockState } from './types'
import type { ShallowRef } from 'vue'

// 只从用户的点击事件创建窗口。窗口句柄不序列化，重新载入后仍可在原位置访问面板。
export function usePopouts(state: ShallowRef<DockState>, notify: (message: string) => void) {
  const targets = shallowReactive(new Map<string, HTMLElement>())
  const stops = new Map<string, () => void>()
  function recall(id: string) {
    stops.get(id)?.()
  }
  function recallAll() {
    for (const stop of stops.values()) stop()
  }
  function show(id: string, title: string) {
    const old = targets.get(id)?.ownerDocument.defaultView
    if (old && !old.closed) {
      old.focus()
      return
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
    host.className = 'dk-root'
    host.style.overflow = 'auto'
    host.style.background = 'var(--dk-paper)'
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
      popup.removeEventListener('pagehide', release)
      theme.disconnect()
      styles.disconnect()
      stops.delete(id)
      targets.delete(id)
    }
    stops.set(id, () => {
      release()
      if (!popup.closed) popup.close()
    })
    popup.addEventListener('pagehide', release)
    targets.set(id, host)
  }
  watch(state, (s) => {
    if (!stops.size) return
    const alive = new Set(allTabs(s).map((t) => t.id))
    for (const id of stops.keys()) if (!alive.has(id)) recall(id)
  })
  window.addEventListener('pagehide', recallAll)
  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', recallAll)
    recallAll()
  })
  return { targets, show, recall, recallAll }
}
