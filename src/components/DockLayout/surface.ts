import { computed } from 'vue'

import { arrange, caption, fit, minimum } from './geometry'
import { locate, tabs } from './tree'

import type { DockController } from './controller'
import type { DockNode, Frame, Rect } from './types'
import type { Ref } from 'vue'

export const cssBox = (r: Rect, zIndex?: number) => ({
  left: `${r.x}px`,
  top: `${r.y}px`,
  width: `${r.w}px`,
  height: `${r.h}px`,
  zIndex,
})
export function useSurface(
  dock: DockController,
  containerWidth: Ref<number>,
  id: string,
  size: Ref<{ w: number; h: number }>,
) {
  const { state, panels, max, peek } = dock
  return computed(() => {
    const { w, h } = size.value
    const s = state.value
    const frame = id ? s.windows.find((f) => f.id === id) : undefined
    const root = id ? frame?.tree : s.root
    const local = id ? [] : s.windows.filter((f) => !dock.popouts.targets.has(f.id))
    const maximized = max.value ? locate(s, max.value) : undefined
    const owner = maximized?.frame?.id
    const expandedHere = owner && dock.popouts.targets.has(owner) ? owner === id : !id
    // 断点取外层宽度，避免滚动条或自动隐藏栏反过来切换布局模式。
    const compact = !id && containerWidth.value > 0 && containerWidth.value < 680
    const choices = compact ? [...tabs(root), ...local.flatMap((f) => tabs(f.tree))] : []
    const current = choices.find((t) => t.id === dock.focused.value) ?? choices[0]
    const expanded =
      compact && current ? locate(s, current.id) : expandedHere ? maximized : undefined
    const min = root && !expanded ? minimum(root, panels.value) : { w: 0, h: 0 }
    const rootBox = { x: 0, y: 0, w: Math.max(w, min.w), h: Math.max(h, min.h) }
    function layer(tree: DockNode | undefined, box: Rect, z: number, frame?: Frame) {
      const inner = frame ? { ...box, y: box.y + caption, h: Math.max(0, box.h - caption) } : box
      return { ...arrange(tree, inner, panels.value), box, z, frame }
    }
    const primary = expanded ? expanded.node : root
    const layers = [
      layer(
        compact && current && primary && 'tabs' in primary
          ? { ...primary, active: current.id }
          : primary,
        rootBox,
        1,
      ),
    ]
    if (!expanded) {
      const windows = local.filter((f) => !f.parked || f.id === peek.value)
      windows.sort(
        (a, b) => Number(!!a.top) - Number(!!b.top) || Number(!!a.parked) - Number(!!b.parked),
      )
      windows.forEach((f, i) => {
        const size = minimum(f.tree, panels.value)
        const box = fit(f, w, h, { w: size.w, h: size.h + caption })
        if (f.parked) {
          const side = f.parked
          if (side === 'left' || side === 'right') {
            box.h = h
            box.y = 0
            box.x = side === 'left' ? 0 : w - box.w
          } else {
            box.w = w
            box.x = 0
            box.y = side === 'top' ? 0 : h - box.h
          }
        }
        layers.push(layer(f.tree, box, 10 + i * 6, f))
      })
    }
    const visible = new Map(
      layers.flatMap((l) => l.panes.map((p) => [p.group.active, { pane: p, z: l.z + 1 }] as const)),
    )
    return {
      id,
      root,
      expanded: !!expanded,
      compact,
      choices,
      current,
      layers,
      visible,
      rootBox,
      frames: local.map((f) => ({ frame: f, title: tabs(f.tree).map(dock.title).join(' · ') })),
    }
  })
}
export type Surface = ReturnType<typeof useSurface>
export type Layer = Surface['value']['layers'][number]
