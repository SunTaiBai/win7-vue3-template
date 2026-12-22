<script setup lang="ts">
import { useElementSize, useFullscreen } from '@vueuse/core'
import { computed, onMounted, ref, watch } from 'vue'

import DockCanvas from './canvas/DockCanvas.vue'
import { cssBox } from './canvas/surface'
import DockToolbar from './controls/DockToolbar.vue'
import { allTabs, locate } from './layout/tree'
import PanelBody from './panels/PanelBody.vue'
import { publicApi } from './workspace/api'
import { createDock } from './workspace/controller'

import type { Surface } from './canvas/surface'
import type { DockProps } from './types'

const props = withDefaults(defineProps<DockProps>(), {
  fixedCenter: undefined,
  storage: undefined,
  toolbar: true,
  library: true,
  contextMenu: false,
})
const emit = defineEmits<{
  change: [state: ReturnType<typeof dock.getLayout>]
  ready: [state: ReturnType<typeof dock.getLayout>]
}>()
const root = ref<HTMLElement>()
const dock = createDock(props)
const { state, peek, versions, message, focus, show, hideSoon } = dock
const { isFullscreen, toggle } = useFullscreen(root)
const { width: containerWidth } = useElementSize(root)
const { canvases } = dock
function register(id: string, plane?: HTMLElement, surface?: Surface) {
  if (plane && surface) canvases.set(id, { plane, surface })
  else canvases.delete(id)
}
// 每个面板实例只创建一次，跨窗口时仅改变挂载目标。
const instances = computed(() =>
  allTabs(state.value).map((tab) => {
    const frame = locate(state.value, tab.id).frame
    const id = dock.owner(frame)
    const canvas = canvases.get(id)
    const view = canvas?.surface.value.visible.get(tab.id)
    return {
      tab,
      plane: (view?.frameId && canvas?.surface.value.hosts.get(view.frameId)) || canvas?.plane,
      visible: !!view,
      style: view
        ? { ...cssBox(view.pane, view.z, view.origin), '--dk-pane-height': `${view.pane.h}px` }
        : undefined,
    }
  }),
)
onMounted(() => {
  watch(
    dock.ready,
    (ready) => {
      if (ready) emit('ready', dock.getLayout())
    },
    { immediate: true, flush: 'post' },
  )
})
watch(state, () => {
  emit('change', dock.getLayout())
})
defineExpose(publicApi(dock))
</script>
<template>
  <section
    ref="root"
    class="dk-root"
    tabindex="-1"
    @keydown.esc="dock.max.value = ''"
  >
    <DockToolbar
      v-if="toolbar"
      :center-id="centerId"
      :fullscreen="isFullscreen"
      @fullscreen="toggle()"
    >
      <template #brand><slot name="brand" /></template>
      <template #tools><slot name="tools" /></template>
    </DockToolbar>

    <DockCanvas
      id=""
      :center-id="centerId"
      :container-width="containerWidth"
      @register="register"
    >
      <template
        v-if="$slots.empty"
        #empty="context"
      >
        <slot
          name="empty"
          v-bind="context"
        />
      </template>
    </DockCanvas>
    <Teleport
      v-for="[id, host] in dock.popouts.targets"
      :key="id"
      :to="host"
    >
      <DockCanvas
        :id="id"
        :container-width="0"
        @register="register"
      >
        <template
          v-if="$slots.empty"
          #empty="context"
        >
          <slot
            name="empty"
            v-bind="context"
          />
        </template>
      </DockCanvas>
      <div
        v-if="message"
        role="status"
        class="dk-toast"
      >
        {{ message }}
      </div>
    </Teleport>
    <Teleport
      v-for="v in instances"
      :key="JSON.stringify([userId, storageKey, v.tab.id, v.tab.type, versions.get(v.tab.id)])"
      :to="v.plane ?? 'body'"
      :disabled="!v.plane"
    >
      <PanelBody
        v-show="v.visible"
        :tab="v.tab"
        :visible="v.visible"
        :class="{ 'dk-dragging': dock.dragging.value.has(v.tab.id) }"
        :style="v.style"
        @pointerdown.capture="focus(v.tab.id)"
        @mouseenter="peek === locate(state, v.tab.id).frame?.id && show(peek)"
        @mouseleave="peek && hideSoon()"
      />
    </Teleport>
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
<style>
@import './styles/base.css';
@import './styles/canvas.css';
@import './styles/tabs.css';
@import './styles/interactions.css';
@import './styles/menus.css';
@import './styles/responsive.css';
</style>
