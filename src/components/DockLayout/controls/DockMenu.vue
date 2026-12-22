<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

import { useDockLayout } from '../workspace/controller'
import { menuRows } from './menu'

const dock = useDockLayout()
const el = ref<HTMLElement>()
const target = ref('')
const point = ref({ x: 0, y: 0 })
const rows = computed(() => (target.value ? menuRows(dock, target.value) : []))
function hide() {
  target.value = ''
}
function show(e: MouseEvent, id: string) {
  target.value = id
  const parent = el.value?.parentElement
  if (!parent || !rows.value.length) {
    hide()
    return
  }
  e.preventDefault()
  e.stopPropagation()
  const rect = parent.getBoundingClientRect()
  void nextTick(() => {
    if (!el.value || target.value !== id) return
    point.value = {
      x: Math.max(0, Math.min(e.clientX - rect.left, rect.width - el.value.offsetWidth - 4)),
      y: Math.max(0, Math.min(e.clientY - rect.top, rect.height - el.value.offsetHeight - 4)),
    }
    el.value.focus()
  })
}
async function select(run: () => unknown) {
  hide()
  try {
    await run()
  } catch {
    dock.notify('菜单操作未完成，请重试')
  }
}
defineExpose({ show, hide })
</script>

<template>
  <div
    v-show="rows.length"
    ref="el"
    class="dk-menu dk-context"
    tabindex="-1"
    :style="{ left: point.x + 'px', top: point.y + 'px' }"
    @keydown.esc="hide"
    @focusout="!el?.contains($event.relatedTarget as Node) && hide()"
  >
    <template
      v-for="row in rows"
      :key="row.key"
    >
      <div
        v-if="row.label"
        class="dk-line"
        role="group"
        :aria-label="row.label"
        :data-command="row.key"
      >
        {{ row.label }}
        <button
          v-for="button in row.buttons"
          :key="button.label"
          :disabled="button.disabled"
          :class="{ chosen: button.checked }"
          :aria-pressed="button.checked"
          @click="select(button.run)"
        >
          {{ button.label }}
        </button>
      </div>
      <button
        v-else-if="row.buttons[0]"
        :data-command="row.key"
        :disabled="row.buttons[0].disabled"
        @click="select(row.buttons[0].run)"
      >
        {{ row.buttons[0].label }}
      </button>
    </template>
  </div>
</template>
