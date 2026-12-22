<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, workspace } from '@/components/DockLayout'

import type { DockPanel } from '@/components/DockLayout'

const desk = ref<InstanceType<typeof DockLayout>>()
const monitor = () => import('@/views/dock-lab/MonitorPanel.vue')
const panels: DockPanel[] = [
  { id: 'trend', title: '实时曲线', component: monitor },
  { id: 'info', title: '设备属性', component: monitor },
]
const initial = workspace(group('trend'))
initial.windows.push({
  id: 'properties',
  tree: group('info'),
  x: 90,
  y: 52,
  w: 360,
  h: 270,
  dockable: true,
})
</script>

<template>
  <DockLayout
    ref="desk"
    context-menu
    style="height: 100dvh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="drag-docking"
  >
    <template #tools>
      <button
        type="button"
        @click="desk?.dock('info', 'right', 'trend')"
      >
        直接靠右
      </button>
    </template>
  </DockLayout>
</template>
