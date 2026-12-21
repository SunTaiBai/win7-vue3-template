import { computed, onBeforeUnmount, shallowRef, watch } from 'vue'

import { clamp } from '../layout/geometry'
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
    follow({ clientX: x, clientY: y }: MouseEvent) {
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
  const { locked, transfer } = dock
  const drop = shallowRef<DropTarget>()
  let badge: ReturnType<typeof dragTitle> | undefined
  let moving: HTMLElement | undefined
  let stopFloatDrag: (() => void) | undefined
  const { track, divide, stretch } = usePointer(dock, surface, stage, clearPreview)
  const { startPoint, project, apply } = useDropTargets(dock, surface, stage)
  const native = computed(() => dock.popouts.targets.size > 0)
  const type = 'application/x-jsj-dock'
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
  function showDrop(target?: DropTarget) {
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
  function projectDrag(e: MouseEvent, source: DragSource) {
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
    let target: DropTarget | undefined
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
