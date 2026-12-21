import { onBeforeUnmount, shallowRef, watch } from 'vue'

import { caption, clamp, fit, minimum, ratios, resize } from './geometry'
import { allNodes, copy, locate, tabs } from './tree'

import type { DockController } from './controller'
import type { Bar } from './geometry'
import type { Layer, Surface } from './surface'
import type { Anchor, Position, Rect } from './types'
import type { Ref } from 'vue'

interface Drop {
  box: Rect
  anchor?: Anchor
  reorder?: string
  guide?: Rect
  label: string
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
  const { state, area, locked, max, panels } = dock
  const drop = shallowRef<Drop>()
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
    if (cancel || locked.value || max.value || start.button !== 0) return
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
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', abort)
      window.removeEventListener('blur', abort)
      window.removeEventListener('keydown', key)
      cancel = undefined
      if (moved) {
        window.addEventListener('click', suppress, true)
        window.setTimeout(() => window.removeEventListener('click', suppress, true), 0)
        if (!accept) state.value = before
        else if (finish) finish()
        else dock.commit(state.value, before)
      }
      drop.value = undefined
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
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', abort)
    window.addEventListener('blur', abort)
    window.addEventListener('keydown', key)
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
    min.h += caption
    const before = state.value
    track(e, (dx, dy) => {
      const next = copy(before)
      const frame = locate(next, f.id).frame
      if (frame)
        Object.assign(frame, resize(layer.box, dir, dx, dy, area.value.w, area.value.h, min))
      state.value = next
    })
  }
  function drag(e: PointerEvent, id: string) {
    if (!dock.allowed(id, 'move') || !stage.value) return
    const { node, tab, frame } = locate(state.value, id)
    if (!node) return
    const full = frame && frame.tree === node && (!tab || tabs(node).length === 1)
    const start = full ? surface.value.layers.find((l) => l.frame?.id === frame.id)?.box : undefined
    const rect = start ?? dock.rect(id)
    const label = dock.selected(id).map(dock.title).join(' · ')
    const canFloat = dock.allowed(id, 'float')
    const el = stage.value
    const from = el.getBoundingClientRect()
    const { layers, rootBox } = surface.value
    track(
      e,
      (dx, dy, event) => {
        const x = event.clientX - from.left + el.scrollLeft,
          y = event.clientY - from.top + el.scrollTop
        const outer = edge(rootBox, x, y, 20)
        const docked = (r: Rect, side: Position, target?: string): Drop => ({
          box: half(r, side),
          guide: target ? r : undefined,
          label,
          anchor: { side, target },
        })
        const hovered = document
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>('[data-tab-id]')
        if (!event.altKey && tab && 'tabs' in node && hovered && el.contains(hovered)) {
          const over = hovered.dataset.tabId
          if (over && node.tabs.some((t) => t.id === over)) {
            const bounds = hovered.getBoundingClientRect()
            drop.value = {
              box: {
                x: bounds.left - from.left + el.scrollLeft,
                y: bounds.top - from.top + el.scrollTop,
                w: bounds.width,
                h: bounds.height,
              },
              reorder: over,
              label: '',
            }
            return
          }
        }
        if (!event.altKey && outer && inside(rootBox, x, y)) {
          drop.value = docked(rootBox, outer)
          return
        }
        let guide: Rect | undefined
        if (!event.altKey) {
          for (const layer of [...layers].reverse()) {
            if (full && layer.frame === frame) continue
            if (!inside(layer.box, x, y)) continue
            const p = layer.panes.find((p) => inside(p, x, y))
            if (
              p &&
              (p.group !== node || (tab && p.group.tabs.length > 1)) &&
              (!layer.frame || canFloat)
            ) {
              guide = p
              const horizontal = x - p.x - p.w / 2,
                vertical = y - p.y - p.h / 2
              let side = edge(p, x, y, clamp(Math.min(p.w, p.h) * 0.18, 18, 54))
              if (Math.abs(horizontal) < 17 && Math.abs(vertical) < 17) side = 'center'
              else if (Math.abs(horizontal) < 17 && Math.abs(vertical) < 52)
                side = vertical < 0 ? 'top' : 'bottom'
              else if (Math.abs(vertical) < 17 && Math.abs(horizontal) < 52)
                side = horizontal < 0 ? 'left' : 'right'
              else if (y - p.y < 32 && x - p.x > 35 && p.x + p.w - x > 35) side = 'center'
              if (side) {
                drop.value = docked(p, side, p.group.id)
                return
              }
            }
            break
          }
        }
        const { w, h } = area.value
        const box = fit(
          {
            x: start ? start.x + dx : x - rect.w / 2,
            y: start ? start.y + dy : y - 16,
            w: rect.w,
            h: rect.h,
          },
          w,
          h,
        )
        for (const l of layers) {
          if (l.frame === frame) continue
          for (const p of l.panes) {
            for (const target of [p.x, p.x + p.w - box.w])
              if (Math.abs(box.x - target) < 6) box.x = target
            for (const target of [p.y, p.y + p.h - box.h])
              if (Math.abs(box.y - target) < 6) box.y = target
          }
        }
        drop.value = canFloat ? { box, guide, label } : undefined
      },
      () => {
        const target = drop.value
        if (target?.reorder) {
          dock.edit((s) => {
            const { node, tab } = locate(s, id)
            if (!tab || !node || !('tabs' in node)) return
            const index = node.tabs.findIndex((t) => t.id === target.reorder)
            if (index < 0) return
            node.tabs.splice(node.tabs.indexOf(tab), 1)
            node.tabs.splice(index, 0, tab)
            node.active = id
          })
        } else if (target) dock.place(id, target.anchor ?? target.box)
      },
    )
  }
  return { drag, divide, stretch, drop }
}
