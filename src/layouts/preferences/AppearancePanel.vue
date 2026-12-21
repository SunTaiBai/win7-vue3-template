<!--
  普通布局的外观编辑器。展示实际生效值，仅把用户改动写入当前模式草稿。
  @author SGJ
-->
<script setup lang="ts">
import { computed, defineAsyncComponent, inject, onMounted, reactive, ref } from 'vue'

import HelpTip from '@/components/HelpTip.vue'
import ThemeColorInput from '@/components/theme/ThemeColorInput.vue'
import { themeTokensKey } from '@/core/theme/scope'

import { hasImage, isPaint, paintLayers } from '../styles/paint'
import { resolveStyle } from '../styles/resolve'
import { appearanceGroups, menuAreas, names } from './appearance'
import EdgeInput from './EdgeInput.vue'
import { readValue, updateValue } from './editor'
import SettingField from './SettingField.vue'

import type { LayoutConfig, Paint } from '../types'
import type { Field } from './fields'

const props = defineProps<{
  /** 从页面选取区域时首次展开该分组。 */
  initialGroup?: string
  /** 从页面拾取时锁定当前按钮状态。 */
  initialState?: string
  /** 当前布局的显式配置，不包含外观默认值。 */
  config: LayoutConfig
  /** 字段级授权。 */
  can: (path: string) => boolean
}>()
const emit = defineEmits<{ change: [config: LayoutConfig] }>()
const FillPanel = defineAsyncComponent(() => import('./FillPanel.vue'))
const expanded = ref('')
const panel = ref<HTMLElement>()
onMounted(() => {
  if (props.initialGroup)
    panel.value?.querySelector('details[open]')?.scrollIntoView({ block: 'nearest' })
})
const tokens = inject(themeTokensKey, undefined)
const scheme = computed(() => (tokens?.value.dark ? 'dark' : 'light'))
/** 控件回显与实际布局共用同一个解析器。 */
const style = computed(() => resolveStyle(props.config, tokens?.value))
const scoped = ref(false)
const states = reactive<Record<string, string>>({})
if (props.initialGroup && props.initialState) states[props.initialGroup] = props.initialState
/** 限定当前编辑路径，不因切换编辑范围而改变全局主题。 */
function path(key: string) {
  return key.replace('appearance.', `appearance.${scheme.value}.`)
}
const common = computed(() => appearanceGroups(props.config, props.can))
const specific = computed(() => appearanceGroups(props.config, (key) => props.can(path(key))))
const single = computed(() => (scoped.value ? specific.value.length > 0 : !common.value.length))
const available = computed(() => (single.value ? specific.value : common.value))
const menus = computed(() => available.value.filter((g) => g.menuArea))
const picked = ref(props.initialGroup)
const menuGroup = computed(
  () => menus.value.find((g) => g.title === picked.value) ?? menus.value[0],
)
const groups = computed(() =>
  available.value
    .filter((g) => !g.menuArea || g === menuGroup.value)
    .map((group) => {
      const selected = group.states.find((s) => s.label === states[group.title]) ?? group.states[0]
      return {
        ...group,
        selected,
        controls: [...group.fields, ...(selected?.fields ?? [])].filter((f) => {
          if (
            group.menuArea &&
            f.key.endsWith('.radius') &&
            hasImage(style.value?.[group.menuArea].normal.background)
          )
            return false
          if (group.menuArea && f.key.endsWith('.borderColor'))
            return readValue(style.value ?? {}, f.key.slice(11, -'Color'.length)) === true
          if (f.key === 'appearance.sidebar.collapsedBackground')
            return style.value?.sidebar.collapsedMode === 'custom'
          if (f.key === 'appearance.tabs.radius') return style.value?.tabs.style !== 'line'
          if (
            f.key.startsWith('appearance.sidebar.border') &&
            f.key !== 'appearance.sidebar.border'
          )
            return style.value?.sidebar.border
          if (f.key === 'appearance.sidebar.shadowSize') return style.value?.sidebar.shadow
          return true
        }),
      }
    }),
)
/** 只有获得授权的目标字段可写，重置单项时恢复继承。 */
function edit(key: string, value?: unknown) {
  if (
    props.can(key) ||
    ((value === undefined || typeof value === 'string') && props.can(`${key}.color`))
  )
    emit('change', updateValue(props.config, key, value))
}
/** 通用与明暗覆盖分别写入独立路径。 */
function target(field: Field) {
  return single.value ? path(field.key) : field.key
}
/** 当前明暗模式另有覆盖时，通用页仍可编辑原值。 */
function value(field: Field) {
  return (
    readValue(props.config, target(field)) ??
    (style.value && readValue(style.value, field.key.slice('appearance.'.length)))
  )
}
/** 无效的导入值按当前主题重新回显。 */
function paint(field: Field): Paint {
  const raw = value(field)
  return isPaint(raw) ? raw : 'transparent'
}
/** 多层填充展示图层数，避免把对象当作纯色。 */
function description(field: Field) {
  const layers = paintLayers(paint(field))
  if (layers.length > 1) return `${layers.length} 个图层`
  const layer = layers[0]
  return layer?.gradient ? '渐变背景' : layer?.image !== undefined ? '背景图片' : '纯色图层'
}
</script>
<template>
  <div
    v-if="style"
    ref="panel"
    class="appearance"
  >
    <section v-if="can('appearance.preset')">
      <h3>
        外观风格
        <HelpTip
          label="外观风格"
          help="只切换视觉风格，保留已单独修改的字段。点字段旁的还原按钮可重新跟随风格。"
        />
      </h3>
      <div class="presets">
        <button
          v-for="(name, key) in names"
          :key="key"
          type="button"
          :data-preset="key"
          :aria-pressed="style.preset === key"
          @click="edit('appearance.preset', key)"
        >
          <span
            class="sample"
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
          </span>
          {{ name }}
        </button>
      </div>
    </section>
    <div
      v-if="common.length && specific.length"
      class="segments"
    >
      <button
        :aria-pressed="!single"
        @click="scoped = false"
      >
        通用
      </button>
      <button
        :aria-pressed="single"
        @click="scoped = true"
      >
        仅{{ scheme === 'dark' ? '深色' : '浅色' }}
      </button>
    </div>
    <p
      v-if="groups.length"
      class="hint"
    >
      {{ single ? '仅在当前明暗模式下生效。' : '浅色与深色共用，单独设置的明暗值优先。' }}
    </p>
    <details
      v-for="(group, index) in groups"
      :key="group.menuArea ? 'menus' : group.title"
      :open="
        initialGroup
          ? group.menuArea
            ? initialGroup.endsWith('菜单')
            : initialGroup === group.title
          : index === 0
      "
    >
      <summary>
        {{ group.menuArea ? '菜单' : group.title }}
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          stroke="currentColor"
          fill="none"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </summary>
      <template v-if="group.menuArea">
        <div
          v-if="menus.length > 1"
          class="segments"
        >
          <button
            v-for="option in menus"
            :key="option.title"
            :aria-pressed="option.title === group.title"
            @click="picked = option.title"
          >
            {{ menuAreas[option.menuArea!] }}
          </button>
        </div>
        <p
          v-if="group.menuArea !== 'menu'"
          class="hint"
        >
          未单独设置的字段跟随公共菜单，点还原恢复继承。
        </p>
      </template>
      <template
        v-for="f in group.controls"
        :key="f.key"
      >
        <div
          v-if="f === group.selected?.fields[0]"
          class="segments"
        >
          <button
            v-for="state in group.states"
            :key="state.label"
            :aria-pressed="group.selected?.label === state.label"
            @click="states[group.title] = state.label"
          >
            {{ state.label }}
          </button>
        </div>
        <SettingField
          :field="f"
          :value="value(f)"
          @change="edit(target(f), $event)"
        >
          <template
            v-if="f.kind === 'color' || f.kind === 'edges' || f.kind === 'paint'"
            #control
          >
            <EdgeInput
              v-if="f.kind === 'edges'"
              :field="f"
              :value="value(f)"
              @change="edit(target(f), $event)"
            />
            <div
              v-else-if="f.kind === 'paint'"
              class="fill"
            >
              <ThemeColorInput
                v-if="typeof paint(f) === 'string' || !can(target(f))"
                :label="f.label"
                :value="typeof paint(f) === 'string' ? String(paint(f)) : 'transparent'"
                @update:value="edit(target(f), $event)"
              />
              <button
                v-else
                class="fill-name"
                @click="expanded = expanded === target(f) ? '' : target(f)"
              >
                {{ description(f) }}
              </button>
              <button
                v-if="can(target(f))"
                class="paint-toggle"
                :aria-expanded="expanded === target(f)"
                :aria-label="f.label + '图层'"
                title="设置图片、渐变和图层"
                @click="expanded = expanded === target(f) ? '' : target(f)"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.7"
                >
                  <path d="M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5" />
                </svg>
              </button>
            </div>
            <ThemeColorInput
              v-else
              :label="f.label"
              :value="String(value(f))"
              @update:value="edit(target(f), $event)"
            />
          </template>
          <template
            v-if="readValue(config, target(f)) !== undefined"
            #action
          >
            <button
              type="button"
              class="reset"
              :aria-label="'还原' + f.label"
              title="清除此项覆盖"
              @click="edit(target(f))"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
              >
                <path d="M3 7a5 5 0 1 1 1 4M3 2v5h5" />
              </svg>
            </button>
          </template>
        </SettingField>
        <FillPanel
          v-if="f.kind === 'paint' && can(target(f)) && expanded === target(f)"
          :key="target(f)"
          :value="paint(f)"
          @change="edit(target(f), $event)"
        />
      </template>
    </details>
  </div>
</template>
<style scoped>
.appearance {
  --accent: rgb(var(--color-accent));
  --muted: rgb(var(--color-foreground) / 7%);
}
.fill {
  width: 100%;
  display: flex;
  gap: 6px;
  min-width: 0;
}
.fill-name,
.paint-toggle {
  border: 1px solid rgb(var(--color-foreground) / 16%);
  border-radius: 6px;
  min-height: 32px;
}
.fill-name {
  flex: 1;
  font-size: 13px;
}
.paint-toggle {
  display: grid;
  place-items: center;
  min-width: 32px;
  color: var(--accent);
}
.paint-toggle[aria-expanded='true'] {
  background: rgb(var(--color-primary) / 12%);
}
.presets {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
  margin: 4px 0 16px;
}
.presets button {
  font-size: 12px;
  color: rgb(var(--color-secondary));
  border-radius: 7px;
  min-width: 0;
  padding: 0 0 4px;
}
.presets button[aria-pressed='true'],
.presets button:hover {
  color: var(--accent);
}
.sample {
  display: grid;
  gap: 4px;
  align-content: center;
  background: var(--muted);
  border: 1px solid transparent;
  border-radius: 7px;
  padding: 6px;
  margin-bottom: 5px;
  height: 52px;
}
.sample i {
  height: 7px;
  border-radius: 2px;
  background: rgb(var(--color-foreground) / 14%);
}
.sample i:first-child {
  background: rgb(var(--color-primary) / 52%);
}
[aria-pressed='true'] .sample {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px rgb(var(--color-primary) / 12%);
}
[data-preset='simple'] i {
  height: 4px;
  border-radius: 0;
  width: 75%;
}
[data-preset='simple'] i:first-child {
  border-left: 3px solid var(--accent);
}
[data-preset='rounded'] i {
  height: 9px;
  border-radius: 12px;
}
[data-preset='compact'] .sample {
  gap: 2px;
}
[data-preset='compact'] i {
  height: 5px;
  border-radius: 0;
}
[data-preset='card'] .sample {
  grid-template-columns: 1fr 1fr;
}
[data-preset='card'] i {
  height: 18px;
  box-shadow: 0 1px 2px #0002;
}
[data-preset='card'] i:first-child {
  grid-column: span 2;
  height: 9px;
}
[data-preset='mist'] .sample {
  background: linear-gradient(150deg, rgb(var(--color-primary) / 20%), var(--muted));
}
[data-preset='mist'] i:first-child {
  background: transparent;
  border-bottom: 2px solid var(--accent);
}
[data-preset='brand'] i:first-child {
  margin: -5px -5px 3px;
  height: 12px;
  background: rgb(var(--color-primary));
  border-radius: 5px 5px 0 0;
}
.segments {
  margin: 6px 0 10px;
}
.hint {
  margin: 0 4px 10px;
}
details {
  border-top: 1px solid var(--muted);
  padding-bottom: 4px;
}
summary {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 13px 6px 10px;
  font-size: 14px;
  font-weight: 600;
}
summary::before {
  content: '';
  width: 3px;
  height: 14px;
  background: rgb(var(--color-primary));
  border-radius: 2px;
}
summary svg {
  margin-left: auto;
  transform: rotate(-90deg);
}
[open] summary svg {
  transform: none;
}
.reset {
  color: var(--accent);
  padding: 4px;
  border-radius: 4px;
}
.reset:hover {
  background: var(--muted);
}
</style>
