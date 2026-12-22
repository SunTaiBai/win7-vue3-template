import type { Surface } from '../canvas/surface'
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
  copy.classList.add('dk-moving', 'dk-mirror')
  if (typeof copy.inert === 'boolean') copy.inert = true
  else {
    // Chromium 72 不支持 inert。镜像既不接收鼠标，也不进入键盘焦点顺序。
    copy
      .querySelectorAll('a[href], button, input, select, textarea, [tabindex], [contenteditable]')
      .forEach((el) => el.setAttribute('tabindex', '-1'))
  }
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

// 捕获指针后，即使越过浏览器边界，事件仍相对于起始窗口。各屏只在滚动或缩放时重新测量。
export function startFloatDrag(
  host: HTMLElement,
  canvases: Iterable<{ plane: HTMLElement; surface: Surface }>,
  box: Rect,
  grab: { offsetX: number; offsetY: number },
) {
  host.classList.add('dk-moving')
  const views = Array.from(canvases, ({ plane, surface }) => {
    const doc = plane.ownerDocument
    const win = doc.defaultView ?? window
    const stage = plane.parentElement ?? plane
    let element = host.parentElement === plane ? host : undefined
    let area = measureArea(stage, win)
    function measure(event: Event) {
      if (event.type === 'scroll' && event.target !== stage && event.target !== doc) return
      area = measureArea(stage, win)
    }
    doc.addEventListener('scroll', measure, true)
    win.addEventListener('resize', measure)
    return {
      surface,
      stage,
      get area() {
        return area
      },
      draw(frame: Rect, foreground: Rect | undefined, dockable: boolean) {
        const position = floatPosition(frame, area, foreground)
        if (!position && !element) return
        element ??= mirror(host, plane)
        element.classList.toggle('dk-docking', dockable)
        if (element !== host) element.classList.toggle('dk-dragging', dockable)
        const dx = position ? position.x + area.scrollX - box.x : -box.x - box.w - 64
        const dy = position ? position.y + area.scrollY - box.y : 0
        const transform = `translate3d(${dx}px, ${dy}px, 0)`
        if (element.style.transform !== transform) element.style.transform = transform
      },
      dispose() {
        doc.removeEventListener('scroll', measure, true)
        win.removeEventListener('resize', measure)
        if (element !== host) element?.remove()
      },
    }
  })
  const origin = views.find((v) => v.stage.ownerDocument === host.ownerDocument)
  return {
    follow(event: PointerEvent, dockable: boolean) {
      if (!origin) return
      const x = origin.area.x + event.clientX - origin.area.left
      const y = origin.area.y + event.clientY - origin.area.top
      const contains = ({ area }: (typeof views)[number]) =>
        x >= area.x && x < area.x + area.w && y >= area.y && y < area.y + area.h
      const receiver = contains(origin) ? origin : views.find(contains)
      const frame = { x: x - grab.offsetX, y: y - grab.offsetY, w: box.w, h: box.h }
      for (const view of views) {
        view.draw(frame, view === receiver ? undefined : receiver?.area, dockable)
      }
      if (!receiver || receiver === origin) return
      const { area, stage, surface } = receiver
      return {
        stage,
        surface,
        clientX: x - area.x + area.left,
        clientY: y - area.y + area.top,
      }
    },
    dispose() {
      for (const view of views) view.dispose()
      host.classList.remove('dk-moving', 'dk-docking')
      host.style.removeProperty('transform')
    },
  }
}
