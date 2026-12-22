<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, workspace } from '@/components/DockLayout'

import type { DockPanel } from '@/components/DockLayout'

const desk = ref<InstanceType<typeof DockLayout>>()
const monitor = () => import('@/views/dock-lab/MonitorPanel.vue')
const panels: DockPanel[] = [
  { id: 'info', title: '设备属性', component: monitor },
  { id: 'live', title: '实时数据', component: monitor },
]
const initial = workspace(group('info', 'live'))
</script>

<template>
  <DockLayout
    ref="desk"
    context-menu
    style="height: 100dvh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="drag-split"
  >
    <template #tools>
      <button
        type="button"
        @click="desk?.dock('live', 'bottom', 'info')"
      >
        上下分屏
      </button>
    </template>
  </DockLayout>
</template>
