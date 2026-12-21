import { computed, onBeforeUnmount, shallowRef, watch } from 'vue'

import { clamp, fit, minimum, ratios, resize } from '../layout/geometry'
import { allNodes, copy, locate, tabs, uid } from '../layout/tree'
import { startFloatDrag } from './floatDrag'

import type { Layer, Surface } from '../canvas/surface'
import type { Bar } from '../layout/geometry'
import type { Anchor, Position, Rect } from '../types'
import type { DockController } from '../workspace/controller'
import type { Ref } from 'vue'

interface Drop {
  box: Rect
  moving?: Rect
  dockable?: boolean
  anchor?: Anchor
  reorder?: string
  guide?: Rect
}
// 指针拖动只更新标题的位置，原生跨窗拖动则直接让浏览器携带标题。
function dragTitle(host: HTMLElement, text: string) {
  const doc = host.ownerDocument
  const el = doc.createElement('div')
  el.className = 'dk-drag-title'
  el.textContent = text
  el.setAttribute('aria-hidden', 'true')
  host.append(el)
  const width = el.offsetWidth,
    height = el.offsetHeight
  return {
    el,
    follow({ clientX: x, clientY: y }: MouseEvent) {
      const left =
        x + width + 16 <= doc.documentElement.clientWidth ? x + 14 : Math.max(0, x - width - 14)
      const top =
        y + height + 20 <= doc.documentElement.clientHeight ? y + 18 : Math.max(0, y - height - 12)
      el.style.transform = `translate3d(${left}px, ${top}px, 0)`
    },
  }
}
const inside = (r: Rect, x: number, y: number) =>
  x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
function half(r: Rect, side: Position): Rect {
  const { x, y, w, h } = r
  if (side === 'center') return { x, y, w, h }
  if (side === 'top' || side === 'bottom')
    return { x, y: side === 'top' ? y : y + h / 2, w, h: h / 2 }
  return { x: side === 'left' ? x : x + w / 2, y, w: w / 2, h }
}
function edge(r: Rect, x: number, y: number, d: number): Position | undefined {
  const distances = [x - r.x, r.x + r.w - x, y - r.y, r.y + r.h - y]
  const min = Math.min(...distances)
  return min <= d
    ? (['left', 'right', 'top', 'bottom'] as const)[distances.indexOf(min)]
    : undefined
}
export function useGesture(
  dock: DockController,
  surface: Surface,
  stage: Ref<HTMLElement | undefined>,
) {
  const { state, locked, panels, transfer } = dock
  const drop = shallowRef<Drop>()
  let badge: ReturnType<typeof dragTitle> | undefined
  let moving: HTMLElement | undefined
  let stopFloatDrag: (() => void) | undefined
  let cancel: (() => void) | undefined
  onBeforeUnmount(() => cancel?.())
  watch(
    dock.ready,
    (ready) => {
      if (!ready) cancel?.()
    },
    { flush: 'sync' },
  )
  function track(
    start: PointerEvent,
    update: (dx: number, dy: number, e: PointerEvent) => void,
    finish?: () => void,
  ) {
    if (cancel || locked.value || surface.value.expanded || start.button !== 0) return
    const win = stage.value?.ownerDocument.defaultView ?? window
    const before = state.value
    let moved = false
    function move(e: PointerEvent) {
      if (e.pointerId !== start.pointerId) return
      const dx = e.clientX - start.clientX,
        dy = e.clientY - start.clientY
      if (!moved && Math.hypot(dx, dy) < 4) return
      moved = true
      e.preventDefault()
      update(dx, dy, e)
    }
    const suppress = (e: MouseEvent) => {
      e.stopImmediatePropagation()
      e.preventDefault()
    }
    function end(accept = false) {
      win.removeEventListener('pointermove', move)
      win.removeEventListener('pointerup', up)
      win.removeEventListener('pointercancel', abort)
      win.removeEventListener('blur', abort)
      win.removeEventListener('keydown', key)
      cancel = undefined
      if (moved) {
        win.addEventListener('click', suppress, true)
        win.setTimeout(() => win.removeEventListener('click', suppress, true), 0)
        if (!accept) state.value = before
        else if (finish) finish()
        else dock.commit(state.value, before)
      }
      if (finish && moved) clearPreview()
    }
    function abort() {
      end()
    }
    function up(e: PointerEvent) {
      if (e.pointerId === start.pointerId) end(true)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') abort()
    }
    cancel = abort
    win.addEventListener('pointermove', move)
    win.addEventListener('pointerup', up)
    win.addEventListener('pointercancel', abort)
    win.addEventListener('blur', abort)
    win.addEventListener('keydown', key)
  }
  function divide(e: PointerEvent, bars: Bar[], layer: Layer) {
    if (bars.every((b) => b.disabled)) return
    const before = state.value
    track(e, (dx, dy) => {
      const values = ratios(bars, dx, dy, layer.bars)
      const next = copy(before)
      for (const node of allNodes(next))
        if ('axis' in node) node.ratio = values.get(node.id) ?? node.ratio
      state.value = next
    })
  }
  function stretch(e: PointerEvent, layer: Layer, dir: string) {
    const f = layer.frame
    if (!f || !dock.allowed(f.id, 'resize')) return
    const min = minimum(f.tree, panels.value)
    const before = state.value
    track(e, (dx, dy) => {
      const next = copy(before)
      const frame = locate(next, f.id).frame
      const size = dock.viewport(surface.value.id)
      if (frame) Object.assign(frame, resize(layer.box, dir, dx, dy, size.w, size.h, min))
      state.value = next
    })
  }

  const native = computed(() => dock.popouts.targets.size > 0)
  const type = 'application/x-jsj-dock'
  function startPoint(event: MouseEvent, id: string) {
    const el = stage.value
    if (!el || !dock.allowed(id, 'move')) return
    const { node, tab, frame } = locate(state.value, id)
    if (!node) return
    const { layers } = surface.value
    const start =
      frame && node === frame.tree && (!tab || tabs(node).length === 1)
        ? layers.find((l) => l.frame === frame)?.box
        : undefined
    const bounds = el.getBoundingClientRect()
    return {
      id,
      source: surface.value.id,
      token: uid(),
      label: dock.selected(id).map(dock.title).join(' · '),
      floating:
        start && frame && !frame.parked
          ? { id: frame.id, box: start, dockable: !!frame.dockable }
          : undefined,
      offsetX: start ? event.clientX - bounds.left + el.scrollLeft - start.x : dock.rect(id).w / 2,
      offsetY: start ? event.clientY - bounds.top + el.scrollTop - start.y : 16,
    }
  }
  // 两种拖动方式共用目标命中逻辑。坐标总是相对接收窗口，不依赖屏幕位置或缩放比例。
  function project(
    event: MouseEvent,
    source: NonNullable<typeof transfer.value>,
  ): Drop | undefined {
    const el = stage.value
    const { layers, rootBox, id: destination } = surface.value
    const { id } = source
    if (!el || !dock.allowed(id, 'move')) return
    const canFloat = dock.allowed(id, 'float')
    if (destination && !canFloat) return
    const { node, tab, frame } = locate(state.value, id)
    if (!node) return
    const bounds = el.getBoundingClientRect()
    const x = event.clientX - bounds.left + el.scrollLeft,
      y = event.clientY - bounds.top + el.scrollTop
    const full = frame && frame.tree === node && (!tab || tabs(node).length === 1)
    const floating = !!frame && !frame.parked && !dock.popouts.targets.has(frame.id)
    const dockable = floating && !!frame.dockable && !event.altKey
    const free = floating && !dockable
    const size = dock.viewport(destination)
    function atPointer(rect: Rect) {
      return fit(
        { x: x - source.offsetX, y: y - source.offsetY, w: rect.w, h: rect.h },
        size.w,
        size.h,
      )
    }
    // 浮窗跟随指针，预览框显示最终落点。命中测试始终跳过正在移动的窗口。
    const motion = source.floating && atPointer(source.floating.box)
    function anchor(r: Rect, side: Position, target?: string): Drop {
      return {
        moving: motion,
        dockable,
        box: half(r, side),
        guide: target && target !== destination ? r : undefined,
        anchor: { side, target },
      }
    }
    if (motion && free && !event.shiftKey) return preview()
    if (!event.altKey) {
      const hovered = el.ownerDocument
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('[data-tab-id]')
      if (hovered && el.contains(hovered) && tab && 'tabs' in node) {
        const over = hovered.dataset.tabId
        if (over && over !== tab.id && node.tabs.some((t) => t.id === over)) {
          const r = hovered.getBoundingClientRect()
          return {
            box: {
              x: r.left - bounds.left + el.scrollLeft,
              y: r.top - bounds.top + el.scrollTop,
              w: r.width,
              h: r.height,
            },
            reorder: over,
          }
        }
      }
      if (free && !event.shiftKey) return preview()
      const outer = !free ? edge(rootBox, x, y, 20) : undefined
      if (outer && inside(rootBox, x, y)) return anchor(rootBox, outer, destination || undefined)
      for (const layer of [...layers].reverse()) {
        if (full && layer.frame === frame) continue
        if (free && !layer.frame) continue
        if (!free && layer.frame && !event.shiftKey) continue
        if (!inside(layer.box, x, y)) continue
        const p = layer.panes.find((p) => inside(p, x, y))
        if (
          !p ||
          (p.group === node && (!tab || p.group.tabs.length === 1)) ||
          (layer.frame && !canFloat)
        )
          break
        const horizontal = x - p.x - p.w / 2,
          vertical = y - p.y - p.h / 2
        let side = edge(p, x, y, clamp(Math.min(p.w, p.h) * 0.18, 18, 54))
        if (Math.abs(horizontal) < 17 && Math.abs(vertical) < 17) side = 'center'
        else if (Math.abs(horizontal) < 17 && Math.abs(vertical) < 52)
          side = vertical < 0 ? 'top' : 'bottom'
        else if (Math.abs(vertical) < 17 && Math.abs(horizontal) < 52)
          side = horizontal < 0 ? 'left' : 'right'
        else if (y - p.y < 32 && x - p.x > 35 && p.x + p.w - x > 35) side = 'center'
        if (dockable && !side) return preview(p)
        return anchor(p, side ?? 'center', p.group.id)
      }
    }
    if (!surface.value.root && !free && !event.altKey)
      return anchor(rootBox, 'center', destination || undefined)
    if (floating || event.altKey) return preview()
    return undefined
    function preview(guide?: Rect): Drop | undefined {
      if (!canFloat) return
      return {
        box: motion ?? atPointer(dock.rect(id)),
        guide,
        moving: motion,
        dockable,
      }
    }
  }
  function apply(id: string, target?: Drop) {
    if (!target || !dock.allowed(id, 'move')) return
    if (target.reorder) {
      dock.edit((s) => {
        const { node, tab } = locate(s, id)
        if (!tab || !node || !('tabs' in node)) return
        const index = node.tabs.findIndex((t) => t.id === target.reorder)
        if (index < 0) return
        node.tabs.splice(node.tabs.indexOf(tab), 1)
        node.tabs.splice(index, 0, tab)
        node.active = id
      })
    } else {
      const tab = dock.selected(id)[0]
      dock.place(
        id,
        target.anchor ?? {
          ...target.box,
          host: surface.value.id || undefined,
          dockable: target.dockable,
        },
      )
      if (tab && surface.value.compact) dock.focused.value = tab.id
    }
  }
  function clearPreview() {
    stopFloatDrag?.()
    stopFloatDrag = undefined
    badge?.el.remove()
    badge = undefined
    if (dock.dragging.value.size) dock.dragging.value = new Set()
    if (moving) {
      moving.classList.remove('dk-moving', 'dk-in-flight')
      moving.style.removeProperty('transform')
      moving = undefined
    }
    drop.value = undefined
  }
  // 浮窗本身已经是预览。只有命中新的停靠位置时才刷新指示器。
  function showDrop(target?: Drop) {
    if (target?.moving && !target.anchor && !target.guide) target = undefined
    const last = drop.value
    if (
      last &&
      target &&
      (last.anchor || last.guide) &&
      last.guide === target.guide &&
      last.anchor?.target === target.anchor?.target &&
      last.anchor?.side === target.anchor?.side
    )
      return
    drop.value = target
  }
  function projectDrag(e: MouseEvent, source: NonNullable<typeof transfer.value>) {
    const target = project(e, source)
    showDrop(target)
    if (source.floating && target?.moving) {
      if (!moving) {
        moving = surface.value.hosts.get(source.floating.id)
        moving?.classList.add('dk-moving')
      }
      if (moving) {
        const { x, y } = source.floating.box
        moving.style.transform = `translate3d(${target.moving.x - x}px, ${target.moving.y - y}px, 0)`
      }
    }
    if (!target?.dockable) {
      if (dock.dragging.value.size) dock.dragging.value = new Set()
    } else if (!dock.dragging.value.size) {
      dock.dragging.value = new Set(dock.selected(source.id).map((t) => t.id))
    }
    return target
  }
  function drag(e: PointerEvent, id: string) {
    const source = startPoint(e, id)
    if (!source) return
    let target: Drop | undefined
    track(
      e,
      (_dx, _dy, event) => {
        target = projectDrag(event, source)
        if ((!target?.moving || target.dockable) && stage.value) {
          badge ??= dragTitle(stage.value, source.label)
          badge.follow(event)
        } else if (badge) {
          badge.el.remove()
          badge = undefined
        }
      },
      () => apply(id, target),
    )
  }
  // 仅传递本次手势标识。布局对象、参数与组件实例始终留在同一 Vue 应用中。
  function startDrag(event: DragEvent, id: string) {
    const source = startPoint(event, id)
    if (!source || !event.dataTransfer || !native.value) {
      event.preventDefault()
      return
    }
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData(type, source.token)
    const win = stage.value?.ownerDocument.defaultView ?? window
    const { floating, offsetX, offsetY } = source
    const host = floating && surface.value.hosts.get(floating.id)
    if (host && floating && (!floating.dockable || event.altKey)) {
      stopFloatDrag = startFloatDrag(
        event.dataTransfer,
        host,
        dock.canvases.values(),
        floating.box,
        source,
      )
    } else if (host && floating) {
      // 只有停靠拖动使用半透明的系统拖影。
      const label = dragTitle(host, source.label).el
      const left = clamp(offsetX + 14, 0, Math.max(0, floating.box.w - label.offsetWidth))
      label.style.left = `${left}px`
      label.style.top = `${offsetY + 18}px`
      event.dataTransfer.setDragImage(host, offsetX, offsetY)
      moving = host
      // 必须在浏览器完成截图之后隐藏原件，保留拖动源直到 drop 或 dragend。
      win.setTimeout(() => {
        label.remove()
        if (transfer.value === source) host.classList.add('dk-in-flight')
      }, 0)
    } else if (stage.value) {
      const { el } = dragTitle(stage.value, source.label)
      event.dataTransfer.setDragImage(el, -14, -18)
      win.setTimeout(() => el.remove(), 0)
    }
    transfer.value = source
  }
  function dragOver(event: DragEvent) {
    const source = transfer.value
    if (!source || !event.dataTransfer?.types.includes(type)) return
    event.preventDefault()
    // 自由悬浮时直到松手才需要计算落点，移出与移入窗口都不重排组件。
    if (source.floating && !source.floating.dockable && !event.shiftKey && !locked.value) {
      drop.value = undefined
      event.dataTransfer.dropEffect = 'move'
      return
    }
    const target = project(event, source)
    showDrop(target)
    event.dataTransfer.dropEffect = target ? 'move' : 'none'
  }
  function receive(event: DragEvent) {
    const source = transfer.value
    if (!source || event.dataTransfer?.getData(type) !== source.token) return
    event.preventDefault()
    const result = project(event, source)
    endDrag()
    apply(source.id, result)
  }
  function leave(event: DragEvent) {
    if (!stage.value?.contains(event.relatedTarget as Node | null)) {
      drop.value = undefined
    }
  }
  function endDrag() {
    transfer.value = null
    clearPreview()
  }
  watch(
    transfer,
    (value) => {
      if (!value) clearPreview()
    },
    { flush: 'sync' },
  )
  onBeforeUnmount(() => {
    if (transfer.value?.source === surface.value.id) endDrag()
  })
  return { drag, divide, stretch, drop, native, startDrag, dragOver, receive, leave, endDrag }
}
