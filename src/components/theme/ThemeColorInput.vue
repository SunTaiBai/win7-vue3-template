<!--
  选择随主题变化的语义色，或输入固定色与业务 CSS 变量。
  @author SGJ
-->
<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

import { NColorPicker, NInput, NInputNumber, NPopover } from 'naive-ui'

import { colorCss, colors, themeColor } from '@/core/theme/colorReference'

const props = defineProps<{
  /** 当前颜色表达式，例如 primary/12。 */
  value: string
  /** 触发器和自定义输入的可访问名称。 */
  label: string
}>()
const emit = defineEmits<{ 'update:value': [value: string] }>()
/** 窄屏在按钮的上方或下方展开，留出完整的调色板宽度。 */
const narrow = useMediaQuery('(max-width: 560px)')
/** 临时输入允许保留尚未完成的色值。 */
const draft = ref('')
const token = computed(() => themeColor(props.value))
const custom = ref(false)
const label = computed(() => {
  const t = token.value
  if (props.value === 'currentColor') return '跟随文字'
  if (!t) return props.value === 'transparent' ? '透明' : props.value
  return colors[t.key] + (t.alpha < 100 ? ` · ${t.alpha}%` : '')
})
watch(() => props.value, init, { immediate: true })

/** 打开时按当前值恢复页签，放弃上次未提交的输入。 */
function init() {
  custom.value = !token.value && !['transparent', 'currentColor'].includes(props.value)
  draft.value = custom.value ? props.value : ''
}
/** 仅提交受支持的颜色语法。 */
function edit(value: string) {
  draft.value = value
  if (colorCss(value.trim())) emit('update:value', value.trim())
}
/** 切换语义色时保留不透明度，不把引用展开成固定色。 */
function choose(key: string, alpha = token.value?.alpha ?? 100) {
  emit('update:value', alpha === 100 ? key : `${key}/${alpha}`)
}
</script>
<template>
  <NPopover
    trigger="click"
    :placement="narrow ? 'bottom-end' : 'left'"
    :width="300"
    style="max-width: calc(100vw - 24px)"
    :show-arrow="false"
    @update:show="
      (show) => {
        if (show) init()
      }
    "
  >
    <template #trigger>
      <button
        class="color-trigger"
        type="button"
        :title="value"
        :aria-label="label + '，' + props.label"
      >
        <i :style="{ backgroundColor: colorCss(value) }" />
        <span>{{ label }}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
    </template>
    <div class="palette">
      <div class="modes">
        <button
          type="button"
          :aria-pressed="!custom"
          @click="custom = false"
        >
          主题颜色
        </button>
        <button
          type="button"
          :aria-pressed="custom"
          @click="custom = true"
        >
          自定义颜色
        </button>
      </div>
      <template v-if="!custom">
        <div class="swatches">
          <button
            v-for="(name, key) in colors"
            :key="key"
            type="button"
            :aria-pressed="token?.key === key"
            @click="choose(key)"
          >
            <i :style="{ backgroundColor: colorCss(key) }" />
            {{ name }}
          </button>
          <button
            type="button"
            :aria-pressed="value === 'transparent'"
            @click="emit('update:value', 'transparent')"
          >
            <i class="clear" />
            透明
          </button>
        </div>
        <label v-if="token">
          不透明度
          <NInputNumber
            size="small"
            button-placement="both"
            :min="0"
            :max="100"
            :precision="0"
            :value="token.alpha"
            @update:value="
              (v) => {
                if (token && v !== null) choose(token.key, v)
              }
            "
          >
            <template #suffix>%</template>
          </NInputNumber>
        </label>
      </template>
      <template v-else>
        <NColorPicker
          :to="false"
          :modes="['hex']"
          :value="value.startsWith('#') ? value : null"
          @update:value="edit"
        />
        <NInput
          :value="draft"
          placeholder="#1677FF 或 var(--brand)"
          :status="draft && !colorCss(draft.trim()) ? 'error' : undefined"
          @update:value="edit"
        />
        <small>固定色不随主题切换，CSS 变量跟随业务样式。</small>
      </template>
    </div>
  </NPopover>
</template>
<style scoped>
.color-trigger,
.palette button,
label {
  display: flex;
  align-items: center;
  min-width: 0;
  font-size: 13px;
}
.color-trigger {
  width: 100%;
  height: 32px;
  padding: 0 9px;
  border: 1px solid rgb(var(--color-foreground) / 16%);
  border-radius: 6px;
}
label {
  gap: 8px;
}
.color-trigger span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.color-trigger svg {
  margin-left: auto;
  flex: none;
}
i {
  margin-right: 8px;
  width: 16px;
  height: 16px;
  flex: none;
  border-radius: 4px;
  border: 1px solid rgb(var(--color-foreground) / 14%);
}
.clear {
  background: linear-gradient(
    -45deg,
    transparent 46%,
    rgb(var(--color-error)) 47% 53%,
    transparent 54%
  );
}
.palette {
  display: grid;
  min-width: 0;
  gap: 12px;
  width: 100%;
}
.modes,
.swatches {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3px;
}
.palette button {
  padding: 6px 8px;
  border-radius: 6px;
}
.palette button:hover,
.modes {
  background: rgb(var(--color-foreground) / 6%);
}
.modes {
  border-radius: 8px;
  padding: 3px;
}
.swatches {
  max-height: 350px;
  max-height: min(350px, calc(100vh - 180px));
  overflow-y: auto;
  scrollbar-width: thin;
}
@media (max-width: 560px) {
  .swatches {
    max-height: 30vh;
    max-height: clamp(68px, calc(50vh - 164px), 300px);
  }
}
.modes button {
  justify-content: center;
}
.palette button[aria-pressed='true'] {
  background: rgb(var(--color-primary) / 13%);
  color: rgb(var(--color-accent));
  font-weight: 600;
}
.modes button[aria-pressed='true'] {
  background: rgb(var(--color-surface));
  box-shadow: 0 1px 3px #0001;
}
label {
  justify-content: space-between;
}
label .n-input-number {
  width: 150px;
}
small {
  color: rgb(var(--color-secondary));
}
</style>
