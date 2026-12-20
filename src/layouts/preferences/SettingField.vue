<script setup lang="ts">
import { computed } from 'vue'

import { NColorPicker, NInput, NInputNumber, NSelect, NSwitch } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'

import type { Field } from './fields'
const props = defineProps<{ field: Field; value: unknown; linked?: boolean; linkable?: boolean }>()
const emit = defineEmits<{ change: [value: unknown]; link: [] }>()
const display = computed(() => props.value ?? props.field.fallback)
const unit = computed(() => (String(display.value).endsWith('%') ? '%' : 'px'))
const numeric = computed(() => {
  const v = parseFloat(String(display.value))
  return Number.isFinite(v) ? v : null
})
const options = computed(() =>
  Object.entries(props.field.choices ?? {}).map(([value, label]) => ({ label, value })),
)
function changeNumber(value: number | null, suffix = unit.value) {
  emit(
    'change',
    value === null
      ? undefined
      : props.field.kind === 'length' && suffix === '%'
        ? `${value}%`
        : value,
  )
}
</script>
<template>
  <div class="field">
    <span>
      {{ field.label }}
      <HelpTip
        :label="field.label"
        :help="field.help"
      />
    </span>
    <div class="control-box">
      <button
        v-if="linkable"
        type="button"
        class="link-icon"
        :aria-pressed="linked"
        :aria-label="'同步' + field.label"
        :title="linked ? '取消联动，保留当前值' : '同步此项到其他状态或另一侧，后续修改一起生效'"
        @click="emit('link')"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="2"
          width="16"
          height="16"
        >
          <path d="M9 15l6-6m-4-2 2-2a4.3 4.3 0 0 1 6 6l-2 2m-4 4-2 2a4.3 4.3 0 0 1-6-6l2-2" />
        </svg>
      </button>
      <NSwitch
        v-if="field.kind === 'switch'"
        :aria-label="field.label"
        :value="!!display"
        @update:value="emit('change', $event)"
      />
      <NSelect
        v-else-if="field.kind === 'select'"
        :aria-label="field.label"
        :options="options"
        :value="display == null ? null : String(display)"
        size="small"
        placeholder="默认"
        @update:value="emit('change', $event)"
      />
      <template v-else-if="field.kind === 'number' || field.kind === 'length'">
        <NInputNumber
          size="small"
          button-placement="both"
          :input-props="{ 'aria-label': field.label }"
          :value="numeric"
          :min="field.min"
          :max="field.max"
          :step="field.step ?? 1"
          placeholder="自动"
          @update:value="changeNumber($event)"
        />
        <button
          v-if="field.kind === 'length'"
          class="unit"
          :aria-label="field.label + '单位'"
          title="切换像素和百分比"
          @click="changeNumber(numeric ?? 0, unit === 'px' ? '%' : 'px')"
        >
          {{ unit }}
        </button>
      </template>
      <template v-else>
        <NColorPicker
          v-if="field.kind === 'color'"
          size="small"
          :value="String(display ?? '') || null"
          :render-label="() => ''"
          :modes="['hex']"
          style="width: 30px; flex: none"
          @update:value="emit('change', $event)"
        />
        <NInput
          size="small"
          :input-props="{ 'aria-label': field.label }"
          :value="String(display ?? '').startsWith('data:') ? '' : String(display ?? '')"
          clearable
          :placeholder="String(display ?? '').startsWith('data:') ? '本地图片' : '默认'"
          @update:value="emit('change', $event || undefined)"
        />
      </template>
    </div>
  </div>
</template>
<style scoped>
.field,
.control-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.field {
  min-height: 40px;
  margin: var(--field-gap, 4px) 0;
  border-radius: 6px;
  padding: 3px 8px;
  transition: background-color 150ms;
}
.field:hover,
.field:focus-within {
  background: rgb(var(--color-foreground) / 0.05);
}
.field > span {
  white-space: nowrap;
}
.control-box {
  justify-content: flex-end;
  min-width: 0;
  width: 56%;
}
.control-box :deep(.n-input-number) {
  width: 165px;
  min-width: 0;
}
.control-box :deep(.n-input-number input) {
  text-align: center;
}
.control-box :deep(.n-input-number .n-input) {
  --n-height: var(--stepper-height, 34px) !important;
  --n-border-radius: 6px !important;
  background: transparent;
  box-shadow: 0 1px 2px #0000000d;
}
.control-box :deep(.n-switch) {
  --n-rail-height: var(--switch-height, 20px) !important;
  --n-rail-width: var(--switch-width, 36px) !important;
  --n-button-height: 16px !important;
  --n-button-width: 16px !important;
}
.link-icon,
.unit {
  display: grid;
  place-items: center;
  padding: 0;
  width: 26px;
  height: 26px;
  flex: none;
  border-radius: 6px;
  color: rgb(var(--color-secondary));
  font-size: 12px;
}
.link-icon:hover,
.unit:hover,
.link-icon[aria-pressed='true'] {
  color: rgb(var(--color-accent));
  background: rgb(var(--color-primary) / 0.12);
}
</style>
