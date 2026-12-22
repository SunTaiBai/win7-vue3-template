import { computed, onBeforeUnmount, watch } from 'vue'

import { startFloatDrag } from './floatDrag'
import { usePointer } from './pointer'
import { useDropTargets } from './targets'

import type { Surface } from '../canvas/surface'
import type { DockController } from '../workspace/controller'
import type { DragSource, DropTarget } from './types'
import type { Ref } from 'vue'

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
    follow({ clientX: x, clientY: y }: Pick<MouseEvent, 'clientX' | 'clientY'>) {
      const left =
        x + width + 16 <= doc.documentElement.clientWidth ? x + 14 : Math.max(0, x - width - 14)
      const top =
        y + height + 20 <= doc.documentElement.clientHeight ? y + 18 : Math.max(0, y - height - 12)
      el.style.transform = `translate3d(${left}px, ${top}px, 0)`
    },
  }
}

export function useGesture(
  dock: DockController,
  surface: Surface,
  stage: Ref<HTMLElement | undefined>,
) {
  const { transfer } = dock
  const { preview } = dock
  const drop = computed(() =>
    preview.value?.host === surface.value.id ? preview.value.target : undefined,
  )
  let badge: ReturnType<typeof dragTitle> | undefined
  let moving: HTMLElement | undefined
  let motion: ReturnType<typeof startFloatDrag> | undefined
  const { track, divide, stretch } = usePointer(dock, surface, stage, clearPreview)
  const { startPoint, project, apply } = useDropTargets(dock, surface, stage)
  const native = computed(() => dock.popouts.targets.size > 0)
  const type = 'application/x-jsj-dock'
  function clearPreview() {
    motion?.dispose()
    motion = undefined
    badge?.el.remove()
    badge = undefined
    if (dock.dragging.value.size) dock.dragging.value = new Set()
    if (moving) {
      moving.classList.remove('dk-moving', 'dk-docking')
      moving.style.removeProperty('transform')
      moving = undefined
    }
    preview.value = undefined
  }
  // 浮窗本身已经是预览。只有命中新的停靠位置时才刷新指示器。
  function showDrop(target?: DropTarget, host = surface.value.id) {
    if (target?.moving && !target.anchor && !target.guide) target = undefined
    const last = preview.value?.host === host ? preview.value.target : undefined
    if (
      last &&
      target &&
      (last.anchor || last.guide) &&
      last.guide === target.guide &&
      last.anchor?.target === target.anchor?.target &&
      last.anchor?.side === target.anchor?.side
    )
      return
    preview.value = target ? { host, target } : undefined
  }
  function projectDrag(e: PointerEvent, source: DragSource) {
    const { floating } = source
    if (!motion && floating && dock.canvases.size > 1) {
      const host = surface.value.hosts.get(floating.id)
      if (host) motion = startFloatDrag(host, dock.canvases.values(), floating.box, source)
    }
    const remote = motion?.follow(e, !!floating?.dockable && !e.altKey)
    const point = remote
      ? { clientX: remote.clientX, clientY: remote.clientY, altKey: e.altKey, shiftKey: e.shiftKey }
      : e
    const receiver = remote && useDropTargets(dock, remote.surface, { value: remote.stage })
    const target = (receiver?.project ?? project)(point, source)
    showDrop(target, remote?.surface.value.id)
    if (!motion && floating && target?.moving) {
      if (!moving) {
        moving = surface.value.hosts.get(floating.id)
        moving?.classList.add('dk-moving')
      }
      if (moving) {
        moving.classList.toggle('dk-docking', !!target.dockable)
        const { x, y } = floating.box
        moving.style.transform = `translate3d(${target.moving.x - x}px, ${target.moving.y - y}px, 0)`
      }
    }
    if (!target?.dockable) {
      if (dock.dragging.value.size) dock.dragging.value = new Set()
    } else if (!dock.dragging.value.size) {
      dock.dragging.value = new Set(dock.selected(source.id).map((t) => t.id))
    }
    const parent = remote?.stage ?? stage.value
    if ((!target?.moving || target.dockable) && parent) {
      if (badge?.el.parentElement !== parent) {
        badge?.el.remove()
        badge = dragTitle(parent, source.label)
      }
      badge.follow(point)
    } else if (badge) {
      badge.el.remove()
      badge = undefined
    }
    return () => {
      if (!remote || dock.canvases.has(remote.surface.value.id))
        (receiver?.apply ?? apply)(source.id, target)
    }
  }
  function drag(e: PointerEvent, id: string) {
    const source = startPoint(e, id)
    if (!source || (native.value && e.pointerType === 'mouse' && !source.floating)) return
    let finish: (() => void) | undefined
    track(
      e,
      (_dx, _dy, event) => {
        finish = projectDrag(event, source)
      },
      () => finish?.(),
    )
  }
  // 仅传递本次手势标识。布局对象、参数与组件实例始终留在同一 Vue 应用中。
  function startDrag(event: DragEvent, id: string) {
    const source = startPoint(event, id)
    if (!source || source.floating || !event.dataTransfer || !native.value) {
      event.preventDefault()
      return
    }
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData(type, source.token)
    const win = stage.value?.ownerDocument.defaultView ?? window
    if (stage.value) {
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
    if (drop.value && !stage.value?.contains(event.relatedTarget as Node | null)) {
      preview.value = undefined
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
