<script setup lang="ts">
import { onClickOutside, useElementSize, useFullscreen } from '@vueuse/core'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import AppIcon from '@/components/icons/AppIcon.vue'

import { createDock } from './controller'
import DockMenu from './DockMenu.vue'
import DockToolbar from './DockToolbar.vue'
import { useGesture } from './gesture'
import PanelBody from './PanelBody.vue'
import { cssBox, useSurface } from './surface'
import { allTabs, locate, tabs } from './tree'

import type { DockProps, Frame, Group } from './types'

const props = withDefaults(defineProps<DockProps>(), { fixedCenter: undefined })
const emit = defineEmits<{ change: [state: ReturnType<typeof dock.getLayout>] }>()
const root = ref<HTMLElement>(),
  stage = ref<HTMLElement>(),
  menu = ref<InstanceType<typeof DockMenu>>()
const dock = createDock(props)
const { state, allowed, max, peek, title, panels: registry, versions, locked, message } = dock
const { isFullscreen, toggle } = useFullscreen(root)
const { width, height } = useElementSize(stage)
const { width: containerWidth } = useElementSize(root)
watch(
  [width, height],
  ([w, h]) => {
    dock.area.value = { w, h }
  },
  { immediate: true },
)
const surface = useSurface(dock, containerWidth)
const { drag, divide, stretch, drop } = useGesture(dock, surface, stage)
const instances = computed(() =>
  allTabs(state.value).map((tab) => {
    const view = surface.value.visible.get(tab.id)
    return {
      tab,
      visible: !!view,
      style: view
        ? { ...cssBox(view.pane, view.z), '--dk-pane-height': `${view.pane.h}px` }
        : undefined,
    }
  }),
)
const rails = ['top', 'left', 'right', 'bottom', 'bottom-bar'] as const
let timeout: number | undefined
function hideSoon() {
  window.clearTimeout(timeout)
  timeout = window.setTimeout(() => (peek.value = ''), 350)
}
function show(id: string) {
  window.clearTimeout(timeout)
  peek.value = id
}
onBeforeUnmount(() => window.clearTimeout(timeout))
function begin(e: PointerEvent, id: string) {
  if (surface.value.compact) return
  focus(id)
  drag(e, id)
}
function focus(id: string) {
  const f = locate(state.value, id).frame
  if (f && state.value.windows.at(-1)?.id !== f.id) dock.activate(f.id)
  if (!f?.parked) show('')
}
function active(g: Group) {
  return g.tabs.find((t) => t.id === g.active)
}
function caption(f: Frame) {
  return tabs(f.tree).map(title).join(' · ')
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
  max.value = peek.value = ''
}
onClickOutside(root, escape)
watch(state, () => {
  emit('change', dock.getLayout())
})
defineExpose(dock)
</script>
<template>
  <section
    ref="root"
    class="dk-root"
    tabindex="-1"
    @keydown.esc="escape"
  >
    <DockToolbar
      :center-id="centerId"
      :fullscreen="isFullscreen"
      @fullscreen="toggle()"
    >
      <template #brand><slot name="brand" /></template>
      <template #tools><slot name="tools" /></template>
    </DockToolbar>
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
    <div class="dk-grid">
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
      >
        <div
          class="dk-plane"
          :style="{ width: surface.rootBox.w + 'px', height: surface.rootBox.h + 'px' }"
        >
          <div
            v-if="!state.root && !max"
            class="dk-empty"
          >
            <AppIcon
              name="ion:albums-outline"
              size="36"
            />
            使用「添加组件」打开面板
          </div>
          <template
            v-for="layer in surface.layers"
            :key="layer.frame?.id ?? 'main'"
          >
            <template v-if="layer.frame">
              <div
                class="dk-window"
                :style="cssBox(layer.box, layer.z)"
              />
              <div
                class="dk-caption"
                :data-window="layer.frame.id"
                :style="cssBox({ ...layer.box, h: 30 }, layer.z + 2)"
                @mouseenter="layer.frame.parked && show(layer.frame.id)"
                @mouseleave="layer.frame.parked && hideSoon()"
                @pointerdown="begin($event, layer.frame.id)"
                @contextmenu.prevent="menu?.show($event, layer.frame.id)"
                @dblclick="dock.maximize(layer.frame.id)"
              >
                <AppIcon name="ion:move-outline" />
                <strong>{{ caption(layer.frame) }}</strong>
                <button
                  title="窗口菜单"
                  @pointerdown.stop
                  @click="menu?.show($event, layer.frame.id)"
                >
                  <AppIcon name="ion:ellipsis-horizontal-outline" />
                </button>
                <button
                  title="重新停靠"
                  :disabled="!allowed(layer.frame.id, 'move')"
                  @pointerdown.stop
                  @click="dock.restore(layer.frame.id)"
                >
                  <AppIcon name="ion:pin-outline" />
                </button>
                <button
                  title="最小化组合"
                  :disabled="!allowed(layer.frame.id, 'move')"
                  @pointerdown.stop
                  @click="dock.park(layer.frame.id, 'bottom-bar')"
                >
                  <AppIcon name="ion:remove-outline" />
                </button>
                <button
                  title="最大化组合"
                  :disabled="!allowed(layer.frame.id, 'maximize')"
                  @pointerdown.stop
                  @click="dock.maximize(layer.frame.id)"
                >
                  <AppIcon name="ion:square-outline" />
                </button>
                <button
                  title="关闭组合"
                  :disabled="!allowed(layer.frame.id, 'close')"
                  @pointerdown.stop
                  @click="dock.close(layer.frame.id)"
                >
                  <AppIcon name="ion:close-outline" />
                </button>
              </div>
              <template v-if="!locked && !layer.frame.parked && allowed(layer.frame.id, 'resize')">
                <div
                  v-for="dir in ['n', 's', 'e', 'w', 'nw', 'ne', 'se', 'sw']"
                  :key="dir"
                  class="dk-handle"
                  :class="'dk-' + dir"
                  :style="{ ...cssBox(layer.box, layer.z + 5), cursor: dir + '-resize' }"
                  @pointerdown="stretch($event, layer, dir)"
                />
              </template>
            </template>
            <div
              v-for="p in layer.panes"
              :key="p.group.id"
              class="dk-bar"
              :style="cssBox({ ...p, h: 0 }, layer.z + 2)"
              @mouseenter="layer.frame?.parked && show(layer.frame.id)"
              @mouseleave="layer.frame?.parked && hideSoon()"
              @pointerdown="begin($event, p.group.id)"
              @dblclick="dock.maximize(p.group.active)"
              @contextmenu.prevent="menu?.show($event, p.group.active)"
            >
              <div
                class="dk-tabs"
                role="tablist"
              >
                <button
                  v-for="t in p.group.tabs"
                  :key="t.id"
                  :title="title(t)"
                  :data-tab-id="t.id"
                  role="tab"
                  :aria-selected="p.group.active === t.id"
                  :class="{ chosen: p.group.active === t.id, multi: p.group.tabs.length > 1 }"
                  @pointerdown.stop="begin($event, t.id)"
                  @click="dock.activate(t.id)"
                  @contextmenu.stop.prevent="menu?.show($event, t.id)"
                >
                  <AppIcon :name="registry.get(t.type)?.icon ?? 'ion:cube-outline'" />
                  {{ title(t) }}
                  <AppIcon
                    v-if="t.pinned || (state.fixed && centerId === t.id)"
                    name="ion:pin-outline"
                  />
                  <small v-if="t.channel && t.channel !== 'A'">{{ t.channel }}</small>
                </button>
              </div>
              <div
                class="dk-actions"
                @pointerdown.stop
                @dblclick.stop
              >
                <button
                  :title="(active(p.group)?.title ?? '组件') + '菜单'"
                  @click="menu?.show($event, p.group.active)"
                >
                  <AppIcon name="ion:ellipsis-horizontal-outline" />
                </button>
                <button
                  :title="max ? '还原' : '最大化'"
                  :disabled="!max && !allowed(p.group.active, 'maximize')"
                  @click="max ? (max = '') : dock.maximize(p.group.active)"
                >
                  <AppIcon :name="max ? 'ion:contract-outline' : 'ion:square-outline'" />
                </button>
                <button
                  title="关闭"
                  :disabled="!allowed(p.group.active, 'close')"
                  @click="dock.close(p.group.active)"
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
                :style="cssBox(b, layer.z + 3)"
                :aria-disabled="b.disabled"
                @pointerdown="divide($event, [b], layer)"
                @dblclick="dock.equalize(b.split.id)"
              />
              <div
                v-for="(j, i) in layer.joints"
                :key="i"
                class="dk-joint"
                title="拖动交点调整相邻区域"
                :style="cssBox({ x: j.x - 7, y: j.y - 7, w: 14, h: 14 }, layer.z + 4)"
                @pointerdown="divide($event, j.bars, layer)"
                @dblclick="equal(j.bars.map((b) => b.split.id))"
              />
            </template>
          </template>
          <PanelBody
            v-for="v in instances"
            v-show="v.visible"
            :key="
              JSON.stringify([userId, storageKey, v.tab.id, v.tab.type, versions.get(v.tab.id)])
            "
            :tab="v.tab"
            :visible="v.visible"
            :style="v.style"
            @pointerdown.capture="focus(v.tab.id)"
            @mouseenter="peek === locate(state, v.tab.id).frame?.id && show(peek)"
            @mouseleave="peek && hideSoon()"
          />
          <template v-if="drop">
            <div
              class="dk-preview"
              :style="cssBox(drop.box)"
            >
              {{ drop.anchor ? '' : drop.label }}
            </div>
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
    <DockMenu ref="menu" />
    <div
      v-if="message"
      role="status"
      class="dk-toast"
    >
      {{ message }}
    </div>
    <slot name="status" />
  </section>
</template>
<style src="./dock.css"></style>
