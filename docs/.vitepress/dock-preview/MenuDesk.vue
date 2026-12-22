<script setup lang="ts">
import { computed, ref } from 'vue'

import { DockLayout, group, workspace } from '@/components/DockLayout'
import HistoryTrend from '@/views/dock-lab/panels/HistoryTrend.vue'
import LiveTrend from '@/views/dock-lab/panels/LiveTrend.vue'

import type { DockApi, DockMenuConfig, DockPanel } from '@/components/DockLayout'

const desk = ref<DockApi>()
const enabled = ref(true)
const panels: DockPanel[] = [
  { id: 'trend', title: '实时曲线', component: LiveTrend },
  { id: 'history', title: '历史趋势', component: HistoryTrend, contextMenu: false },
]
const initial = workspace(group('trend', 'history'))
const menu: DockMenuConfig = [
  'refresh',
  'channel',
  {
    label: '查看历史趋势',
    visible: ({ tab }) => tab?.type === 'trend',
    onSelect: (_, api) => api.activate('history'),
  },
  'split',
  'float',
  'restore',
]
const curve = computed(() => desk.value?.getPanelInfo('trend'))
function switchChannel() {
  desk.value?.setChannel('trend', curve.value?.tab?.channel === 'B' ? 'A' : 'B')
}
</script>

<template>
  <div class="api-demo">
    <header>
      <button @click="enabled = !enabled">{{ enabled ? '关闭标题菜单' : '启用标题菜单' }}</button>
      <button @click="switchChannel">切换曲线联动组</button>
      <button
        v-if="curve?.grouped"
        @click="desk?.splitTab('history', 'right')"
      >
        右侧拆分
      </button>
      <button
        v-else
        @click="desk?.resetLayout()"
      >
        恢复布局
      </button>
      <strong>实时曲线 · {{ curve?.tab?.channel || 'A' }} 组</strong>
    </header>
    <DockLayout
      ref="desk"
      class="api-canvas"
      :panels="panels"
      :initial-layout="initial"
      :context-menu="enabled ? menu : false"
      :link-channels="['A', 'B']"
      :toolbar="false"
      :library="false"
      :storage="false"
    />
  </div>
</template>

<style scoped>
.api-demo {
  display: flex;
  flex-direction: column;
  height: 100vh;
  color: rgb(var(--color-foreground));
}
.api-canvas {
  flex: 1 1 0;
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 8px 12px;
  border-bottom: 1px solid rgb(var(--color-default));
}
button {
  padding: 5px 12px;
  margin: 3px 8px 3px 0;
  background: rgb(var(--color-surface));
  border: 1px solid rgb(var(--color-default));
  border-radius: var(--radius);
  color: inherit;
  cursor: pointer;
}
button:hover {
  color: rgb(var(--color-accent));
}
strong {
  margin-left: auto;
  color: rgb(var(--color-accent));
}
</style>
