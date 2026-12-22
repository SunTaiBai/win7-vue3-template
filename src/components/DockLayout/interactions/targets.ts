import { clamp, fit } from '../layout/geometry'
import { locate, tabs, uid } from '../layout/tree'

import type { Surface } from '../canvas/surface'
import type { Position, Rect } from '../types'
import type { DockController } from '../workspace/controller'
import type { DragSource, DropTarget } from './types'
import type { Ref } from 'vue'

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

/** 用接收窗口的画布确定拖动起点与落点，预览和最终放置使用相同的规则。 */
export function useDropTargets(
  dock: DockController,
  surface: Surface,
  stage: Pick<Ref<HTMLElement | undefined>, 'value'>,
) {
  const { state } = dock
  function startPoint(event: MouseEvent, id: string): DragSource | undefined {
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
    event: Pick<MouseEvent, 'clientX' | 'clientY' | 'shiftKey' | 'altKey'>,
    source: DragSource,
  ): DropTarget | undefined {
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
    function anchor(r: Rect, side: Position, target?: string): DropTarget {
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
    function preview(guide?: Rect): DropTarget | undefined {
      if (!canFloat) return
      return {
        box: motion ?? atPointer(dock.rect(id)),
        guide,
        moving: motion,
        dockable,
      }
    }
  }
  function apply(id: string, target?: DropTarget) {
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
  return { startPoint, project, apply }
}
