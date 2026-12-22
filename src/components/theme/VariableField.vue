<!--
  单个主题变量的编辑、校验与渐变预览。
  @author SGJ
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { TinyColor } from '@ctrl/tinycolor'
import { NColorPicker } from 'naive-ui'

import { validEdit } from '@/core/theme/edits'

import type { Field } from './variables'

/** 变量定义和用户修改标记。 */
const props = defineProps<{
  /** 包含变量路径、类型与当前值的描述。 */
  field: Field
  /** 是否已有用户覆盖值。 */
  changed: boolean
}>()
/** 向父级提交编辑结果。 */
const emit = defineEmits<{
  /** 传递新值或撤销该项覆盖。 */
  change: [value?: string]
}>()
/** 尚未提交的输入内容。 */
const draft = ref('')
/** 当前输入的校验反馈。 */
const error = ref('')
/** 颜色选择器可识别的值。 */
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
/** 当前渐变的色标。 */
const stops = computed(() => draft.value.match(/#[\da-f]{6}/gi) ?? [])
/** 线性渐变方向，单位为度。 */
const angle = computed(() => Number(/\(\s*(-?[\d.]+)deg/.exec(draft.value)?.[1] ?? 180))
/** 渐变编辑器使用的颜色序列。 */
const colors = computed(() =>
  stops.value.length > 1 ? stops.value : [stops.value[0] ?? '#2563EB', '#FFFFFF'],
)
/** 校验输入后提交，非法值留在编辑区。 */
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
/** 撤销当前变量的个人覆盖。 */
function reset() {
  error.value = ''
  draft.value = props.field.value
  emit('change')
}
/** 按方向和色标生成渐变值。 */
function gradient(deg = angle.value, values = colors.value) {
  commit(`linear-gradient(${deg}deg, ${values.join(', ')})`)
}
/** 替换指定色标并同步渐变内容。 */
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
    <div class="flex items-start justify-between space-x-1">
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
    <div class="mt-2 flex items-center space-x-2">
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
      class="stops flex flex-wrap items-center text-xs"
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
        class="flex items-center"
      >
        角度
        <input
          type="number"
          class="value mx-1"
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
.stops > * {
  margin: 8px 8px 0 0;
}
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
