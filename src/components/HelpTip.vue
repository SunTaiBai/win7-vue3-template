<!--
  配置项帮助提示，展示字段用途。
  @author SGJ
-->
<script setup lang="ts">
import { ref } from 'vue'

import { NTooltip } from 'naive-ui'
defineProps<{
  /** 帮助按钮对应的字段名称。 */
  label: string
  /** 悬停时显示的操作说明。 */
  help: string
}>()
/** 提示浮层的显示状态。 */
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
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            fill="currentColor"
            fill-opacity=".11"
          />
          <path
            d="M9.1 9a2.95 2.95 0 0 1 5.8.6c0 2.3-2.9 2.5-2.9 4.3"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
          />
          <circle
            cx="12"
            cy="17"
            r="1.15"
            fill="currentColor"
          />
        </svg>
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
  width: 20px;
  height: 20px;
  flex: none;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 50%;
  color: rgb(var(--color-secondary));
  margin-left: 3px;
  transition:
    color 0.15s,
    background-color 0.15s;
}
button:hover,
button:focus-visible {
  color: rgb(var(--color-accent));
  background: rgb(var(--color-primary) / 0.1);
}
</style>
