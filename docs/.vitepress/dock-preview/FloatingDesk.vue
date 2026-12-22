<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, workspace } from '@/components/DockLayout'
import DeviceTree from '@/views/dock-lab/panels/DeviceTree.vue'
import LiveTrend from '@/views/dock-lab/panels/LiveTrend.vue'

import type { DockApi, DockPanel } from '@/components/DockLayout'

const desk = ref<DockApi>()
const panels: DockPanel[] = [
  { id: 'trend', title: '实时曲线', component: LiveTrend },
  {
    id: 'tree',
    title: '设备树',
    component: DeviceTree,
    defaultMode: 'float',
    width: 320,
    height: 280,
  },
]
const initial = workspace(group('trend'))
</script>

<template>
  <DockLayout
    ref="desk"
    context-menu
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="drag-floating"
  >
    <template #tools>
      <button
        type="button"
        @click="desk?.open('tree')"
      >
        打开设备树
      </button>
    </template>
  </DockLayout>
</template>
