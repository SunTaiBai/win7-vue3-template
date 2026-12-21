<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import AppIcon from '@/components/icons/AppIcon.vue'

import DockLibrary from '../controls/DockLibrary.vue'
import DockMenu from '../controls/DockMenu.vue'
import { useGesture } from '../interactions/gesture'
import { locate, tabs } from '../layout/tree'
import { useDockLayout } from '../workspace/controller'
import { cssBox, useSurface } from './surface'

import type { Frame, Group } from '../types'
import type { Surface } from './surface'
import type { ComponentPublicInstance, ObjectDirective } from 'vue'

const props = defineProps<{ id: string; centerId?: string; containerWidth: number }>()
const emit = defineEmits<{ register: [id: string, plane?: HTMLElement, surface?: Surface] }>()
const dock = useDockLayout()
const { state, allowed, peek, title, panels: registry, locked, show, hideSoon, focus } = dock
const stage = ref<HTMLElement>(),
  plane = ref<HTMLElement>(),
  menu = ref<InstanceType<typeof DockMenu>>()
const { width, height } = useElementSize(stage)
const size = computed(() => ({ w: width.value, h: height.value }))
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
if (props.id) {
  watch(
    () =>
      [...tabs(surface.value.root).map(title), ...surface.value.frames.map((f) => f.title)].join(
        ' · ',
      ),
    (value) => {
      const doc = dock.popouts.targets.get(props.id)?.ownerDocument
      if (doc) doc.title = value || '独立工作区'
    },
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
  if (!native.value || e.pointerType !== 'mouse') drag(e, id)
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
  return frame && (!surface.value.root || !frame.dockable)
}
function toggleMode(id: string, frame?: Frame) {
  if (frame?.parked) dock.restore(id)
  else dock.setMode(id, canDock(frame) ? 'dock' : 'float')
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
        独立工作区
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
        @click="dock.popouts.recall(id)"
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
  <DockLibrary :id="id" />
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
          @contextmenu.prevent="menu?.show($event, item.frame.id)"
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
            <AppIcon
              name="ion:albums-outline"
              :size="36"
            />
            {{ id ? '从其他窗口拖入组件，或点击左侧图标添加' : '点击左侧图标添加组件' }}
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
            <div
              v-for="p in layer.panes"
              :key="p.group.id"
              class="dk-bar"
              :data-window="layer.frame?.id"
              :data-dockable="layer.frame?.dockable || undefined"
              :class="{
                'dk-dragging': dock.dragging.value.has(p.group.active),
                'dk-narrow': p.w < 280,
              }"
              :style="cssBox({ ...p, h: 0 }, layer.z + 2, layer.origin)"
              :draggable="native && allowed(p.group.id, 'move')"
              @mouseenter="layer.frame?.parked && show(layer.frame.id)"
              @mouseleave="layer.frame?.parked && hideSoon()"
              @pointerdown="begin($event, p.group.id)"
              @dragstart.stop="startDrag($event, p.group.id)"
              @dragend.stop="endDrag"
              @dblclick="dock.maximize(p.group.active)"
              @contextmenu.prevent="menu?.show($event, p.group.active)"
            >
              <button
                v-if="
                  layer.frame &&
                  p === layer.panes[0] &&
                  ('axis' in layer.frame.tree || p.group.tabs.length > 1)
                "
                class="dk-grip"
                title="拖动整个悬浮组合，点击打开组合菜单"
                :draggable="native && allowed(layer.frame.id, 'move')"
                @pointerdown.stop="begin($event, layer.frame.id)"
                @dragstart.stop="startDrag($event, layer.frame.id)"
                @dragend.stop="endDrag"
                @click.stop="menu?.show($event, layer.frame.id)"
                @contextmenu.stop.prevent="menu?.show($event, layer.frame.id)"
                @dblclick.stop="dock.maximize(layer.frame.id)"
              >
                <AppIcon name="ion:move-outline" />
              </button>
              <div
                v-reveal-tab="p.group.active"
                class="dk-tabs"
                role="tablist"
              >
                <div
                  v-for="t in p.group.tabs"
                  :key="t.id"
                  class="dk-tab-entry"
                  role="presentation"
                  :class="{ chosen: p.group.active === t.id, multi: p.group.tabs.length > 1 }"
                  @contextmenu.stop.prevent="menu?.show($event, t.id)"
                >
                  <button
                    :title="title(t)"
                    :data-tab-id="t.id"
                    role="tab"
                    :aria-selected="p.group.active === t.id"
                    :draggable="native && allowed(t.id, 'move')"
                    @pointerdown.stop="begin($event, t.id)"
                    @dragstart.stop="startDrag($event, t.id)"
                    @dragend.stop="endDrag"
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
                    v-if="p.group.tabs.length > 1"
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
                  p.w >= 360 &&
                  allowed(p.group.active, 'move')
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
                  :title="activeTitle(p.group) + '菜单'"
                  @click="menu?.show($event, p.group.active)"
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
                  :disabled="!allowed(p.group.active, layer.frame ? 'move' : 'float')"
                  @click="toggleMode(p.group.active, layer.frame)"
                >
                  <AppIcon :name="canDock(layer.frame) ? 'ion:pin-outline' : 'ion:copy-outline'" />
                </button>
                <button
                  v-if="
                    layer.frame &&
                    !surface.compact &&
                    !layer.frame.parked &&
                    p === layer.panes[0] &&
                    p.w >= 280
                  "
                  title="最小化组合"
                  :disabled="!allowed(layer.frame.id, 'move')"
                  @click="dock.park(layer.frame.id, 'bottom-bar')"
                >
                  <AppIcon name="ion:remove-outline" />
                </button>
                <button
                  :title="max ? '还原' : '最大化'"
                  :disabled="!max && !allowed(p.group.active, 'maximize')"
                  @click="max ? (dock.max.value = '') : dock.maximize(p.group.active)"
                >
                  <AppIcon :name="max ? 'ion:contract-outline' : 'ion:square-outline'" />
                </button>
                <button
                  class="dk-close"
                  :class="{ 'dk-close-group': p.group.tabs.length > 1 }"
                  :title="p.group.tabs.length > 1 ? '关闭整组' : '关闭'"
                  :aria-label="
                    p.group.tabs.length > 1
                      ? `关闭整组（${p.group.tabs.length} 个标签）`
                      : `关闭${activeTitle(p.group)}`
                  "
                  :disabled="!allowed(p.group.id, 'close')"
                  :draggable="native"
                  @dragstart.stop.prevent
                  @click.stop="dock.close(p.group.id)"
                >
                  <AppIcon name="ion:close-outline" />
                </button>
              </div>
            </div>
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
