<script setup lang="ts">
import { useElementSize, useFullscreen } from '@vueuse/core'
import { computed, ref, shallowReactive, watch } from 'vue'

import { createDock } from './controller'
import DockCanvas from './DockCanvas.vue'
import DockToolbar from './DockToolbar.vue'
import PanelBody from './PanelBody.vue'
import { cssBox } from './surface'
import { allTabs, locate } from './tree'

import type { Surface } from './surface'
import type { DockProps } from './types'

const props = withDefaults(defineProps<DockProps>(), { fixedCenter: undefined })
const emit = defineEmits<{ change: [state: ReturnType<typeof dock.getLayout>] }>()
const root = ref<HTMLElement>()
const dock = createDock(props)
const { state, peek, versions, message, focus, show, hideSoon } = dock
const { isFullscreen, toggle } = useFullscreen(root)
const { width: containerWidth } = useElementSize(root)
const canvases = shallowReactive(new Map<string, { plane: HTMLElement; surface: Surface }>())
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
    @keydown.esc="dock.max.value = ''"
  >
    <DockToolbar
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
    />
    <Teleport
      v-for="[id, host] in dock.popouts.targets"
      :key="id"
      :to="host"
    >
      <DockCanvas
        :id="id"
        :container-width="0"
        @register="register"
      />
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
<style src="./dock.css"></style>
