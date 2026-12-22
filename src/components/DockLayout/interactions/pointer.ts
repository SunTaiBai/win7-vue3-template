import { onBeforeUnmount, watch } from 'vue'

import { minimum, ratios, resize } from '../layout/geometry'
import { allNodes, copy, locate } from '../layout/tree'

import type { Layer, Surface } from '../canvas/surface'
import type { Bar } from '../layout/geometry'
import type { DockController } from '../workspace/controller'
import type { Ref } from 'vue'

/** 从按下到松手共用一份快照。取消时回滚，连续缩放只记录一次撤销。 */
export function usePointer(
  dock: DockController,
  surface: Surface,
  stage: Ref<HTMLElement | undefined>,
  clearPreview: () => void,
) {
  const { state, locked, panels } = dock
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
    onDrop?: () => void,
  ) {
    if (cancel || locked.value || surface.value.expanded || start.button !== 0) return
    const win = stage.value?.ownerDocument.defaultView ?? window
    const dragRoot =
      onDrop && start.pointerType === 'mouse' ? stage.value?.closest('.dk-root') : null
    const before = state.value
    // 捕获在按下的标题上，保留普通点击，拖出当前浏览器后仍可收到移动和松手。
    const capture = dragRoot ? (start.currentTarget as HTMLElement | null) : null
    capture?.setPointerCapture?.(start.pointerId)
    let moved = false
    function move(e: PointerEvent) {
      if (e.pointerId !== start.pointerId) return
      const dx = e.clientX - start.clientX,
        dy = e.clientY - start.clientY
      if (!moved) {
        if (Math.hypot(dx, dy) < 4) return
        moved = true
        dragRoot?.classList.add('dk-grabbing')
      }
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
      capture?.removeEventListener('lostpointercapture', abort)
      if (capture?.hasPointerCapture?.(start.pointerId))
        capture.releasePointerCapture(start.pointerId)
      cancel = undefined
      if (moved) {
        dragRoot?.classList.remove('dk-grabbing')
        win.addEventListener('click', suppress, true)
        win.setTimeout(() => win.removeEventListener('click', suppress, true), 0)
        if (!accept) state.value = before
        else if (onDrop) onDrop()
        else dock.commit(state.value, before)
      }
      if (onDrop && moved) clearPreview()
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
    capture?.addEventListener('lostpointercapture', abort)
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
  return { track, divide, stretch }
}
