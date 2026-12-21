import type { Rect } from '../types'

function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

// 只在松手时约束边界。拖动时保留负坐标，让相邻工作区各自裁出同一个窗口的一部分。
export function floatPosition(frame: Rect, area: Rect, foreground?: Rect) {
  if (!overlaps(frame, area) || (foreground && overlaps(area, foreground))) return
  return { x: frame.x - area.x, y: frame.y - area.y }
}

function measureArea(stage: HTMLElement, win: Window) {
  const rect = stage.getBoundingClientRect()
  const border = Math.max(0, (win.outerWidth - win.innerWidth) / 2)
  const top = Math.max(0, win.outerHeight - win.innerHeight - border)
  return {
    x: win.screenX + border + rect.left,
    y: win.screenY + top + rect.top,
    w: stage.clientWidth,
    h: stage.clientHeight,
    left: rect.left,
    top: rect.top,
    scrollX: stage.scrollLeft,
    scrollY: stage.scrollTop,
  }
}

// 接收窗口只展示一个不可交互的副本。业务组件始终只有一份，松手才通过 Teleport 换窗。
function mirror(host: HTMLElement, plane: HTMLElement) {
  const copy = plane.ownerDocument.importNode(host, true)
  copy.classList.add('dk-mirror')
  copy.inert = true
  copy.setAttribute('aria-hidden', 'true')
  // 主副屏可能使用不同的响应式字号，拖动期间两侧的标题和内容必须对齐。
  const style = host.ownerDocument.defaultView?.getComputedStyle(host)
  if (style) {
    copy.style.fontSize = style.fontSize
    copy.style.fontFamily = style.fontFamily
    copy.style.setProperty('--dk-head', style.getPropertyValue('--dk-head'))
  }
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
    const win = doc.defaultView ?? window
    const stage = plane.parentElement ?? plane
    let element = host.parentElement === plane ? host : undefined
    let area = measureArea(stage, win)
    function measure(event: Event) {
      if (event.type === 'scroll' && event.target !== stage && event.target !== doc) return
      area = measureArea(stage, win)
    }
    function follow(event: DragEvent) {
      // 以当前浏览器提供的客户区坐标定位指针，同一屏幕坐标投影到所有相邻工作区。
      const frame = {
        x: area.x + event.clientX - area.left - grab.offsetX,
        y: area.y + event.clientY - area.top - grab.offsetY,
        w: box.w,
        h: box.h,
      }
      for (const view of views) view.draw(frame, view.plane === plane ? undefined : area)
    }
    doc.addEventListener('dragenter', follow, true)
    doc.addEventListener('dragover', follow, true)
    doc.addEventListener('scroll', measure, true)
    win.addEventListener('resize', measure)
    return {
      plane,
      draw(frame: Rect, foreground?: Rect) {
        const position = floatPosition(frame, area, foreground)
        if (!position && !element) return
        element ??= mirror(host, plane)
        const dx = position ? position.x + area.scrollX - box.x : -box.x - box.w - 64
        const dy = position ? position.y + area.scrollY - box.y : 0
        const transform = `translate3d(${dx}px, ${dy}px, 0)`
        if (element.style.transform !== transform) element.style.transform = transform
      },
      dispose() {
        doc.removeEventListener('dragenter', follow, true)
        doc.removeEventListener('dragover', follow, true)
        doc.removeEventListener('scroll', measure, true)
        win.removeEventListener('resize', measure)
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
