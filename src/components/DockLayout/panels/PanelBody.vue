<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, onErrorCaptured, provide, ref, watch } from 'vue'

import { locate } from '../layout/tree'
import { useDockLayout } from '../workspace/controller'
import { panelKey } from './panel'

import type { DockTab } from '../types'

const props = defineProps<{ tab: DockTab; visible: boolean }>()
const dock = useDockLayout()
const shown = computed(() => props.visible)
const body = ref<HTMLElement>()
const { width, height } = useElementSize(body)
const panel = computed(() => dock.panels.value.get(props.tab.type))
const channel = computed(() => props.tab.channel ?? 'A')
const error = ref(false),
  mounted = ref(false)
watch(
  shown,
  (v) => {
    if (v) mounted.value = true
  },
  { immediate: true },
)
onErrorCaptured(() => {
  error.value = true
  return false
})
provide(panelKey, {
  tab: computed(() => props.tab),
  visible: shown,
  size: computed(() => ({ width: width.value, height: height.value })),
  selection: computed(() => dock.channels.value.get(channel.value)),
  publish: (data) => dock.channels.value.set(channel.value, data),
  setTitle: (title) =>
    dock.edit((s) => {
      const tab = locate(s, props.tab.id).tab
      if (tab) tab.title = title
    }, false),
})
</script>
<template>
  <div
    class="dk-body"
    :data-panel="tab.id"
  >
    <div
      ref="body"
      style="height: 100%; flex: none"
    >
      <div
        v-if="error"
        class="dk-empty"
      >
        组件加载失败
        <button @click="dock.refresh(tab.id)">重试</button>
      </div>
      <component
        :is="panel.component"
        v-else-if="panel && (shown || (mounted && panel.keepAlive !== false))"
        v-bind="{ ...panel.props, ...tab.params }"
      />
    </div>
  </div>
</template>
