<!--
  普通区域背景编辑。常用设置就地展开，高级选项复用布局的图层变换字段。
  @author SGJ
-->
<script setup lang="ts">
import { computed, inject, onScopeDispose, ref, watch } from 'vue'

import { NButton, NSelect } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'
import ThemeColorInput from '@/components/theme/ThemeColorInput.vue'

import { imageUrl } from '../../art'
import { isImage, paintLayers } from '../../styles/paint'
import { layerFields, number, toggle } from '../fields/definitions'
import SettingField from '../fields/SettingField.vue'

import type { Layer, Paint } from '../../types'

const props = defineProps<{ value: Paint }>()
const emit = defineEmits<{ change: [value: Paint] }>()
const preview = inject<(file: File, data: string) => string>('jsj-preview-image')
const types = ['纯色', '渐变', '图片'] as const
const layers = computed(() => paintLayers(props.value))
const index = ref(0)
const expanded = ref(false)
const current = computed<Layer>(() => layers.value[index.value] ?? {})
const kind = computed(() =>
  current.value.image !== undefined ? '图片' : current.value.gradient ? '渐变' : '纯色',
)
const options = computed(() =>
  layers.value.map((_, value) => ({ label: `图层 ${value + 1}`, value })),
)
const error = ref('')
const transformFields = layerFields.filter((f) => !['color', 'opacity'].includes(f.key))
const opacity = layerFields.find((f) => f.key === 'opacity')
const maskStrength = number(
  'maskOpacity',
  '遮罩浓度',
  '只控制图片上层颜色的浓度。',
  0,
  1,
  0.4,
  0.05,
)
const blur = { ...number('blur', '模糊', '只柔化底图，文字和图标保持清晰。', 0, 30), unit: 'px' }
const angle = { ...number('angle', '渐变角度', '0 度向上，90 度向右。', -360, 360, 90), unit: '°' }
const fade = toggle('fadeMask', '渐隐遮罩', '从上向下逐渐减弱遮罩。', false)
watch(layers, (list) => {
  if (!list[index.value]) index.value = 0
})
/** 所有图层作为一个值替换，避免更换背景类型时残留旧字段。 */
function put(layer: Layer) {
  const next = layers.value.slice()
  next[index.value] = layer
  if (next.length === 1 && layer.color && Object.keys(layer).every((key) => key === 'color'))
    emit('change', layer.color)
  else emit('change', next)
}
/** 清空后去掉字段，尺寸和变换由渲染器使用默认值。 */
function change(key: string, value: unknown) {
  const layer = { ...current.value, [key]: value }
  if (value === undefined) delete layer[key as keyof Layer]
  put(layer)
}
/** 切换填充类型时只替换当前层。 */
function switchKind(name: (typeof types)[number]) {
  if (name === kind.value) return
  error.value = ''
  if (name === '图片') put({ image: '', size: 'cover' })
  else if (name === '渐变') put({ gradient: { angle: 115, colors: ['primary/28', 'surface'] } })
  else put({ color: 'surface' })
}
/** 追加至最上方，移除最后一层后改为透明背景。 */
function layer(add: boolean) {
  const next = layers.value.slice()
  if (add) next.push({ color: 'primary/12' })
  else next.splice(index.value, 1)
  index.value = Math.max(0, next.length - 1)
  emit('change', next.length ? next : 'transparent')
}
/** 增删或替换某个渐变色标。 */
function stop(i: number, color?: string) {
  const colors = current.value.gradient?.colors.slice() ?? []
  if (color) colors[i] = color
  else colors.splice(i, 1)
  change('gradient', { ...current.value.gradient, colors })
}
/** 文件预览与手输地址使用同一套图片校验。 */
function address(value: unknown) {
  if (value && !isImage(value)) {
    error.value = '请使用项目图片路径或有效的图片地址。'
    return
  }
  error.value = ''
  change('image', value ?? '')
}
/** 仅预览当前选择的文件，切换分组或关闭编辑器后中止未完成读取。 */
let reader: FileReader | undefined
onScopeDispose(() => reader?.abort())
function file(event: Event) {
  const input = event.target as HTMLInputElement
  const image = input.files?.[0]
  input.value = ''
  if (!image) return
  reader?.abort()
  const original = current.value
  const job = new FileReader()
  reader = job
  job.onerror = () => {
    error.value = '读取图片失败'
  }
  job.onload = () => {
    if (current.value !== original || typeof job.result !== 'string') return
    address(preview?.(image, job.result) ?? job.result)
  }
  job.readAsDataURL(image)
}
</script>
<template>
  <div class="fill-panel">
    <div
      v-if="expanded || layers.length > 1"
      class="layers"
    >
      <NSelect
        v-model:value="index"
        size="small"
        aria-label="背景图层"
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
        @click="layer(false)"
      >
        移除
      </NButton>
    </div>
    <div class="segments">
      <button
        v-for="type in types"
        :key="type"
        type="button"
        :aria-pressed="kind === type"
        @click="switchKind(type)"
      >
        {{ type }}
      </button>
    </div>
    <template v-if="kind === '图片'">
      <label class="upload">
        <img
          v-if="current.image"
          :src="imageUrl(current.image)"
          alt=""
          @error="error = '图片无法加载，请检查地址或选择其他图片。'"
          @load="error = ''"
        />
        选择本地图片
        <input
          type="file"
          hidden
          accept="image/*"
          @change="file"
        />
      </label>
      <p class="hint">
        本地图片仅本次预览，导出会嵌入图片。长期使用建议填写项目地址。可用遮罩增强文字对比度。
      </p>
      <p
        v-if="error"
        class="hint"
        role="alert"
      >
        {{ error }}
      </p>
      <SettingField
        v-for="f in transformFields.filter(
          (f) => expanded || ['image', 'size', 'position'].includes(f.key),
        )"
        :key="f.key"
        :field="f"
        :value="
          f.key === 'image' && current.image?.startsWith('blob:')
            ? ''
            : current[f.key as keyof Layer]
        "
        @change="f.key === 'image' ? address($event) : change(f.key, $event)"
      />
    </template>
    <template v-else-if="current.gradient">
      <SettingField
        :field="angle"
        :value="current.gradient.angle"
        @change="change('gradient', { ...current.gradient, angle: $event })"
      />
      <div
        v-for="(color, i) in current.gradient.colors"
        :key="i"
        class="stop"
      >
        <span>色标 {{ i + 1 }}</span>
        <ThemeColorInput
          :value="color"
          :label="'色标' + (i + 1)"
          @update:value="stop(i, $event)"
        />
        <NButton
          size="small"
          :disabled="current.gradient.colors.length <= 2"
          :aria-label="'删除色标' + (i + 1)"
          @click="stop(i)"
        >
          −
        </NButton>
      </div>
      <NButton
        block
        size="small"
        @click="stop(current.gradient.colors.length, 'primary')"
      >
        添加色标
      </NButton>
    </template>
    <ThemeColorInput
      v-else-if="typeof value !== 'string'"
      :value="current.color ?? 'transparent'"
      label="图层底色"
      @update:value="change('color', $event)"
    />
    <template v-if="kind !== '纯色'">
      <SettingField
        v-if="opacity"
        :field="opacity"
        :value="current.opacity"
        @change="change('opacity', $event)"
      />
      <SettingField
        :field="toggle('mask', '颜色遮罩', '叠加半透明颜色，提高文字与背景的对比度。', false)"
        :value="!!current.mask"
        @change="change('mask', $event ? 'background' : undefined)"
      />
      <template v-if="current.mask">
        <ThemeColorInput
          :value="current.mask"
          label="遮罩颜色"
          @update:value="change('mask', $event)"
        />
        <SettingField
          :field="maskStrength"
          :value="current.maskOpacity"
          @change="change('maskOpacity', $event)"
        />
        <SettingField
          :field="fade"
          :value="current.fadeMask"
          @change="change('fadeMask', $event)"
        />
      </template>
      <SettingField
        v-if="expanded"
        :field="blur"
        :value="current.blur"
        @change="change('blur', $event)"
      />
    </template>
    <div class="more">
      <button
        :aria-expanded="expanded"
        type="button"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起高级选项' : '高级选项 · 多图层' }}
      </button>
      <HelpTip
        label="高级选项"
        help="从底到顶依次叠加。展开后可独立调整每一层的尺寸、偏移、变换和模糊。"
      />
    </div>
  </div>
</template>
<style scoped>
.fill-panel {
  background: rgb(var(--color-foreground) / 4%);
  padding: 9px;
  border-radius: 8px;
  margin: 4px 0 12px;
  --control-width: 58%;
}
@supports (width: min(58%, 178px)) {
  .fill-panel {
    --control-width: min(58%, 178px);
  }
}
.fill-panel :deep(.field) {
  padding-left: 2px;
  padding-right: 2px;
}
.stop {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr) 32px;
  gap: 6px;
  align-items: center;
  margin: 8px 0;
}
.more {
  display: grid;
  grid-auto-flow: column;
  justify-content: center;
  align-items: center;
  gap: 6px;
  color: rgb(var(--color-accent));
  margin: 10px auto 2px;
  font-size: 13px;
}
</style>
