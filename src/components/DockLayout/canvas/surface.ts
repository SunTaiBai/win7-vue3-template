import { computed, ref, shallowReactive, shallowRef, watch } from 'vue'

import { arrange, fit, minimum } from '../layout/geometry'
import { groups, locate, tabs, windowFrames, windowRoot } from '../layout/tree'

import type { DockNode, Frame, Rect } from '../types'
import type { Placement } from '../windows/placement'
import type { Workspace } from '../workspace/store'
import type { Ref } from 'vue'

export const cssBox = (r: Rect, zIndex?: number, origin?: Rect) => ({
  left: `${r.x - (origin?.x ?? 0)}px`,
  top: `${r.y - (origin?.y ?? 0)}px`,
  width: `${r.w}px`,
  height: `${r.h}px`,
  zIndex,
})
type SurfaceContext = Pick<Workspace, 'state' | 'panels' | 'max' | 'peek' | 'focused' | 'title'> &
  Pick<Placement, 'popouts' | 'owner'>

/** 副屏样式可能在挂载后才生效。由画布所在的窗口监听尺寸，避免依赖主屏的绘制时机。 */
export function useStageSize(stage: Ref<HTMLElement | undefined>) {
  const size = shallowRef({ w: 0, h: 0 })
  watch(
    stage,
    (el, _, onCleanup) => {
      const win = el?.ownerDocument.defaultView
      if (!el || !win) return
      size.value = { w: el.clientWidth, h: el.clientHeight }
      const observer = new win.ResizeObserver(([entry]) => {
        if (entry) size.value = { w: entry.contentRect.width, h: entry.contentRect.height }
      })
      observer.observe(el)
      onCleanup(() => observer.disconnect())
    },
    { immediate: true, flush: 'post' },
  )
  return size
}

export function useSurface(
  dock: SurfaceContext,
  containerWidth: Ref<number>,
  id: string,
  size: Ref<{ w: number; h: number }>,
) {
  const { state, panels, max, peek } = dock
  const hosts = shallowReactive(new Map<string, HTMLElement>())
  const lastDocked = ref('')
  if (!id) {
    watch(
      dock.focused,
      (tab) => {
        if (tabs(state.value.root).some((t) => t.id === tab)) lastDocked.value = tab
      },
      { immediate: true },
    )
  }
  return computed(() => {
    const { w, h } = size.value
    const s = state.value
    const root = windowRoot(s, id)
    const local = windowFrames(s, dock.popouts.targets, id)
    const maximized = max.value ? locate(s, max.value) : undefined
    const expandedHere = dock.owner(maximized?.frame) === id
    // 断点取外层宽度，避免滚动条或自动隐藏栏反过来切换布局模式。
    const compact = !id && containerWidth.value > 0 && containerWidth.value < 680
    const choices = compact ? [...tabs(root), ...local.flatMap((f) => tabs(f.tree))] : []
    const current = choices.find((t) => t.id === dock.focused.value) ?? choices[0]
    const selection = current && locate(s, current.id)
    // 窄屏下保留一个停靠分区作为落点，选中的浮窗仍使用自己的位置和尺寸。
    const overlay =
      selection?.frame && !selection.frame.parked && !(expandedHere && maximized)
        ? selection.frame
        : undefined
    const expanded = overlay ? undefined : (selection ?? (expandedHere ? maximized : undefined))
    const min = root && !expanded && !compact ? minimum(root, panels.value) : { w: 0, h: 0 }
    const rootBox = { x: 0, y: 0, w: Math.max(w, min.w), h: Math.max(h, min.h) }
    function layer(tree: DockNode | undefined, box: Rect, z: number, frame?: Frame) {
      // 命中测试用工作区坐标，渲染时换算到悬浮窗内，整体移动只需一次变换。
      const origin = frame ? box : undefined
      return { ...arrange(tree, box, panels.value), box, z, frame, origin }
    }
    const background = overlay ? groups(root) : []
    const primary = overlay
      ? (background.find((g) => g.tabs.some((t) => t.id === lastDocked.value)) ?? background[0])
      : expanded
        ? expanded.node
        : root
    const layers = [
      layer(
        compact && !overlay && current && primary && 'tabs' in primary
          ? { ...primary, active: current.id }
          : primary,
        rootBox,
        1,
      ),
    ]
    if (!expanded) {
      const windows = overlay ? [overlay] : local.filter((f) => !f.parked || f.id === peek.value)
      windows.sort(
        (a, b) => Number(!!a.top) - Number(!!b.top) || Number(!!a.parked) - Number(!!b.parked),
      )
      windows.forEach((f, i) => {
        const size = minimum(f.tree, panels.value)
        const box = fit(f, w, h, size)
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
      layers.flatMap((l) =>
        l.panes.map(
          (p) =>
            [
              p.group.active,
              { pane: p, z: l.z + 1, origin: l.origin, frameId: l.frame?.id },
            ] as const,
        ),
      ),
    )
    return {
      id,
      root,
      expanded: !!expanded,
      maximized: expandedHere && !!maximized,
      compact,
      choices,
      current,
      layers,
      hosts,
      visible,
      rootBox,
      frames: local.map((f) => ({ frame: f, title: tabs(f.tree).map(dock.title).join(' · ') })),
    }
  })
}
export type Surface = ReturnType<typeof useSurface>
export type Layer = Surface['value']['layers'][number]
