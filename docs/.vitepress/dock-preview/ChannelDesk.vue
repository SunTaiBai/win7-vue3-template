<script setup lang="ts">
import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import SignalPanel from './SignalPanel.vue'

import type { DockPanel } from '@/components/DockLayout'

const panels: DockPanel[] = [
  { id: 'picker', title: '选择设备', component: SignalPanel, props: { picker: true } },
  { id: 'reader', title: '读数', component: SignalPanel, multiple: true },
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
    context-menu
    style="height: 100dvh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="signal-desk"
  />
</template>
