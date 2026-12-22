<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, workspace } from '@/components/DockLayout'

import type { DockPanel } from '@/components/DockLayout'

const desk = ref<InstanceType<typeof DockLayout>>()
const monitor = () => import('@/views/dock-lab/MonitorPanel.vue')
const panels: DockPanel[] = [
  { id: 'trend', title: '实时曲线', component: monitor },
  {
    id: 'tree',
    title: '设备树',
    component: monitor,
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
    style="height: 100dvh"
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
