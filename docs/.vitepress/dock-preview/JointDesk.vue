<script setup lang="ts">
import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import SizePanel from './SizePanel.vue'

import type { DockPanel } from '@/components/DockLayout'

const panels: DockPanel[] = [
  { id: 'nw', title: '左上', component: SizePanel },
  { id: 'ne', title: '右上', component: SizePanel },
  { id: 'sw', title: '左下', component: SizePanel },
  { id: 'se', title: '右下', component: SizePanel },
]
const initial = workspace(
  split(split(group('nw'), group('ne'), 'x'), split(group('sw'), group('se'), 'x'), 'y'),
)
</script>

<template>
  <DockLayout
    context-menu
    style="height: 100dvh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="drag-joint"
  />
</template>
