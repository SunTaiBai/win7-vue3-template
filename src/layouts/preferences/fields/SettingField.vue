<!--
  根据字段定义渲染偏好控件并转换输入值。
  @author SGJ
-->
<script setup lang="ts">
import { computed, inject } from 'vue'

import { NColorPicker, NInput, NInputNumber, NSelect, NSwitch } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'

import { editorHostKey } from '../bridge'

import type { Field } from './definitions'
/** 字段定义、实际值和联动状态。 */
const props = defineProps<{
  /** 决定使用的控件及输入范围。 */
  field: Field
  /** 当前配置值，缺省时展示字段回退值。 */
  value: unknown
  /** 是否与其他目标同步该属性。 */
  linked?: boolean
  /** 是否提供联动按钮。 */
  linkable?: boolean
}>()
/** 分开发送字段修改和联动请求。 */
const emit = defineEmits<{
  /** 提交转换后的配置值。 */
  change: [value: unknown]
  /** 请求切换当前字段的关联状态。 */
  link: []
}>()
/** 保留零值和关闭状态，仅空值使用回退值。 */
const editor = inject(editorHostKey, undefined)
const display = computed(() => props.value ?? props.field.fallback)
/** 长度字符串带百分号时使用百分比，其余按像素处理。 */
const unit = computed(() => (String(display.value).endsWith('%') ? '%' : 'px'))
/** 提取长度中的数值部分，空输入返回 null。 */
const numeric = computed(() => {
  const v = parseFloat(String(display.value))
  return Number.isFinite(v) ? v : null
})
/** 将值与名称映射转换为下拉选项。 */
const options = computed(() =>
  Object.entries(props.field.choices ?? {}).map(([value, label]) => ({ label, value })),
)
/** 百分比保留后缀，像素保存为数字，清空时移除覆盖。 */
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
  <div
    class="field"
    :data-field="field.key"
  >
    <span>
      <button
        v-if="editor && field.key.includes('.')"
        class="api-link"
        type="button"
        :title="'查看 ' + field.key + ' 的 API'"
        @click="editor.inspect(field.key)"
      >
        {{ field.label }}
      </button>
      <template v-else>{{ field.label }}</template>
      <HelpTip
        :label="field.label"
        :help="field.help"
      />
    </span>
    <div
      v-if="$slots.action || linkable"
      class="field-actions"
    >
      <slot name="action" />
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
    </div>
    <div class="control-box">
      <slot
        v-if="$slots.control"
        name="control"
      />
      <NSwitch
        v-else-if="field.kind === 'switch'"
        :aria-label="field.label"
        :value="!!display"
        @update:value="emit('change', $event)"
      />
      <div
        v-else-if="field.key === 'menu.item.align'"
        class="segments align"
      >
        <button
          v-for="(option, i) in options"
          :key="option.value"
          type="button"
          :title="option.label"
          :aria-label="option.label"
          :aria-pressed="display === option.value"
          @click="emit('change', option.value)"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          >
            <path d="M2 3h12M2 9h12" />
            <path :d="'M' + (2 + i * 2.5) + ' 6h7m-7 6h7'" />
          </svg>
        </button>
      </div>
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
          :class="{ 'has-unit': field.kind === 'length' || field.unit }"
          size="small"
          button-placement="both"
          :input-props="{ 'aria-label': field.label }"
          :value="numeric"
          :min="field.min"
          :max="field.max"
          :step="field.step ?? 1"
          placeholder="自动"
          @update:value="changeNumber($event)"
        >
          <template
            v-if="field.kind === 'length' || field.unit"
            #suffix
          >
            <button
              v-if="field.kind === 'length'"
              class="unit"
              type="button"
              :aria-label="field.label + '单位'"
              title="切换像素和百分比"
              @mousedown.prevent
              @click.stop="changeNumber(numeric ?? 0, unit === 'px' ? '%' : 'px')"
            >
              {{ unit }}
            </button>
            <span
              v-else-if="field.unit"
              class="unit"
            >
              {{ field.unit }}
            </span>
          </template>
        </NInputNumber>
      </template>
      <NInput
        v-else
        size="small"
        :input-props="{ 'aria-label': field.label }"
        :value="String(display ?? '').startsWith('data:') ? '' : String(display ?? '')"
        clearable
        :placeholder="String(display ?? '').startsWith('data:') ? '本地图片' : '默认'"
        @update:value="emit('change', $event || undefined)"
      >
        <template
          v-if="field.kind === 'color'"
          #prefix
        >
          <NColorPicker
            :value="String(display ?? '') || null"
            :render-label="() => ''"
            :modes="['hex']"
            :show-alpha="true"
            style="width: 20px; height: 20px"
            @click.stop
            @update:value="emit('change', $event)"
          />
        </template>
      </NInput>
    </div>
  </div>
</template>
<style scoped>
.api-link {
  cursor: help;
  border: 0;
  background: none;
  color: inherit;
  padding: 0;
  font: inherit;
  text-decoration: underline dotted;
  text-underline-offset: 4px;
}
.field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto var(--control-width);
  align-items: center;
  gap: 6px;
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
  display: flex;
  align-items: center;
  line-height: 1.35;
}
.field-actions {
  display: grid;
  grid-auto-flow: column;
  align-items: center;
  gap: 2px;
  grid-column: 2;
}
.control-box {
  display: flex;
  grid-column: 3;
  justify-content: flex-end;
  min-width: 0;
}
.align {
  width: 100%;
}
.align button {
  display: grid;
  place-items: center;
}
.control-box :deep(.n-input-number) {
  width: 100%;
  min-width: 0;
}
.control-box :deep(.n-input-number input) {
  text-align: center;
}
.control-box :deep(.has-unit .n-input__prefix) {
  padding-inline-end: 32px;
}
.control-box :deep(.n-input),
.control-box :deep(.n-base-selection) {
  --n-height: 32px !important;
  --n-border-radius: 6px !important;
  --n-border: 1px solid rgb(var(--color-foreground) / 16%) !important;
  background: transparent;
  box-shadow: 0 1px 2px #0000000d;
}
.control-box :deep(.n-input-number .n-input-wrapper) {
  padding-left: 6px;
  padding-right: 6px;
}
.control-box :deep(.n-color-picker-trigger) {
  border-radius: 5px;
}
.unit {
  width: 22px;
  height: 20px;
  line-height: 1;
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
  flex: none;
  border-radius: 6px;
  color: rgb(var(--color-foreground));
  background: rgb(var(--color-foreground) / 0.055);
  font-size: 12px;
}
.link-icon {
  width: 24px;
  height: 24px;
}
.link-icon:hover,
button.unit:hover,
.link-icon[aria-pressed='true'] {
  color: rgb(var(--color-accent));
  background: rgb(var(--color-primary) / 0.12);
}
</style>
