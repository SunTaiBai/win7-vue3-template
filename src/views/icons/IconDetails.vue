<!--
  离线图标详情。打开相似图标时保留当前参数，便于比较不同图库。
  @author SGJ
-->
<script setup lang="ts">
import { computed, ref } from 'vue'

import { NButton, NDrawer, NDrawerContent, NInput, NSelect, NSwitch } from 'naive-ui'

import AppIcon from '@/components/icons/AppIcon.vue'
import { iconCollection } from '@/components/icons/collection'
import FavoriteButton from '@/components/icons/FavoriteButton.vue'
import { iconSetOf } from '@/components/icons/names'

import { componentCode, relatedIndex } from './details'
import IconLocations from './IconLocations.vue'
import { lastReport, refreshUsage, usage, usageFailed } from './usage'

import type { IconOptions } from './details'
import type { IconEntry } from '@/components/icons/search'

const props = defineProps<{ entries: IconEntry[] }>()
defineEmits<{ copy: [name: string, type: '名称' | 'SVG' | '组件', options?: IconOptions] }>()
const { favorites, groups, favorite, remember } = iconCollection
const groupOptions = computed(() => groups.value.map((value) => ({ label: value, value })))
const show = ref(false)
const panel = ref<HTMLElement>()
const name = ref('')
const locations = computed(
  () => usage.value?.references.filter((site) => site.name === name.value) ?? [],
)
const previous = ref<string[]>([])
const options = ref<IconOptions>({ size: 48 })
const code = computed(() => componentCode(name.value, options.value))
const findRelated = computed(() => relatedIndex(props.entries))
const related = computed(() => {
  const selected = props.entries.find((icon) => icon.name === name.value)
  return selected ? findRelated.value(selected) : []
})
const colors = [
  ['primary', '主题'],
  ['success', '成功'],
  ['warning', '警告'],
  ['error', '错误'],
  ['info', '信息'],
] as const
const flips = [
  [undefined, '无'],
  ['horizontal', '水平'],
  ['vertical', '垂直'],
  ['both', '双向'],
] as const
const backup = ref('')
const backupInvalid = computed(
  () =>
    !!backup.value &&
    (!iconSetOf(backup.value) ||
      backup.value === name.value ||
      !props.entries.some((icon) => icon.name === backup.value)),
)
function setBackup(value: string) {
  backup.value = value.trim()
  options.value.fallback = backupInvalid.value ? undefined : backup.value || undefined
}
function reset() {
  options.value = { size: 48 }
  backup.value = ''
}
function select(value: string) {
  name.value = value
  setBackup(backup.value)
  remember(value)
  panel.value?.scrollIntoView({ block: 'start' })
}
function compare(value: string) {
  previous.value.push(name.value)
  select(value)
}
function back() {
  const last = previous.value.pop()
  if (last) {
    select(last)
  }
}
function open(value: string) {
  previous.value = []
  reset()
  select(value)
  void refreshUsage()
  show.value = true
}
defineExpose({ open })
</script>
<template>
  <NDrawer
    v-model:show="show"
    width="min(468px, 100vw)"
    placement="right"
  >
    <NDrawerContent
      title="图标详情"
      closable
      :body-content-style="{ padding: '16px 20px 24px' }"
    >
      <div
        ref="panel"
        class="panel"
      >
        <div class="identity">
          <button
            v-if="previous.length"
            type="button"
            class="link"
            @click="back"
          >
            ← 返回
          </button>
          <strong :title="name">{{ name }}</strong>
          <FavoriteButton :name="name" />
        </div>
        <div
          v-if="favorites.has(name)"
          class="field"
        >
          <span>收藏分组</span>
          <NSelect
            size="small"
            filterable
            tag
            clearable
            :value="favorites.get(name) || null"
            :options="groupOptions"
            placeholder="未分组，可输入名称并回车新建"
            @update:value="favorite(name, $event ?? '')"
          />
        </div>
        <div class="preview">
          <div class="light">
            <AppIcon
              :name="name"
              v-bind="options"
            />
          </div>
          <div class="dark">
            <AppIcon
              :name="name"
              v-bind="options"
            />
          </div>
        </div>
        <div class="field">
          <span>尺寸</span>
          <div class="choices">
            <button
              v-for="size in [16, 20, 24, 32, 48, 64]"
              :key="size"
              type="button"
              :aria-pressed="options.size === size"
              @click="options.size = size"
            >
              {{ size }}
            </button>
          </div>
        </div>
        <div class="field">
          <span>颜色</span>
          <div class="swatches">
            <button
              type="button"
              :aria-pressed="!options.color"
              @click="options.color = undefined"
            >
              默认
            </button>
            <button
              v-for="[value, label] in colors"
              :key="value"
              type="button"
              class="dot"
              :title="label"
              :aria-label="label"
              :aria-pressed="options.color === value"
              :style="{ background: `rgb(var(--color-${value}))` }"
              @click="options.color = value"
            />
            <input
              aria-label="自定义颜色"
              title="自定义颜色"
              type="color"
              :value="options.color?.startsWith('#') ? options.color : '#2563eb'"
              @input="options.color = ($event.target as HTMLInputElement).value"
            />
          </div>
        </div>
        <div class="field">
          <span>旋转</span>
          <div class="choices">
            <button
              v-for="angle in [0, 90, 180, 270]"
              :key="angle"
              type="button"
              :aria-pressed="(options.rotate ?? 0) === angle"
              @click="options.rotate = angle"
            >
              {{ angle }}°
            </button>
          </div>
        </div>
        <div class="field">
          <span>翻转</span>
          <div class="choices">
            <button
              v-for="[flip, label] in flips"
              :key="label"
              type="button"
              :aria-pressed="options.flip === flip"
              @click="options.flip = flip"
            >
              {{ label }}
            </button>
          </div>
        </div>
        <div class="field">
          <span>持续旋转</span>
          <div class="line">
            <NSwitch
              v-model:value="options.spin"
              size="small"
              aria-label="持续旋转"
            />
            <button
              class="link"
              type="button"
              @click="reset"
            >
              重置参数
            </button>
          </div>
        </div>
        <details>
          <summary>标题与备用图标</summary>
          <div class="field">
            <span>标题</span>
            <NInput
              v-model:value="options.title"
              size="small"
              clearable
              placeholder="悬停提示与可访问名称"
              :input-props="{ 'aria-label': '标题' }"
            />
          </div>
          <div class="field">
            <span>备用图标</span>
            <NInput
              :value="backup"
              size="small"
              clearable
              placeholder="输入完整图标名"
              :input-props="{ 'aria-label': '备用图标' }"
              :status="backupInvalid ? 'error' : undefined"
              @update:value="setBackup"
            />
          </div>
          <p
            v-if="backupInvalid"
            role="alert"
          >
            请填写另一个有效的本地图标名
          </p>
        </details>
        <section>
          <h3>场景预览</h3>
          <div class="examples">
            <span
              v-for="scene in ['菜单', '按钮', '输入框', '标签页']"
              :key="scene"
            >
              <AppIcon
                :name="name"
                v-bind="options"
                :size="18"
              />
              {{ scene }}
            </span>
          </div>
        </section>
        <section>
          <h3>Vue 组件</h3>
          <code>{{ code }}</code>
          <div class="copies">
            <NButton
              size="small"
              @click="$emit('copy', name, 'SVG')"
            >
              复制 SVG
            </NButton>
            <NButton
              size="small"
              @click="$emit('copy', name, '名称')"
            >
              复制名称
            </NButton>
            <NButton
              size="small"
              type="primary"
              @click="$emit('copy', name, '组件', options)"
            >
              复制组件
            </NButton>
          </div>
        </section>
        <details
          :key="name"
          class="references"
        >
          <summary>
            引用位置
            <span v-if="usageFailed">读取失败</span>
            <span v-else-if="usage">
              {{ locations.length }} 处{{ usage.extra.includes(name) ? ' · 后台清单' : '' }}
            </span>
            <span v-else>读取中</span>
          </summary>
          <button
            v-if="usageFailed"
            type="button"
            class="link"
            @click="refreshUsage"
          >
            重新读取
          </button>
          <template v-else-if="usage">
            <div v-if="lastReport && !lastReport.error">
              上次分析 ·
              {{
                lastReport.retained.includes(name)
                  ? '生产代码引用'
                  : lastReport.extra.includes(name)
                    ? '后台清单指定'
                    : '未进入生产包'
              }}
            </div>
            <div v-if="usage.extra.includes(name)">已在 ICON_NAMES 中指定</div>
            <div v-if="!locations.length">src 中没有静态引用</div>
            <IconLocations
              v-else
              :sites="locations"
            />
          </template>
        </details>
        <section v-if="related.length">
          <h3>相似图标</h3>
          <div class="related">
            <button
              v-for="icon in related"
              :key="icon.name"
              type="button"
              :title="icon.name"
              :aria-label="icon.name"
              @click="compare(icon.name)"
            >
              <AppIcon
                :name="icon.name"
                :size="26"
              />
              <span>{{ icon.label }}</span>
            </button>
          </div>
        </section>
      </div>
    </NDrawerContent>
  </NDrawer>
</template>
<style scoped>
.panel {
  scroll-margin-top: 16px;
  color: rgb(var(--color-foreground));
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  font-size: 14px;
}
.references {
  padding: 10px 0;
  border-block: 1px solid rgb(var(--color-divider));
  color: rgb(var(--color-secondary));
}
.references summary span {
  float: right;
  color: rgb(var(--color-accent));
}
.references div {
  margin-top: 8px;
  font-size: 13px;
}
.identity,
.line,
.swatches,
.copies,
.examples > span {
  display: flex;
  align-items: center;
  gap: 10px;
}
.identity strong {
  flex: 1;
  min-width: 0;
  font-size: 16px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.preview {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  border-radius: var(--radius);
  overflow: hidden;
}
.preview > div {
  height: 100px;
  display: grid;
  place-items: center;
}
.light {
  background: #f1f5fa;
  color: #172033;
}
.dark {
  background: #192233;
  color: #eff4ff;
}
.field {
  display: grid;
  align-items: center;
  grid-template-columns: 68px minmax(0, 1fr);
  gap: 8px;
}
.field > span,
summary,
.related button > span {
  color: rgb(var(--color-secondary));
}
.choices {
  display: flex;
  gap: 3px;
  padding: 3px;
  background: rgb(var(--color-background));
  border-radius: var(--radius);
}
.choices button {
  flex: 1;
  border-radius: max(0px, calc(var(--radius) - 2px));
  height: 27px;
}
.choices button:hover,
.choices button[aria-pressed='true'],
.link,
.swatches button[aria-pressed='true'] {
  color: rgb(var(--color-accent));
}
.choices button[aria-pressed='true'] {
  background: rgb(var(--color-surface));
  font-weight: 600;
}
.swatches {
  gap: clamp(7px, 2.6vw, 18px);
}
.dot,
input[type='color'] {
  width: 20px;
  height: 20px;
  border-radius: 50%;
}
.dot:hover,
.dot[aria-pressed='true'] {
  outline: 2px solid rgb(var(--color-foreground));
  outline-offset: 2px;
}
input[type='color'] {
  cursor: pointer;
  padding: 0;
  outline: 1px dashed rgb(var(--color-secondary));
  outline-offset: 2px;
}
input::-webkit-color-swatch-wrapper {
  padding: 0;
}
input::-webkit-color-swatch {
  border: 0;
  border-radius: 50%;
}
.line {
  justify-content: space-between;
}
summary,
.link {
  cursor: pointer;
}
.link:hover {
  text-decoration: underline;
}
details .field {
  margin-top: 10px;
}
p {
  color: rgb(var(--color-error));
}
h3 {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 10px;
}
.examples,
.related {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.examples > span {
  height: 34px;
  justify-content: center;
  gap: 6px;
  font-size: 13px;
  border-radius: var(--radius);
}
.examples > span:first-child {
  background: rgb(var(--color-selected));
  color: rgb(var(--color-accent));
}
.examples > span:nth-child(2) {
  background: rgb(var(--color-primary));
  color: rgb(var(--color-on-primary));
}
.examples > span:nth-child(3) {
  border: 1px solid rgb(var(--color-default));
  color: rgb(var(--color-secondary));
}
.examples > span:last-child {
  border-radius: 0;
  border-bottom: 2px solid rgb(var(--color-accent));
}
code {
  display: block;
  background: rgb(var(--color-background));
  padding: 10px 12px;
  border-radius: var(--radius);
  overflow-wrap: anywhere;
  font-size: 13px;
  line-height: 1.65;
}
.copies {
  margin-top: 10px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.related button {
  display: grid;
  justify-items: center;
  padding: 6px 0;
  gap: 5px;
  border-radius: var(--radius);
}
.related button:hover {
  background: rgb(var(--color-hover));
  color: rgb(var(--color-accent));
}
.related button > span {
  font-size: 12px;
}
@media (max-width: 400px) {
  .field {
    grid-template-columns: 58px minmax(0, 1fr);
  }
  .swatches {
    gap: 7px;
  }
  .copies {
    gap: 5px;
  }
  .examples {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
