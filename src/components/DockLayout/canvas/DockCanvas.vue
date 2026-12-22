<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import AppIcon from '@/components/icons/AppIcon.vue'

import DockLibrary from '../controls/DockLibrary.vue'
import DockMenu from '../controls/DockMenu.vue'
import { useGesture } from '../interactions/gesture'
import { locate, tabs } from '../layout/tree'
import { useDockLayout } from '../workspace/controller'
import DockTabBar from './DockTabBar.vue'
import { cssBox, useStageSize, useSurface } from './surface'

import type { DockNode, Frame } from '../types'
import type { Surface } from './surface'
import type { ComponentPublicInstance } from 'vue'

const props = defineProps<{ id: string; centerId?: string; containerWidth: number }>()
const emit = defineEmits<{ register: [id: string, plane?: HTMLElement, surface?: Surface] }>()
const dock = useDockLayout()
const { state, allowed, peek, title, locked, show, hideSoon, focus } = dock
const stage = ref<HTMLElement>(),
  plane = ref<HTMLElement>(),
  menu = ref<InstanceType<typeof DockMenu>>()
const size = useStageSize(stage)
watch(size, (v) => {
  if (props.id) dock.sizes.set(props.id, v)
  else dock.area.value = v
})
onBeforeUnmount(() => dock.sizes.delete(props.id))
const surface = useSurface(
  dock,
  computed(() => props.containerWidth),
  props.id,
  size,
)
function bindHost(frame: Frame | undefined, el: Element | ComponentPublicInstance | null) {
  if (!frame) return
  if (el) surface.value.hosts.set(frame.id, el as HTMLElement)
  else surface.value.hosts.delete(frame.id)
}
const max = computed(() => surface.value.maximized)
// 只提示当前可执行的操作。预设但尚未打开的副屏不能作为拖动来源。
const emptyMessage = computed(() => {
  if (!dock.ready.value) return '正在加载布局…'
  if (locked.value) return '布局已锁定'
  if (!dock.panels.value.size) return '暂无可用组件'
  const canDrag = (node?: DockNode) =>
    tabs(node).some((tab) => allowed(tab.id, props.id ? 'float' : 'move'))
  const canTransfer =
    (!!props.id && canDrag(state.value.root)) ||
    state.value.windows.some((frame) => {
      const host = dock.owner(frame)
      return host !== props.id && (!host || dock.popouts.targets.has(host)) && canDrag(frame.tree)
    })
  if (dock.library.value) {
    return canTransfer ? '从其他窗口拖入组件，或点击左侧图标添加' : '点击左侧图标添加组件'
  }
  return canTransfer ? '从其他窗口拖入组件' : '暂无停靠组件'
})
const screenTitle = computed(() => state.value.screens?.find((s) => s.id === props.id)?.title)
if (props.id) {
  watch(
    () =>
      screenTitle.value ||
      [...tabs(surface.value.root).map(title), ...surface.value.frames.map((f) => f.title)].join(
        ' · ',
      ),
    (value) => {
      const doc = dock.popouts.targets.get(props.id)?.ownerDocument
      if (doc) doc.title = value || '独立工作区'
    },
    { immediate: true },
  )
}
onMounted(() => emit('register', props.id, plane.value, surface))
onBeforeUnmount(() => emit('register', props.id))
const { drag, divide, stretch, drop, native, startDrag, dragOver, receive, leave, endDrag } =
  useGesture(dock, surface, stage)
const rails = ['top', 'left', 'right', 'bottom', 'bottom-bar'] as const
function begin(e: PointerEvent, id: string) {
  if (surface.value.compact && !locate(state.value, id).frame) return
  focus(id)
  drag(e, id)
}
function openMenu(event: MouseEvent, id: string) {
  menu.value?.show(event, id)
}
function equal(ids: string[]) {
  dock.edit((s) => {
    for (const id of ids) {
      const n = locate(s, id).node
      if (n && 'axis' in n && allowed(id, 'resize')) n.ratio = 0.5
    }
  })
}
function escape() {
  menu.value?.hide()
  dock.max.value = peek.value = ''
}
</script>
<template>
  <div
    v-if="id"
    class="dk-header dk-popup-header"
  >
    <div class="dk-tools">
      <strong
        :draggable="allowed(id, 'move')"
        :title="surface.root ? '拖动整个组合' : undefined"
        @dragstart.stop="startDrag($event, id)"
        @dragend="endDrag"
      >
        <AppIcon :name="surface.root ? 'ion:move-outline' : 'ion:albums-outline'" />
        {{ screenTitle || '独立工作区' }}
      </strong>
      <div class="dk-space" />
      <button
        :disabled="locked || !dock.past.value.length"
        title="撤销"
        @click="dock.undo"
      >
        <AppIcon name="ion:arrow-undo-outline" />
      </button>
      <button
        :disabled="locked || !dock.future.value.length"
        title="重做"
        @click="dock.redo"
      >
        <AppIcon name="ion:arrow-redo-outline" />
      </button>
      <button
        title="收回到工作台"
        :disabled="locked"
        @click="dock.recallWindow(id)"
      >
        <AppIcon name="ion:albums-outline" />
        收回到工作台
      </button>
    </div>
  </div>
  <select
    v-if="surface.compact && surface.current"
    class="dk-switch"
    aria-label="切换工作区面板"
    :value="surface.current.id"
    @change="dock.activate(($event.target as HTMLSelectElement).value)"
  >
    <option
      v-for="tab in surface.choices"
      :key="tab.id"
      :value="tab.id"
    >
      {{ title(tab) }}
    </option>
  </select>
  <DockLibrary
    v-if="dock.library.value"
    :id="id"
  />
  <div class="dk-workspace">
    <div
      class="dk-grid"
      @keydown.esc="escape"
    >
      <div
        v-for="side in rails"
        v-show="!max && !surface.compact"
        :key="side"
        class="dk-rail"
        :class="'dk-' + side"
      >
        <button
          v-for="item in surface.frames.filter((f) => f.frame.parked === side)"
          :key="item.frame.id"
          @mouseenter="side !== 'bottom-bar' && show(item.frame.id)"
          @mouseleave="hideSoon"
          @click="side === 'bottom-bar' ? dock.restore(item.frame.id) : show(item.frame.id)"
          @contextmenu="openMenu($event, item.frame.id)"
        >
          {{ item.title }}
        </button>
      </div>
      <div
        ref="stage"
        class="dk-stage"
        @dragover="dragOver"
        @drop="receive"
        @dragleave="leave"
      >
        <div
          ref="plane"
          class="dk-plane"
          :style="{ width: surface.rootBox.w + 'px', height: surface.rootBox.h + 'px' }"
        >
          <div
            v-if="!surface.root && !max"
            class="dk-empty"
          >
            <slot
              name="empty"
              :window-id="id"
              :locked="locked"
            >
              <AppIcon
                name="ion:albums-outline"
                :size="36"
              />
              {{ emptyMessage }}
            </slot>
          </div>
          <div
            v-for="layer in surface.layers"
            :key="layer.frame?.id ?? 'main'"
            :ref="(el) => bindHost(layer.frame, el)"
            :class="layer.frame ? 'dk-window' : 'dk-base'"
            :style="layer.frame ? cssBox(layer.box, layer.z) : undefined"
          >
            <template
              v-if="
                layer.frame && !locked && !layer.frame.parked && allowed(layer.frame.id, 'resize')
              "
            >
              <div
                v-for="dir in ['n', 's', 'e', 'w', 'nw', 'ne', 'se', 'sw']"
                :key="dir"
                class="dk-handle"
                :class="'dk-' + dir"
                :style="{
                  ...cssBox(layer.box, layer.z + 5, layer.origin),
                  cursor: dir + '-resize',
                }"
                @pointerdown="stretch($event, layer, dir)"
              />
            </template>
            <DockTabBar
              v-for="pane in layer.panes"
              :key="pane.group.id"
              :pane="pane"
              :layer="layer"
              :surface="surface"
              :center-id="centerId"
              :native="native"
              @begin="begin"
              @start-drag="startDrag"
              @end-drag="endDrag"
              @menu="openMenu"
            />
            <template v-if="!locked && !max">
              <div
                v-for="b in layer.bars"
                :key="b.split.id"
                class="dk-divider"
                :class="'dk-' + b.split.axis"
                :style="cssBox(b, layer.z + 3, layer.origin)"
                :aria-disabled="b.disabled"
                @pointerdown="divide($event, [b], layer)"
                @dblclick="dock.equalize(b.split.id)"
              />
              <div
                v-for="(j, i) in layer.joints"
                :key="i"
                class="dk-joint"
                title="拖动交点调整相邻区域"
                :style="cssBox({ x: j.x - 7, y: j.y - 7, w: 14, h: 14 }, layer.z + 4, layer.origin)"
                @pointerdown="divide($event, j.bars, layer)"
                @dblclick="equal(j.bars.map((b) => b.split.id))"
              />
            </template>
          </div>

          <template v-if="drop">
            <div
              v-if="!drop.moving || drop.anchor"
              class="dk-preview"
              :style="cssBox(drop.box)"
            />
            <div
              v-if="drop.guide"
              class="dk-guide"
              :style="cssBox(drop.guide)"
            >
              <b
                v-for="(text, i) in ['↑', '←', '▣', '→', '↓']"
                :key="i"
                :class="{
                  chosen: ['top', 'left', 'center', 'right', 'bottom'][i] === drop.anchor?.side,
                }"
              >
                {{ text }}
              </b>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
  <DockMenu ref="menu" />
</template>
