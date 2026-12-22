<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout } from '@/components/DockLayout'
import initial from '@/views/dock-lab/default-layout.json?raw'
import { panels } from '@/views/dock-lab/panels'

import type { DockApi } from '@/components/DockLayout'

const desk = ref<DockApi>()
const json = ref(initial)
const status = ref('从项目默认文件启动')

function capture() {
  if (!desk.value) return
  json.value = desk.value.getLayoutJSON(true)
  status.value = '已获取当前布局'
}

async function apply() {
  if (!desk.value) return
  status.value = (await desk.value.loadLayout(json.value)) ? '已应用 JSON' : '未应用，原布局保留'
}

async function reset() {
  if (await desk.value?.resetLayout()) status.value = '已恢复默认，文本框内容保留'
}
</script>

<template>
  <div class="json-example">
    <DockLayout
      ref="desk"
      class="json-canvas"
      :initial-layout="initial"
      :panels="panels"
      :storage="false"
      center-id="trend"
    />
    <div class="json-actions">
      <button @click="capture">获取当前 JSON</button>
      <button @click="apply">应用 JSON</button>
      <button @click="reset">恢复项目默认</button>
      <span role="status">{{ status }}</span>
    </div>
    <textarea
      v-model="json"
      aria-label="布局 JSON"
      spellcheck="false"
    />
  </div>
</template>

<style scoped>
.json-example {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: rgb(var(--color-surface));
  color: rgb(var(--color-foreground));
}
.json-canvas {
  flex: 1 1 0;
}
.json-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 7px 12px;
  border-top: 1px solid rgb(var(--color-default));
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
span {
  margin-left: auto;
  color: rgb(var(--color-secondary));
}
textarea {
  resize: vertical;
  flex: none;
  margin: 0 12px 12px;
  height: 130px;
  max-height: 40vh;
  padding: 10px;
  color: inherit;
  background: rgb(var(--color-background));
  border: 1px solid rgb(var(--color-default));
  font: 13px/1.5 monospace;
}
</style>
