<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { nextTick, ref, watch } from 'vue'

import type { Tab } from './useTabs'
const props = defineProps<{ tabs: Tab[]; active: string }>()
const emit = defineEmits<{
  select: [key: string]
  close: [tab: Tab]
  others: [tab: Tab]
  refresh: [tab: Tab]
  pin: [tab: Tab]
}>()
const menu = ref<HTMLElement>(),
  list = ref<HTMLElement>()
const context = ref<{ tab: Tab; left: string; top: string }>()
onClickOutside(menu, () => {
  context.value = undefined
})
function show(event: MouseEvent, tab: Tab) {
  context.value = {
    tab,
    left: `${Math.min(event.clientX, innerWidth - 146)}px`,
    top: `${Math.max(0, Math.min(event.clientY, innerHeight - 170))}px`,
  }
}
watch(
  () => props.active,
  () => {
    context.value = undefined
    void nextTick(() =>
      list.value
        ?.querySelector('[aria-current]')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
    )
  },
  { immediate: true },
)
</script>
<template>
  <div
    ref="list"
    class="jsj-strip"
    @keydown.esc="context = undefined"
  >
    <div
      v-for="tab in tabs"
      :key="tab.key"
      class="jsj-tab"
      :aria-current="tab.key === active ? 'page' : undefined"
      @contextmenu.prevent="show($event, tab)"
      @auxclick.middle.prevent="emit('close', tab)"
    >
      <button
        type="button"
        @click="emit('select', tab.key)"
      >
        {{ tab.fixed ? '• ' : '' }}{{ tab.title }}
      </button>
      <button
        v-if="!tab.fixed && tabs.length > 1"
        type="button"
        :aria-label="'关闭' + tab.title"
        @click="emit('close', tab)"
      >
        ×
      </button>
    </div>
    <div
      v-if="context"
      ref="menu"
      class="jsj-context"
      :style="{ left: context.left, top: context.top }"
      @click="context = undefined"
    >
      <button
        type="button"
        @click="emit('refresh', context.tab)"
      >
        刷新页面
      </button>
      <button
        type="button"
        @click="emit('pin', context.tab)"
      >
        {{ context.tab.fixed ? '取消固定' : '固定标签' }}
      </button>
      <button
        type="button"
        :disabled="context.tab.fixed || tabs.length === 1"
        @click="emit('close', context.tab)"
      >
        关闭标签
      </button>
      <button
        type="button"
        @click="emit('others', context.tab)"
      >
        关闭其他标签
      </button>
    </div>
  </div>
</template>
<style scoped>
.jsj-strip {
  display: flex;
  align-items: flex-end;
  height: 100%;
  overflow-x: auto;
  padding: 0 12px;
  gap: 6px;
  scrollbar-width: thin;
}
.jsj-strip::-webkit-scrollbar {
  height: 3px;
}
button {
  font: inherit;
  color: inherit;
  border: none;
  background: transparent;
  cursor: pointer;
}
.jsj-tab {
  display: flex;
  align-items: center;
  height: 88%;
  padding: 0 9px;
  border-radius: 10px 10px 0 0;
  white-space: nowrap;
  font-size: 13px;
  position: relative;
}
.jsj-tab:hover,
.jsj-context button:hover {
  background: rgb(var(--color-hover, 239 242 246));
}
.jsj-tab[aria-current] {
  --ink: rgb(var(--color-primary, 59 110 245) / 0.12);
  color: rgb(var(--color-primary, 59 110 245));
  background: var(--ink);
}
.jsj-tab[aria-current]::before,
.jsj-tab[aria-current]::after {
  content: '';
  position: absolute;
  bottom: 0;
  width: 8px;
  height: 8px;
  pointer-events: none;
  right: 100%;
  background: radial-gradient(circle at top left, transparent 7.5px, var(--ink) 8px);
}
.jsj-tab[aria-current]::after {
  right: auto;
  left: 100%;
  transform: scaleX(-1);
}
.jsj-context {
  position: fixed;
  display: grid;
  background: var(--surface);
  box-shadow: 0 5px 22px #0c19352b;
  padding: 5px;
  border-radius: 8px;
  width: 140px;
  z-index: 10;
}
.jsj-context button {
  padding: 7px;
  text-align: left;
  border-radius: 4px;
}
button:disabled {
  opacity: 0.45;
}
</style>
