<script setup lang="ts">
import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import ShiftNotes from './ShiftNotes.vue'
import TaskChecklist from './TaskChecklist.vue'

const panels = [
  { id: 'tasks', title: '巡检清单', component: TaskChecklist },
  { id: 'notes', title: '交班记录', component: ShiftNotes },
]

const initial = workspace(split(group('tasks'), group('notes'), 'x', 0.4))
</script>

<template>
  <DockLayout
    style="height: 260px"
    :panels="panels"
    :initial-layout="initial"
    :storage="false"
    :toolbar="false"
    :library="false"
  />
</template>
