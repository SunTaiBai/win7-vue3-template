<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { TinyColor } from '@ctrl/tinycolor'
import { NColorPicker } from 'naive-ui'

import { validEdit } from '@/core/theme/edits'

import type { Field } from './variables'

const props = defineProps<{ field: Field; changed: boolean }>()
const emit = defineEmits<{ change: [value?: string] }>()
const draft = ref('')
const error = ref('')
const pickerValue = computed(() => {
  const color = new TinyColor(props.field.value)
  if (!color.isValid) return null
  return props.field.path.startsWith('project.') ? color.toHexString() : color.toRgbString()
})
watch(
  [() => props.field.path, () => props.field.value],
  () => {
    draft.value = props.field.value
    error.value = ''
  },
  { immediate: true },
)
const stops = computed(() => draft.value.match(/#[\da-f]{6}/gi) ?? [])
const angle = computed(() => Number(/\(\s*(-?[\d.]+)deg/.exec(draft.value)?.[1] ?? 180))
const colors = computed(() =>
  stops.value.length > 1 ? stops.value : [stops.value[0] ?? '#2563EB', '#FFFFFF'],
)
function commit(value: string) {
  const val = value.trim()
  const f = props.field
  if (!val) {
    reset()
    return
  }
  if (!validEdit(f.path, val) || (f.kind === 'color' && !CSS.supports('color', val))) {
    error.value =
      f.kind === 'radius'
        ? '请输入 0–18 的整数'
        : f.kind === 'background'
          ? '请使用六位 HEX 或 linear-gradient(角度deg, #RRGGBB, #RRGGBB)'
          : '请输入有效的样式值'
    return
  }
  draft.value = val
  error.value = ''
  emit('change', val)
}
function reset() {
  error.value = ''
  draft.value = props.field.value
  emit('change')
}
function gradient(deg = angle.value, values = colors.value) {
  commit(`linear-gradient(${deg}deg, ${values.join(', ')})`)
}
function changeStop(index: number, e: Event) {
  const next = [...colors.value]
  next[index] = (e.target as HTMLInputElement).value
  gradient(angle.value, next)
}
</script>
<template>
  <div
    class="field"
    :class="{ changed }"
    :data-path="field.path"
  >
    <div class="flex items-start justify-between gap-1">
      <label
        :for="field.path"
        class="min-w-0 break-all font-mono text-xs font-semibold"
      >
        {{ field.key }}
      </label>
      <button
        v-if="changed || error"
        class="shrink-0 text-xs text-accent"
        @click="reset"
      >
        还原
      </button>
    </div>
    <p class="mt-1 text-xs leading-5 text-secondary">{{ field.help }}</p>
    <div class="mt-2 flex items-center gap-2">
      <template v-if="field.kind === 'background'">
        <button
          :aria-label="field.key + ' 切换纯色或渐变'"
          class="swatch"
          :style="{ background: field.value }"
          @click="stops.length > 1 ? commit(colors[0] ?? '') : gradient()"
        ></button>
      </template>
      <NColorPicker
        v-else-if="field.kind === 'color'"
        style="width: 32px; flex: none"
        :value="pickerValue"
        :modes="field.path.startsWith('project.') ? ['hex'] : ['hex', 'rgb', 'hsl']"
        :show-alpha="!field.path.startsWith('project.')"
        :render-label="() => ''"
        @update:value="(v) => v && commit(v)"
      />
      <input
        :id="field.path"
        v-model="draft"
        class="value"
        :placeholder="field.kind === 'radius' ? '0–18' : '默认未设置'"
        @change="commit(draft)"
        @keydown.enter="commit(draft)"
      />
    </div>
    <small
      v-if="error"
      role="alert"
      class="text-error"
    >
      {{ error }}
    </small>
    <div
      v-if="field.kind === 'background'"
      class="mt-2 flex flex-wrap items-center gap-2 text-xs"
    >
      <button
        class="text-accent"
        @click="stops.length > 1 ? commit(colors[0] ?? '') : gradient()"
      >
        {{ stops.length > 1 ? '改用纯色' : '改用渐变' }}
      </button>
      <input
        v-for="(stop, i) in stops"
        :key="i"
        type="color"
        :aria-label="field.key + ' 色标 ' + (i + 1)"
        :value="stop"
        @input="
          stops.length > 1
            ? changeStop(i, $event)
            : commit(($event.target as HTMLInputElement).value)
        "
      />
      <label
        v-if="stops.length > 1"
        class="flex items-center gap-1"
      >
        角度
        <input
          type="number"
          class="value"
          style="width: 64px"
          :value="angle"
          @change="gradient(Number(($event.target as HTMLInputElement).value))"
        />
        °
      </label>
    </div>
  </div>
</template>
<style scoped>
.field {
  padding: 12px 4px;
  border-bottom: 1px solid rgb(var(--color-divider));
}
.changed {
  box-shadow: inset 3px 0 rgb(var(--color-primary));
  padding-left: 10px;
}
.value,
.swatch {
  border: 1px solid rgb(var(--color-default));
  border-radius: 5px;
  background: rgb(var(--color-surface));
  height: 32px;
}
.value {
  min-width: 0;
  width: 100%;
  padding: 0 7px;
  font-size: 13px;
}
.swatch {
  width: 32px;
  flex: none;
}
input[type='color'] {
  width: 25px;
  height: 25px;
  padding: 0;
  cursor: pointer;
}
</style>
