<!--
  收藏按钮可在触屏、键盘和鼠标操作下独立切换。
  @author SGJ
-->
<script setup lang="ts">
import { computed } from 'vue'

import { iconCollection } from './collection'
const props = defineProps<{ name: string }>()
const saved = computed(() => iconCollection.favorites.value.has(props.name))
const label = computed(() => (saved.value ? '取消收藏' : '收藏'))
</script>
<template>
  <button
    type="button"
    class="favorite"
    :aria-label="label + ' ' + name"
    :title="label"
    :aria-pressed="saved"
    @click="iconCollection.favorite(name, saved ? null : '')"
  >
    <span aria-hidden="true">{{ saved ? '★' : '☆' }}</span>
  </button>
</template>
<style scoped>
.favorite {
  width: 30px;
  height: 30px;
  font:
    22px/1 'Segoe UI Symbol',
    sans-serif;
  color: rgb(var(--color-secondary));
  border-radius: var(--radius);
}
.favorite:hover,
.favorite:focus-visible {
  color: rgb(var(--color-accent));
  background: rgb(var(--color-hover));
}
.favorite[aria-pressed='true'] {
  color: rgb(var(--color-warning));
}
</style>
