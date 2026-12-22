<script setup lang="ts">
import { computed } from 'vue'

import { useDockLayout } from '@/components/DockLayout'

const desk = useDockLayout()
// 示例使用默认的单副屏上限。
const screen = computed(() => desk.getWindows()[0])
const task = computed(() => desk.getPanelInfo('tasks'))
</script>

<template>
  <button
    type="button"
    @click="desk.openWindow(screen?.id)"
  >
    {{ screen?.open ? '定位副屏' : '打开空白副屏' }}
  </button>
  <button
    v-if="!task"
    type="button"
    @click="desk.open('tasks')"
  >
    重新打开清单
  </button>
  <button
    v-else-if="task.windowId"
    type="button"
    @click="desk.moveToMain('tasks')"
  >
    清单移回主屏
  </button>
  <button
    v-else
    type="button"
    :disabled="!screen?.open"
    @click="screen && desk.moveToWindow('tasks', screen.id)"
  >
    清单移入副屏
  </button>
  <button
    type="button"
    :disabled="!screen"
    @click="screen && desk.recallWindow(screen.id)"
  >
    收回副屏
  </button>
</template>
