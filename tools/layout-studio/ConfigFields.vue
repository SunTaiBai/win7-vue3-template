<script setup lang="ts">
import { NSwitch } from 'naive-ui'

import { readValue } from './editor'
import { labels } from './panels'

import type { Field } from './panels'
import type { LayoutConfig } from '@/layouts/types'
const props = defineProps<{ config: LayoutConfig; fields: Field[]; base: string }>()
const emit = defineEmits<{ set: [path: string, value: unknown] }>()
function path(field: Field) {
  return [props.base, field[1]].filter(Boolean).join('.')
}
function value(field: Field) {
  const v = readValue(props.config, path(field))
  if (field[2] && typeof v === 'number') return '指定序号'
  if ((field[1] === 'image' || field[1] === 'logo') && String(v).startsWith('data:')) return ''
  return v ?? ''
}
function change(field: Field, event: Event) {
  const raw = (event.target as HTMLInputElement).value
  const numeric =
    !field[2] &&
    !['title', 'logo', 'color', 'clipPath', 'image', 'size', 'position'].includes(field[1])
  let next: unknown = raw || undefined
  if (raw === '指定序号') next = 2
  else if (numeric && raw && Number.isFinite(Number(raw)))
    next = Math.max(field[3] ?? -Infinity, Math.min(field[4] ?? Infinity, Number(raw)))
  emit('set', path(field), next)
}
</script>
<template>
  <template
    v-for="field in fields"
    :key="path(field)"
  >
    <label
      v-if="field[1] !== 'clipPath' || config.menu?.item?.shape === 'custom'"
      class="pref-field"
    >
      {{ field[0] }}
      <NSwitch
        v-if="field[2]?.[0] === '开启' || field[2]?.[0] === '显示'"
        :aria-label="field[0]"
        :value="Boolean(readValue(config, path(field)) ?? field[1] === 'enabled')"
        @update:value="emit('set', path(field), $event)"
      />
      <select
        v-else-if="field[2]"
        :value="value(field)"
        @change="change(field, $event)"
      >
        <option value="">默认</option>
        <option
          v-for="v in field[2]"
          :key="v"
          :value="v"
        >
          {{ labels[v] ?? v }}
        </option>
      </select>
      <input
        v-else
        :value="value(field)"
        :type="field[5] ? 'number' : 'text'"
        :min="field[3]"
        :max="field[4]"
        :step="field[5]"
        placeholder="默认"
        @input="change(field, $event)"
      />
    </label>
    <label
      v-if="path(field) === 'brand.position' && typeof config.brand?.position === 'number'"
      class="pref-field"
    >
      菜单序号
      <input
        :value="config.brand.position"
        type="number"
        min="0"
        @input="
          emit(
            'set',
            'brand.position',
            Math.max(0, Number(($event.target as HTMLInputElement).value)),
          )
        "
      />
    </label>
  </template>
</template>
