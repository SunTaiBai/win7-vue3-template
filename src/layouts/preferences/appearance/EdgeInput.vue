<!--
  四向间距和圆角编辑，合并时以当前第一项统一四边，数值单位为像素。
  @author SGJ
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { NInputNumber } from 'naive-ui'

import type { Field } from '../fields/definitions'

const props = defineProps<{ field: Field; value: unknown }>()
const emit = defineEmits<{ change: [value: number[]] }>()
const labels = computed(() =>
  props.field.key.endsWith('.radius') ? ['左上', '右上', '右下', '左下'] : ['上', '右', '下', '左'],
)
/** 旧版单值内边距只控制左右，上下保持原来的 7px。 */
const edges = computed<number[]>(() => {
  if (Array.isArray(props.value)) return props.value
  const n = Number(props.value) || 0
  return props.field.key.endsWith('.padding') ? [7, n, 7, n] : [n, n, n, n]
})
const linked = computed(
  () => !Array.isArray(props.value) || edges.value.every((n) => n === edges.value[0]),
)
const together = ref(linked.value)
watch(linked, (v) => {
  together.value = v
})
/** 只有修改数值时才写入草稿，解锁本身不改变画面。 */
function change(i: number, n: number | null) {
  if (n === null) return
  emit(
    'change',
    edges.value.map((current, index) => (together.value || i === index ? n : current)),
  )
}
function toggle() {
  together.value = !together.value
  if (together.value) change(0, edges.value[0] ?? 0)
}
</script>
<template>
  <div class="edge">
    <button
      type="button"
      :aria-label="(together ? '解除联动' : '联动') + field.label"
      :aria-pressed="together"
      @click="toggle"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M9 15l6-6m-4-2 2-2a4.3 4.3 0 0 1 6 6l-4 4M13 17l-2 2a4.3 4.3 0 0 1-6-6l4-4" />
      </svg>
    </button>
    <div class="values">
      <NInputNumber
        v-for="(n, i) of together ? [edges[1]] : edges"
        :key="i"
        size="small"
        button-placement="both"
        :aria-label="field.label + (together ? '' : labels[i])"
        :value="n"
        :min="0"
        :max="72"
        @update:value="change(i, $event)"
      >
        <template
          v-if="!together"
          #prefix
        >
          {{ labels[i] }}
        </template>
        <template #suffix>px</template>
      </NInputNumber>
    </div>
  </div>
</template>
<style scoped>
.edge {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  width: 100%;
  align-items: center;
  gap: 4px;
}
.values {
  display: grid;
  gap: 4px;
  min-width: 0;
}
button {
  display: grid;
  place-items: center;
  padding: 4px;
  color: rgb(var(--color-secondary));
}
button[aria-pressed='true'] {
  color: rgb(var(--color-accent));
}
</style>
