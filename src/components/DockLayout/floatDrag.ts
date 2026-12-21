import type { Rect } from './types'

// 接收窗口只展示一个不可交互的副本。业务组件始终只有一份，松手才通过 Teleport 换窗。
function mirror(host: HTMLElement, plane: HTMLElement) {
  const copy = plane.ownerDocument.importNode(host, true)
  copy.classList.add('dk-mirror')
  copy.inert = true
  copy.setAttribute('aria-hidden', 'true')
  copy.querySelectorAll('iframe, object, embed, script, audio, video').forEach((el) => el.remove())
  copy.querySelectorAll('[autofocus], [name]').forEach((el) => {
    el.removeAttribute('autofocus')
    el.removeAttribute('name')
  })
  const originals = host.querySelectorAll('canvas')
  copy.querySelectorAll('canvas').forEach((canvas, i) => {
    const original = originals[i]
    if (original?.width && original.height) canvas.getContext('2d')?.drawImage(original, 0, 0)
  })
  plane.append(copy)
  const scrollers = host.querySelectorAll('.dk-body, .dk-tabs')
  copy.querySelectorAll('.dk-body, .dk-tabs').forEach((el, i) => {
    const original = scrollers[i]
    if (original) el.scrollTo(original.scrollLeft, original.scrollTop)
  })
  return copy
}

export function startFloatDrag(
  data: DataTransfer,
  host: HTMLElement,
  canvases: Iterable<{ plane: HTMLElement }>,
  box: Rect,
  grab: { offsetX: number; offsetY: number },
) {
  // 系统会强制降低拖影的不透明度。原生拖放仅负责跨文档传输，浮窗由工作区绘制。
  const blank = host.ownerDocument.createElement('canvas')
  blank.width = blank.height = 1
  data.setDragImage(blank, 0, 0)
  host.classList.add('dk-moving')
  const views = Array.from(canvases, ({ plane }) => {
    const doc = plane.ownerDocument
    let element = host.parentElement === plane ? host : undefined
    let bounds = plane.getBoundingClientRect()
    function measure() {
      bounds = plane.getBoundingClientRect()
    }
    function follow(event: DragEvent) {
      for (const view of views) {
        if (view.plane === plane) view.move(event.clientX - bounds.left, event.clientY - bounds.top)
        else view.hide()
      }
    }
    doc.addEventListener('dragenter', follow, true)
    doc.addEventListener('dragover', follow, true)
    doc.addEventListener('scroll', measure, true)
    doc.defaultView?.addEventListener('resize', measure)
    return {
      plane,
      move(x: number, y: number) {
        element ??= mirror(host, plane)
        element.style.transform = `translate3d(${x - grab.offsetX - box.x}px, ${y - grab.offsetY - box.y}px, 0)`
      },
      hide() {
        if (element) element.style.transform = 'translate3d(-200vw, -200vh, 0)'
      },
      dispose() {
        doc.removeEventListener('dragenter', follow, true)
        doc.removeEventListener('dragover', follow, true)
        doc.removeEventListener('scroll', measure, true)
        doc.defaultView?.removeEventListener('resize', measure)
        if (element !== host) element?.remove()
      },
    }
  })
  return () => {
    for (const view of views) view.dispose()
    host.classList.remove('dk-moving')
    host.style.removeProperty('transform')
  }
}
