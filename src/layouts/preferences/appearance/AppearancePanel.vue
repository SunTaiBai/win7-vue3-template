<!--
  普通布局的外观编辑器。展示实际生效值，仅把用户改动写入当前模式草稿。
  @author SGJ
-->
<script setup lang="ts">
import { computed, defineAsyncComponent, inject, onMounted, reactive, ref, watch } from 'vue'

import HelpTip from '@/components/HelpTip.vue'
import ThemeColorInput from '@/components/theme/ThemeColorInput.vue'
import { themeTokensKey } from '@/core/theme/scope'

import { isPaint, paintLayers } from '../../styles/paint'
import { resolveStyle } from '../../styles/resolve'
import { readValue, updateValue } from '../editor/values'
import { visibleStyle } from '../fields/sections'
import SettingField from '../fields/SettingField.vue'
import EdgeInput from './EdgeInput.vue'
import {
  appearanceGroups,
  appearanceTargets,
  baseSections,
  menuAreas,
  names,
  statePeers,
} from './groups'
import MenuStatePreview from './MenuStatePreview.vue'

import type { LayoutConfig, Paint } from '../../types'
import type { Field } from '../fields/definitions'

const props = defineProps<{
  /** 查找当前布局中可见的预览目标。 */
  layoutRoot?: HTMLElement
  /** 关闭面板时立即结束预览。 */
  visible: boolean
  /** 预览优先选择刚拾取的菜单项。 */
  pickedItem?: string
  /** 排除被抽屉覆盖的区域。 */
  drawerWidth: number
  /** 完整编辑权限允许从页面选取配置对象。 */
  pickable?: boolean
  /** 从页面选取区域时首次打开该对象。 */
  initialGroup?: string
  /** 从页面拾取时锁定当前按钮状态。 */
  initialState?: string
  /** 当前布局的显式配置，不包含外观默认值。 */
  config: LayoutConfig
  /** 字段级授权。 */
  can: (path: string) => boolean
}>()
const emit = defineEmits<{ change: [config: LayoutConfig]; pick: [] }>()
const FillPanel = defineAsyncComponent(() => import('./FillPanel.vue'))
const expanded = ref('')
const panel = ref<HTMLElement>()
onMounted(() => {
  if (props.initialGroup)
    panel.value?.querySelector('.object-title')?.scrollIntoView({ block: 'start' })
})
const tokens = inject(themeTokensKey, undefined)
const scheme = computed(() => (tokens?.value.dark ? 'dark' : 'light'))
/** 控件回显与实际布局共用同一个解析器。 */
const style = computed(() => resolveStyle(props.config, tokens?.value))
const scoped = ref(false)
const previewing = ref(!!props.pickedItem)
/** 只有主动选择交互态或拾取菜单时才临时改变页面外观。 */
function selectState(label: string) {
  if (!group.value) return
  states[group.value.title] = label
  previewing.value = !!group.value.menuArea
}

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
/** 对象、菜单范围和交互状态分别选择，切换范围时保留各自上次编辑的位置。 */
const objects = computed(() => appearanceTargets(available.value))
const picked = ref(props.initialGroup || '菜单')
const menuScope = ref(props.initialGroup)
const object = computed(
  () =>
    objects.value.find(
      (o) => o.title === picked.value || o.options.some((g) => g.title === picked.value),
    ) ?? objects.value[0],
)
const group = computed(
  () => object.value?.options.find((g) => g.title === menuScope.value) ?? object.value?.options[0],
)
const selected = computed(() => {
  const g = group.value
  return g?.states.find((s) => s.label === states[g.title]) ?? g?.states[0]
})
watch([() => group.value?.title, () => props.config.mode], () => {
  previewing.value = false
})
/** 基础属性与交互态分开渲染，每个小节有明确的边界。 */
const sections = computed(() => {
  const g = group.value
  if (!g) return []
  const visible = (f: Field) => visibleStyle(f, style.value, g.menuArea)
  const base = baseSections(g, g.fields.filter(visible)).map((s) => ({ ...s, interactive: false }))
  if (selected.value)
    base.push({
      title: g.menuArea ? '菜单项交互状态' : '标签交互状态',
      fields: selected.value.fields.filter(visible),
      interactive: true,
    })
  return base
})
watch([() => group.value?.title, () => selected.value?.key, single], () => {
  expanded.value = ''
})
/** 链接仅在本次编辑中有效，按模式、主题、区域和字段隔离。 */
const links = reactive(new Set<string>())
/** 仅为当前交互态生成一次可联动的授权路径。 */
const peers = computed(
  () =>
    new Map(
      selected.value?.fields.map((field) => {
        const key = target(field)
        return [key, statePeers(key, props.can)] as const
      }),
    ),
)
function linkId(key: string) {
  const first = peers.value.get(key)?.[0]
  return first ? `${props.config.mode}.${first}` : ''
}
/** 连接时立即以当前状态为准，解除后保留各状态的最后一次修改。 */
function toggleLink(field: Field) {
  const key = target(field)
  const id = linkId(key)
  if (!id || links.delete(id)) return
  links.add(id)
  edit(key, value(field))
}
/** 只有获得授权的目标字段可写，重置单项时恢复继承。 */
function edit(key: string, value?: unknown) {
  if (
    props.can(key) ||
    ((value === undefined || typeof value === 'string') && props.can(`${key}.color`))
  )
    emit(
      'change',
      updateValue(
        props.config,
        links.has(linkId(key)) ? (peers.value.get(key) ?? key) : key,
        value,
      ),
    )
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
      <div
        class="presets"
        data-field="appearance.preset"
      >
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
    <template v-if="object && group">
      <p
        v-if="single"
        class="hint"
      >
        仅修改当前{{ scheme === 'dark' ? '深色' : '浅色' }}主题的外观。
      </p>
      <div class="object-title">
        <h3>编辑对象</h3>
        <button
          v-if="pickable"
          type="button"
          class="pick"
          @click="emit('pick')"
        >
          <svg viewBox="0 0 24 24"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m1-11 11 4-5 2-2 5Z" /></svg>
          页面拾取
        </button>
      </div>
      <div
        class="objects"
        role="group"
        aria-label="编辑对象"
      >
        <button
          v-for="o in objects"
          :key="o.title"
          type="button"
          :aria-pressed="o === object"
          @click="picked = o.title"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
          >
            <path :d="o.icon" />
          </svg>
          {{ o.label }}
        </button>
      </div>
      <div
        v-if="group.menuArea && object.options.length > 1"
        class="scope"
      >
        <div class="scope-label">菜单作用范围</div>
        <div
          class="segments"
          role="group"
          aria-label="菜单作用范围"
        >
          <button
            v-for="option in object.options"
            :key="option.title"
            type="button"
            :aria-pressed="option === group"
            @click="menuScope = option.title"
          >
            {{ option.menuArea && menuAreas[option.menuArea] }}
          </button>
        </div>
      </div>
      <p
        v-if="group.menuArea && group.menuArea !== 'menu'"
        class="hint"
      >
        未设置的属性继承公共菜单，点还原可恢复继承。
      </p>
      <details
        v-for="section in sections"
        :key="group.title + section.title"
        :open="section.interactive || !selected || !group.menuArea"
        @toggle="
          section.interactive && !($event.target as HTMLDetailsElement).open && (previewing = false)
        "
      >
        <summary>
          {{ section.title }}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </summary>
        <template v-if="section.interactive && selected">
          <div
            class="segments"
            role="group"
            :aria-label="section.title"
          >
            <button
              v-for="state in group.states"
              :key="state.key"
              type="button"
              :aria-pressed="selected.key === state.key"
              @click="selectState(state.label)"
            >
              {{ state.label }}
            </button>
          </div>
          <div class="state-hint">
            <span v-if="section.fields.some((f) => linkId(target(f)))">点击链条同步同一属性</span>
            <span v-else>仅修改当前状态</span>
            <button
              v-if="group.menuArea"
              type="button"
              :aria-pressed="previewing"
              @click="previewing = !previewing"
            >
              {{ previewing ? '结束预览' : '预览此状态' }}
            </button>
          </div>
          <MenuStatePreview
            v-if="visible && previewing && group.menuArea"
            :scope="group.menuArea"
            :state="selected.key"
            :label="selected.label"
            :root="layoutRoot"
            :picked="pickedItem"
            :drawer-width="drawerWidth"
            :config="config"
            :appearance="style"
          />
        </template>
        <template
          v-for="f in section.fields"
          :key="f.key"
        >
          <SettingField
            :field="f"
            :value="value(f)"
            :linkable="section.interactive && !!linkId(target(f))"
            :linked="links.has(linkId(target(f)))"
            @link="toggleLink(f)"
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
                :title="
                  links.has(linkId(target(f))) ? '还原所有已关联状态的此项设置' : '清除此项覆盖'
                "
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
    </template>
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
  margin-left: 6px;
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
.object-title,
.pick,
.objects button {
  display: flex;
  align-items: center;
}
.pick svg,
.objects svg {
  margin-right: 6px;
}
.object-title {
  justify-content: space-between;
  scroll-margin-top: 8px;
}
.object-title .pick {
  font-size: 13px;
  color: var(--accent);
  padding: 4px 0;
}
.appearance svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
}
.objects {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-template-columns: repeat(auto-fit, minmax(min(30%, 112px), 1fr));
  gap: 6px;
  margin-bottom: 14px;
}
.objects button {
  justify-content: center;
  min-height: 34px;
  font-size: 13px;
  border: 1px solid rgb(var(--color-foreground) / 12%);
  border-radius: 7px;
  color: rgb(var(--color-secondary));
  transition:
    background-color 0.15s,
    color 0.15s;
}
.objects button:hover,
.objects button[aria-pressed='true'] {
  background: rgb(var(--color-primary) / 7%);
  color: var(--accent);
}
.objects button[aria-pressed='true'] {
  border-color: rgb(var(--color-primary) / 60%);
  font-weight: 600;
}
.state-hint {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 4px 8px;
  font-size: 12px;
  color: rgb(var(--color-secondary));
}
.state-hint button {
  color: var(--accent);
  padding: 2px 4px;
}
.scope-label {
  font-size: 13px;
  font-weight: 500;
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
  cursor: pointer;
  padding: 13px 6px 10px;
  font-size: 14px;
  font-weight: 600;
}
summary::-webkit-details-marker {
  display: none;
}
summary::before {
  content: '';
  margin-right: 8px;
  width: 3px;
  height: 14px;
  background: rgb(var(--color-primary));
  border-radius: 2px;
}
summary svg {
  margin-left: auto;
  transition: transform 0.16s;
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
.compact-prefs .appearance {
  --control-width: 50%;
}
.compact-prefs .appearance :deep(.field) {
  padding: 3px;
  gap: 3px;
}
.compact-prefs .appearance :deep(.field > span) {
  font-size: 12px;
}
.compact-prefs .appearance .reset {
  padding: 2px;
}
.compact-prefs .appearance :deep(.field-actions) {
  gap: 0;
}
</style>
