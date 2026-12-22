<script setup lang="ts">
import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import FlowReading from './FlowReading.vue'
import PumpPicker from './PumpPicker.vue'

import type { DockPanel } from '@/components/DockLayout'

const panels: DockPanel[] = [
  { id: 'picker', title: '选择设备', component: PumpPicker },
  { id: 'reader', title: '读数', component: FlowReading, instanceMode: 'multiple' },
]
const initial = workspace(
  split(
    group('picker'),
    split(
      group({ id: 'top', type: 'reader', title: '上方读数' }),
      group({ id: 'bottom', type: 'reader', title: '下方读数', channel: 'B' }),
      'y',
    ),
    'x',
    0.4,
  ),
)
</script>

<template>
  <DockLayout
    :context-menu="['channel', 'refresh', 'close']"
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    :storage="false"
  />
</template>
