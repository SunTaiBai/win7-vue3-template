<script setup lang="ts">
import { ref } from 'vue'

import { NTooltip } from 'naive-ui'
defineProps<{ label: string; help: string }>()
const visible = ref(false)
</script>
<template>
  <NTooltip
    :show="visible"
    trigger="manual"
    placement="top"
    :style="{ maxWidth: '240px' }"
  >
    <template #trigger>
      <button
        type="button"
        :aria-label="label + '说明'"
        @mouseenter="visible = true"
        @mouseleave="visible = false"
        @focus="visible = true"
        @blur="visible = false"
        @keydown.esc="visible = false"
      >
        ?
      </button>
    </template>
    {{ help }}
  </NTooltip>
</template>
<style scoped>
button {
  display: inline-grid;
  place-items: center;
  vertical-align: middle;
  width: 14px;
  height: 14px;
  flex: none;
  padding: 0;
  border: 1px solid currentColor;
  border-radius: 50%;
  font: 600 10px/1 Arial;
  color: rgb(var(--color-secondary));
  opacity: 0.68;
  margin-left: 6px;
}
button:hover,
button:focus-visible {
  color: rgb(var(--color-accent));
  opacity: 1;
}
</style>
