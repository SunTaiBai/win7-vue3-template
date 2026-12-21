import { tabs } from './tree'

import type { DockNode, DockPanel, Group, Rect, Split } from '../types'

export const gap = 6
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export interface Bar extends Rect {
  split: Split
  start: number
  length: number
  min: number
  max: number
  disabled: boolean
}
export interface Pane extends Rect {
  group: Group
}
export interface Joint {
  x: number
  y: number
  bars: Bar[]
}
type Catalog = Map<string, DockPanel>

export function centeredRect(panel: DockPanel | undefined, size: { w: number; h: number }): Rect {
  const w = Math.max(panel?.width ?? 460, panel?.minWidth ?? 150)
  const h = Math.max(panel?.height ?? 320, panel?.minHeight ?? 100)
  return { x: Math.max(0, (size.w - w) / 2), y: Math.max(0, (size.h - h) / 2), w, h }
}

export function minimum(node: DockNode, panels: Catalog): { w: number; h: number } {
  if ('tabs' in node)
    return {
      w: Math.max(96, ...node.tabs.map((t) => panels.get(t.type)?.minWidth ?? 150)),
      h: Math.max(64, ...node.tabs.map((t) => panels.get(t.type)?.minHeight ?? 100)),
    }
  const a = minimum(node.a, panels),
    b = minimum(node.b, panels)
  return node.axis === 'x'
    ? { w: a.w + b.w + gap, h: Math.max(a.h, b.h) }
    : { w: Math.max(a.w, b.w), h: a.h + b.h + gap }
}
export function fit(box: Rect, width: number, height: number, min = { w: 120, h: 90 }): Rect {
  const w = Math.min(width, Math.max(box.w, min.w)),
    h = Math.min(height, Math.max(box.h, min.h))
  return { w, h, x: clamp(box.x, 0, width - w), y: clamp(box.y, 0, height - h) }
}
export function resize(
  box: Rect,
  dir: string,
  dx: number,
  dy: number,
  width: number,
  height: number,
  min: { w: number; h: number },
) {
  const x = dir.includes('w') ? clamp(box.x + dx, 0, box.x + box.w - min.w) : box.x
  const y = dir.includes('n') ? clamp(box.y + dy, 0, box.y + box.h - min.h) : box.y
  const right = dir.includes('e') ? clamp(box.x + box.w + dx, x + min.w, width) : box.x + box.w
  const bottom = dir.includes('s') ? clamp(box.y + box.h + dy, y + min.h, height) : box.y + box.h
  return fit({ x, y, w: right - x, h: bottom - y }, width, height, min)
}
// 以相同坐标系生成面板和分隔条。两条相邻短边对齐时，交点同时控制三条分隔条。
export function arrange(tree: DockNode | undefined, box: Rect, panels: Catalog) {
  const panes: Pane[] = [],
    bars: Bar[] = [],
    joints: Joint[] = []
  function walk(n: DockNode, r: Rect) {
    if ('tabs' in n) {
      panes.push({ ...r, group: n })
      return
    }
    const horizontal = n.axis === 'x',
      size = horizontal ? 'w' : 'h'
    const length = Math.max(0, r[size] - gap)
    const a = minimum(n.a, panels)[size],
      b = minimum(n.b, panels)[size]
    const min = a + b > length ? (length * a) / (a + b) : a
    const max = Math.max(min, length - b)
    const cut = clamp(Math.round(length * n.ratio), min, max)
    walk(n.a, { ...r, [size]: cut })
    const start = r[n.axis]
    bars.push({
      ...r,
      [size]: gap,
      [n.axis]: start + cut,
      split: n,
      start,
      length,
      min,
      max,
      disabled: min === max || tabs(n).some((t) => panels.get(t.type)?.resizable === false),
    })
    walk(n.b, { ...r, [size]: length - cut, [n.axis]: start + cut + gap })
  }
  if (tree) walk(tree, box)
  for (const v of bars.filter((b) => b.split.axis === 'x')) {
    for (const h of bars.filter((b) => b.split.axis === 'y')) {
      if (h.x > v.x + gap || h.x + h.w < v.x || v.y > h.y + gap || v.y + v.h < h.y) continue
      const x = v.x + gap / 2,
        y = h.y + gap / 2
      let joint = joints.find((j) => Math.abs(j.x - x) < 2 && Math.abs(j.y - y) < 2)
      if (!joint) {
        joint = { x, y, bars: [] }
        joints.push(joint)
      }
      for (const bar of [v, h]) if (!joint.bars.includes(bar)) joint.bars.push(bar)
    }
  }
  return { panes, bars, joints }
}
export function ratios(bars: Bar[], dx: number, dy: number, siblings: Bar[]) {
  const updates = new Map<string, number>()
  for (const axis of ['x', 'y'] as const) {
    const linked = bars.filter((b) => b.split.axis === axis)
    if (!linked.length || linked.some((b) => b.disabled)) continue
    const first = linked[0]
    if (!first) continue
    let delta = axis === 'x' ? dx : dy
    const near = siblings.find(
      (b) =>
        b.split.axis === axis && !linked.includes(b) && Math.abs(b[axis] - first[axis] - delta) < 6,
    )
    if (near) delta = near[axis] - first[axis]
    delta = clamp(
      delta,
      Math.max(...linked.map((b) => b.start + b.min - b[axis])),
      Math.min(...linked.map((b) => b.start + b.max - b[axis])),
    )
    for (const b of linked) updates.set(b.split.id, (b[axis] + delta - b.start) / b.length)
  }
  return updates
}
