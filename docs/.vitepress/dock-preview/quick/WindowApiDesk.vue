<script setup lang="ts">
import { DockLayout, group, workspace } from '@/components/DockLayout'

import TaskChecklist from './TaskChecklist.vue'
import WindowActions from './WindowActions.vue'

const panels = [{ id: 'tasks', title: '巡检清单', component: TaskChecklist }]
const initial = workspace(group('tasks'))
</script>

<template>
  <DockLayout
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    :storage="false"
    :library="false"
  >
    <template #tools>
      <WindowActions />
    </template>
  </DockLayout>
</template>
