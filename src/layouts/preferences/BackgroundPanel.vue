<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { NButton, NSelect } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'

import { imageUrl } from '../art'
import { layersAt, sidePaths, statePaths, statusNames, updateLayer } from './background'
import { readValue, updateValue } from './editor'
import { layerFields, regions, statusFields } from './fields'
import SettingField from './SettingField.vue'

import type { LayoutConfig } from '../types'
const props = defineProps<{
  config: LayoutConfig
  available: string[]
  can: (key: string) => boolean
}>()
const emit = defineEmits<{ change: [config: LayoutConfig] }>()
const region = defineModel<string>('region', { required: true })
const state = ref(0),
  index = ref(0)
const links = ref(new Set<string>())
const path = computed(() =>
  region.value === '菜单项'
    ? (statePaths[state.value] ?? 'menu.item')
    : (regions[region.value] ?? ''),
)
const peers = computed(() =>
  statePaths.includes(path.value)
    ? statePaths
    : sidePaths.includes(path.value) &&
        props.available.includes('左侧菜单组') &&
        props.available.includes('右侧菜单组')
      ? sidePaths
      : [],
)
const base = computed(() => (path.value ? `${path.value}.background` : 'background'))
const layers = computed(() => layersAt(props.config, path.value))
const choices = computed(() => props.available.map((label) => ({ label, value: label })))
const options = computed(() =>
  Array.from({ length: Math.max(1, layers.value.length) }, (_, i) => ({
    label: `图层 ${i + 1}`,
    value: i,
  })),
)
const current = computed(() => layers.value[index.value] ?? {})
watch(region, () => {
  index.value = 0
  links.value.clear()
})
watch(layers, (list) => {
  if (index.value >= list.length) index.value = 0
})
function edit(key: string, value: unknown, appearance = false) {
  const paths = links.value.has((appearance ? 'state:' : 'layer:') + key)
    ? peers.value
    : [path.value]
  const next = appearance
    ? paths.reduce((result, target) => updateValue(result, `${target}.${key}`, value), props.config)
    : updateLayer(props.config, paths, index.value, key, value)
  emit('change', next)
}
function link(key: string, value: unknown, appearance = false) {
  const id = (appearance ? 'state:' : 'layer:') + key
  if (links.value.delete(id)) return
  links.value.add(id)
  if (value !== undefined) edit(key, value, appearance)
}
function layer(add: boolean) {
  const list = layers.value.slice()
  if (add) list.push({})
  else list.splice(index.value, 1)
  emit('change', updateValue(props.config, base.value, list))
  index.value = Math.max(0, list.length - 1)
}
function file(event: Event) {
  const input = event.target as HTMLInputElement
  const image = input.files?.[0]
  input.value = ''
  if (!image) return
  const reader = new FileReader()
  const selected = path.value,
    slot = index.value
  reader.onload = () => {
    if (selected === path.value && slot === index.value) edit('image', reader.result)
  }
  reader.readAsDataURL(image)
}
</script>
<template>
  <div class="pref-row">
    目标区域
    <HelpTip
      label="目标区域"
      help="选择图片覆盖的区域。菜单项可分别设置四种交互状态。"
    />
    <NSelect
      v-model:value="region"
      size="small"
      aria-label="目标区域"
      :options="choices"
    />
  </div>
  <template v-if="region === '菜单项'">
    <h3>
      菜单状态
      <HelpTip
        label="菜单状态"
        help="选中一种状态独立设计。点击属性旁的链条，同步该属性到四种状态。"
      />
    </h3>
    <div class="segments">
      <button
        v-for="(label, i) in statusNames"
        :key="label"
        :aria-pressed="state === i"
        @click="state = i"
      >
        {{ label }}
      </button>
    </div>
    <SettingField
      v-for="f in statusFields.filter((field) => can(path + '.' + field.key))"
      :key="f.key"
      :field="f"
      :value="readValue(config, path + '.' + f.key)"
      :linkable="statePaths.every((p) => can(p + '.' + f.key))"
      :linked="links.has('state:' + f.key)"
      @link="link(f.key, readValue(config, path + '.' + f.key), true)"
      @change="edit(f.key, $event, true)"
    />
  </template>
  <h3>
    背景图层
    <HelpTip
      label="背景图层"
      help="新增图层叠在现有图层上方。移除仅作用于当前区域和当前状态。"
    />
  </h3>
  <p
    v-if="region === '菜单项' && current.image"
    class="hint"
  >
    图片保留透明轮廓。需要底色时，请在下方另加纯色图层。
  </p>
  <div class="layers">
    <NSelect
      v-model:value="index"
      size="small"
      aria-label="选择图层"
      :options="options"
    />
    <NButton
      size="small"
      @click="layer(true)"
    >
      添加
    </NButton>
    <NButton
      size="small"
      :disabled="!layers.length"
      @click="layer(false)"
    >
      移除
    </NButton>
  </div>
  <label class="upload">
    <img
      v-if="current.image"
      :src="imageUrl(current.image)"
      alt=""
    />
    选择背景图片
    <input
      hidden
      type="file"
      accept="image/*"
      @change="file"
    />
  </label>
  <p
    v-if="peers.length"
    class="hint"
  >
    点击链条同步{{ region === '菜单项' ? '四种状态' : '左右菜单组' }}的同一属性。再次点击解除联动。
  </p>
  <SettingField
    v-for="f in layerFields.filter(
      (field) => !(region === '菜单项' && current.image && field.key === 'color'),
    )"
    :key="f.key"
    :field="f"
    :value="readValue(current, f.key)"
    :linkable="!!peers.length"
    :linked="links.has('layer:' + f.key)"
    @link="link(f.key, readValue(current, f.key) ?? f.fallback)"
    @change="edit(f.key, $event)"
  />
</template>
