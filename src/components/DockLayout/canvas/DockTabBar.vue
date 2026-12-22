<script setup lang="ts">
import { computed } from 'vue'

import AppIcon from '@/components/icons/AppIcon.vue'

import { hasMenu } from '../controls/menu'
import { useDockLayout } from '../workspace/controller'
import { cssBox } from './surface'

import type { Pane } from '../layout/geometry'
import type { Frame, Group } from '../types'
import type { Layer, Surface } from './surface'
import type { ObjectDirective } from 'vue'

const props = defineProps<{
  pane: Pane
  layer: Layer
  surface: Surface['value']
  centerId?: string
  native: boolean
}>()
const emit = defineEmits<{
  begin: [event: PointerEvent, id: string]
  startDrag: [event: DragEvent, id: string]
  endDrag: []
  menu: [event: MouseEvent, id: string]
}>()
const dock = useDockLayout()
const { state, allowed, title, panels: registry, show, hideSoon } = dock
const max = computed(() => props.surface.maximized)

// 整个浮窗由指针捕获驱动。拆分内部区域或单个标签时保留原生跨窗口拖放。
const nativePane = computed(
  () => props.native && (props.layer.frame?.parked || props.layer.frame?.tree !== props.pane.group),
)
const activeMenu = computed(() => {
  const { active, tabs } = props.pane.group
  return hasMenu(dock, active, tabs.find((t) => t.id === active)?.type)
})
const frameMenu = computed(() => {
  const frame = props.layer.frame
  return frame && hasMenu(dock, frame.id)
})
// 只在确实有工作台菜单时拦截浏览器右键，未启用时保留外层页面的处理。
function contextMenu(event: MouseEvent) {
  const target = (event.target as Element).closest<HTMLElement>('[data-menu-target]')
  emit('menu', event, target?.dataset.menuTarget ?? props.pane.group.active)
}
function activeTitle(g: Group) {
  const tab = g.tabs.find((t) => t.id === g.active)
  return tab ? title(tab) : '组件'
}
// 从抽屉或业务按钮定位到被遮住的标签时，只滚动标签栏，保留外层页面的位置。
function revealTab(list: HTMLElement) {
  const active = list.querySelector('.chosen')
  if (!active || list.scrollWidth <= list.clientWidth) return
  const tab = active.getBoundingClientRect()
  const bar = list.getBoundingClientRect()
  if (tab.left < bar.left || tab.width > bar.width) list.scrollLeft += tab.left - bar.left
  else if (tab.right > bar.right) list.scrollLeft += tab.right - bar.right
}
const vRevealTab: ObjectDirective<HTMLElement, string> = {
  mounted: revealTab,
  updated(list, { value, oldValue }) {
    if (value !== oldValue) revealTab(list)
  },
}
function canDock(frame?: Frame) {
  return frame && (!props.surface.root || !frame.dockable)
}
function toggleMode(id: string, frame?: Frame) {
  if (frame?.parked) dock.restore(id)
  else dock.setMode(id, canDock(frame) ? 'dock' : 'float')
}
</script>

<template>
  <div
    class="dk-bar"
    :data-window="layer.frame?.id"
    :data-dockable="layer.frame?.dockable || undefined"
    :class="{
      'dk-dragging': dock.dragging.value.has(pane.group.active),
      'dk-narrow': pane.w < 280,
    }"
    :style="cssBox({ ...pane, h: 0 }, layer.z + 2, layer.origin)"
    :draggable="nativePane && allowed(pane.group.id, 'move')"
    @mouseenter="layer.frame?.parked && show(layer.frame.id)"
    @mouseleave="layer.frame?.parked && hideSoon()"
    @pointerdown="emit('begin', $event, pane.group.id)"
    @dragstart.stop="emit('startDrag', $event, pane.group.id)"
    @dragend.stop="emit('endDrag')"
    @dblclick="dock.maximize(pane.group.active)"
    @contextmenu="contextMenu"
  >
    <button
      v-if="
        layer.frame &&
        pane === layer.panes[0] &&
        ('axis' in layer.frame.tree || pane.group.tabs.length > 1)
      "
      class="dk-grip"
      :title="frameMenu ? '拖动整个悬浮组合，点击打开组合菜单' : '拖动整个悬浮组合'"
      :data-menu-target="layer.frame.id"
      :draggable="native && !!layer.frame.parked && allowed(layer.frame.id, 'move')"
      @mousedown.prevent
      @pointerdown.stop="emit('begin', $event, layer.frame.id)"
      @dragstart.stop="emit('startDrag', $event, layer.frame.id)"
      @dragend.stop="emit('endDrag')"
      @click.stop="emit('menu', $event, layer.frame.id)"
      @dblclick.stop="dock.maximize(layer.frame.id)"
    >
      <AppIcon name="ion:move-outline" />
    </button>
    <div
      v-reveal-tab="pane.group.active"
      class="dk-tabs"
      role="tablist"
    >
      <div
        v-for="t in pane.group.tabs"
        :key="t.id"
        class="dk-tab-entry"
        role="presentation"
        :class="{ chosen: pane.group.active === t.id, multi: pane.group.tabs.length > 1 }"
        :data-menu-target="t.id"
      >
        <button
          :title="title(t)"
          :data-tab-id="t.id"
          role="tab"
          :aria-selected="pane.group.active === t.id"
          :draggable="
            (nativePane || (native && pane.group.tabs.length > 1)) && allowed(t.id, 'move')
          "
          @pointerdown.stop="emit('begin', $event, t.id)"
          @dragstart.stop="emit('startDrag', $event, t.id)"
          @dragend.stop="emit('endDrag')"
          @click="dock.activate(t.id)"
        >
          <AppIcon :name="registry.get(t.type)?.icon ?? 'ion:cube-outline'" />
          {{ title(t) }}
          <AppIcon
            v-if="t.pinned || (state.fixed && centerId === t.id)"
            name="ion:pin-outline"
          />
          <small v-if="t.channel && t.channel !== 'A'">{{ t.channel }}</small>
        </button>
        <button
          v-if="pane.group.tabs.length > 1"
          class="dk-close dk-close-tab"
          :title="`关闭${title(t)}`"
          :aria-label="`关闭${title(t)}`"
          :disabled="!allowed(t.id, 'close')"
          :draggable="native"
          @dragstart.stop.prevent
          @pointerdown.stop
          @dblclick.stop
          @click.stop="dock.close(t.id)"
        >
          <AppIcon name="ion:close-outline" />
        </button>
      </div>
    </div>
    <span
      v-if="
        layer.frame?.dockable &&
        !layer.frame.parked &&
        !max &&
        pane.w >= 360 &&
        allowed(pane.group.active, 'move')
      "
      class="dk-dock-hint"
      title="拖到面板中心合并标签，拖到边缘分屏"
    >
      拖动标题停靠
    </span>
    <div
      class="dk-actions"
      @pointerdown.stop
      @dblclick.stop
    >
      <button
        v-if="activeMenu"
        :title="activeTitle(pane.group) + '菜单'"
        @click="emit('menu', $event, pane.group.active)"
      >
        <AppIcon name="ion:ellipsis-horizontal-outline" />
      </button>
      <button
        v-if="!max && (!surface.compact || layer.frame)"
        :title="
          layer.frame?.parked
            ? '重新停靠'
            : canDock(layer.frame)
              ? surface.root
                ? '启用拖拽停靠'
                : '直接停靠'
              : '切换为悬浮'
        "
        :disabled="!allowed(pane.group.active, layer.frame ? 'move' : 'float')"
        @click="toggleMode(pane.group.active, layer.frame)"
      >
        <AppIcon :name="canDock(layer.frame) ? 'ion:pin-outline' : 'ion:copy-outline'" />
      </button>
      <button
        v-if="
          layer.frame &&
          !surface.compact &&
          !layer.frame.parked &&
          pane === layer.panes[0] &&
          pane.w >= 280
        "
        title="最小化组合"
        :disabled="!allowed(layer.frame.id, 'move')"
        @click="dock.minimize(layer.frame.id)"
      >
        <AppIcon name="ion:remove-outline" />
      </button>
      <button
        :title="max ? '还原' : '最大化'"
        :disabled="!max && !allowed(pane.group.active, 'maximize')"
        @click="max ? dock.unmaximize() : dock.maximize(pane.group.active)"
      >
        <AppIcon :name="max ? 'ion:contract-outline' : 'ion:square-outline'" />
      </button>
      <button
        class="dk-close"
        :class="{ 'dk-close-group': pane.group.tabs.length > 1 }"
        :title="pane.group.tabs.length > 1 ? '关闭整组' : '关闭'"
        :aria-label="
          pane.group.tabs.length > 1
            ? `关闭整组（${pane.group.tabs.length} 个标签）`
            : `关闭${activeTitle(pane.group)}`
        "
        :disabled="!allowed(pane.group.id, 'close')"
        :draggable="native"
        @dragstart.stop.prevent
        @click.stop="dock.close(pane.group.id)"
      >
        <AppIcon name="ion:close-outline" />
      </button>
    </div>
  </div>
</template>
