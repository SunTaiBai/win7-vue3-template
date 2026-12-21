<!--
  按区域、菜单状态和图层编辑工业布局背景。
  @author SGJ
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { NButton, NSelect } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'

import { imageUrl } from '../../art'
import { readValue, updateValue } from '../editor/values'
import { layerFields, regions, statusFields } from '../fields/definitions'
import SettingField from '../fields/SettingField.vue'
import { layersAt, sidePaths, statePaths, statusNames, updateLayer } from './layers'

import type { LayoutConfig } from '../../types'
/** 背景编辑所需的布局快照与可操作范围。 */
const props = defineProps<{
  /** 读取当前背景和菜单状态的配置。 */
  config: LayoutConfig
  /** 当前页面可选的区域名称。 */
  available: string[]
  /** 判断指定配置路径是否允许编辑。 */
  can: (key: string) => boolean
}>()
/** 将新配置提交给布局编辑器。 */
const emit = defineEmits<{
  /** 含本次修改的完整布局快照。 */
  change: [config: LayoutConfig]
}>()
/** 与抽屉和页面拾取工具同步的目标区域。 */
const region = defineModel<string>('region', { required: true })
/** 当前菜单状态和图层的索引。 */
const state = ref(0),
  index = ref(0)
/** 参与联动的属性，区分菜单状态与图层。 */
const links = ref(new Set<string>())
/** 将区域和交互状态映射为配置路径。 */
const path = computed(() =>
  region.value === '菜单项'
    ? (statePaths[state.value] ?? 'menu.item')
    : (regions[region.value] ?? ''),
)
/** 允许同步修改的菜单状态或左右菜单组。 */
const peers = computed(() =>
  statePaths.includes(path.value)
    ? statePaths
    : sidePaths.includes(path.value) &&
        props.available.includes('左侧菜单组') &&
        props.available.includes('右侧菜单组')
      ? sidePaths
      : [],
)
/** 当前区域下的背景配置路径。 */
const base = computed(() => (path.value ? `${path.value}.background` : 'background'))
/** 当前区域按绘制顺序排列的图层。 */
const layers = computed(() => layersAt(props.config, path.value))
/** 可见区域对应的下拉选项。 */
const choices = computed(() => props.available.map((label) => ({ label, value: label })))
/** 图层选择项，空背景也提供首层编辑入口。 */
const options = computed(() =>
  Array.from({ length: Math.max(1, layers.value.length) }, (_, i) => ({
    label: `图层 ${i + 1}`,
    value: i,
  })),
)
/** 当前编辑层，未创建时使用空对象。 */
const current = computed(() => layers.value[index.value] ?? {})
watch(region, () => {
  index.value = 0
  links.value.clear()
})
watch(layers, (list) => {
  if (index.value >= list.length) index.value = 0
})
/** 只将指定属性写入当前目标或已联动的目标。 */
function edit(key: string, value: unknown, appearance = false) {
  const paths =
    peers.value.length && links.value.has((appearance ? 'state:' : 'layer:') + key)
      ? peers.value
      : [path.value]
  const next = appearance
    ? updateValue(
        props.config,
        paths.map((target) => `${target}.${key}`),
        value,
      )
    : updateLayer(props.config, paths, index.value, key, value)
  emit('change', next)
}
/** 切换单个属性的联动，开启时同步已有值。 */
function link(key: string, value: unknown, appearance = false) {
  const id = (appearance ? 'state:' : 'layer:') + key
  if (links.value.delete(id)) return
  links.value.add(id)
  if (value !== undefined) edit(key, value, appearance)
}
/** 调整图层列表并同步当前索引。 */
function layer(add: boolean) {
  const list = layers.value.slice()
  if (add) list.push({})
  else list.splice(index.value, 1)
  emit('change', updateValue(props.config, base.value, list))
  index.value = Math.max(0, list.length - 1)
}
/** 读取本地图片并写入当前图层。 */
function file(event: Event) {
  const input = event.target as HTMLInputElement
  const image = input.files?.[0]
  input.value = ''
  if (!image) return
  const reader = new FileReader()
  const selected = path.value,
    slot = index.value
  /** 读取期间若切换了区域或图层，丢弃本次结果以免误写。 */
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
