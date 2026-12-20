<script setup lang="ts">
import { useWindowSize } from '@vueuse/core'
import { computed, defineAsyncComponent, ref, watch } from 'vue'

import { NButton, NDrawer, NModal, NTooltip } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'

import { hasMenuImage, menuGroups } from '../navigation'
import { visibleRegions } from './background'
import { oppositeGroup, positionGroup, readValue } from './editor'
import {
  brand,
  dimensions,
  group,
  menu,
  navigation,
  paddingFields,
  typography,
  visibility,
} from './fields'
import LayoutModes from './LayoutModes.vue'
import SettingField from './SettingField.vue'
import { useEditor } from './useEditor'
import { usePicker } from './usePicker'

import type { LayoutConfig, LayoutMenuItem } from '../types'
import type { access, Draft } from './access'
import type { Field } from './fields'
const props = defineProps<{
  target?: HTMLElement
  menus: LayoutMenuItem[]
  maximized: boolean
  policy: ReturnType<typeof access>
  config: LayoutConfig
  draft: Draft
  saved: boolean
}>()
const emit = defineEmits<{ update: [value: Draft | null] }>()
const show = defineModel<boolean>('show', { required: true })
const ThemePanel = defineAsyncComponent(() => import('@/components/ThemePanel.vue'))
const BackgroundPanel = defineAsyncComponent(() => import('./BackgroundPanel.vue'))
const SizePreview = defineAsyncComponent(() => import('./SizePreview.vue'))
const { width } = useWindowSize()
const fileInput = ref<HTMLInputElement>()
const drawerWidth = ref(384),
  theme = ref(false),
  preview = ref(false)
const tab = ref('布局'),
  region = ref('顶部导航'),
  side = ref<'left' | 'right'>('left')
const body = ref<HTMLElement>()
const folded = ref(new Set<string>())
const {
  mode,
  can,
  past,
  future,
  notice,
  history,
  reset,
  clear,
  changeMode,
  replace,
  change,
  upload,
  copy,
  download,
  code,
} = useEditor(
  props,
  (d) => emit('update', d),
  () => (tab.value = '高级'),
)
const industrial = computed(() => mode.value === 'industrial')
const available = computed(() => visibleRegions(props.config, props.menus, props.maximized))
watch(
  available,
  (names) => {
    if (!names.includes(region.value))
      region.value = names.includes('顶部导航') ? '顶部导航' : (names[0] ?? '')
  },
  { immediate: true },
)
const parts = computed(() =>
  menuGroups(props.menus, props.config.navigation ?? {}, props.config.brand),
)
const imageShape = computed(() => industrial.value && hasMenuImage(props.config.menu?.item))
const get = (key: string) => readValue(props.config, key)
function visible(field: Field) {
  const key = field.key
  if (!can(key)) return false
  if (mode.value === 'screen') return key.startsWith('content.')
  if (key.startsWith('sidebar.')) return ['sidebar', 'mixed'].includes(mode.value)
  if (key === 'breadcrumb.enabled') return mode.value === 'sidebar'
  if (key === 'content.maxCache') return !!props.config.content?.keepAlive
  if (key.startsWith('menu.') && industrial.value && !available.value.includes('菜单项'))
    return false
  if (imageShape.value && ['menu.item.shape', 'menu.item.clipPath'].includes(key)) return false
  if (key === 'menu.item.color' && industrial.value && can('background')) return false
  if (key === 'menu.item.clipPath') return get('menu.item.shape') === 'custom'
  if (key.startsWith('navigation.') && props.config.header?.enabled === false) return false
  if (key.startsWith('navigation.left.') || key.startsWith('navigation.right.')) {
    const name = key.startsWith('navigation.left.') ? 'left' : 'right'
    return (
      (industrial.value || mode.value === 'horizontal') &&
      !props.config.navigation?.items &&
      parts.value[name].length > 0
    )
  }
  if (key === 'menu.item.width' || key === 'navigation.gap')
    return ['horizontal', 'mixed', 'industrial'].includes(mode.value)
  if (key === 'brand.position' || key.startsWith('navigation.'))
    return industrial.value || mode.value === 'horizontal'
  return true
}
const showModes = computed(() => can('mode') && props.policy.list.length > 0)
const showBackground = computed(() => industrial.value && can('background'))
const positionField: Field = {
  key: 'brand.position',
  label: '菜单序号',
  kind: 'number',
  min: 0,
  help: '标题放在第几个菜单后，0 表示放在最前面。',
}
const sides = computed(() => (['left', 'right'] as const).filter((s) => group(s).some(visible)))
const unlinked = ref(new Set<string>())
const linkId = (key: string) => `${mode.value}:${key.split('.').at(-1)}`
function linkable(key: string) {
  const other = oppositeGroup(key)
  return other !== key && sides.value.length === 2 && can(other)
}
function editField(field: Field, value: unknown) {
  if (linkable(field.key) && !unlinked.value.has(linkId(field.key)))
    replace(positionGroup(props.config, field.key, value))
  else change(field, value)
}
function toggleLink(field: Field) {
  const id = linkId(field.key)
  if (unlinked.value.delete(id)) editField(field, get(field.key) ?? field.fallback)
  else unlinked.value.add(id)
}
function fieldDisplay(field: Field) {
  const value = get(field.key)
  if (field.key === 'menu.item.align')
    return value ?? (mode.value === 'sidebar' ? 'start' : 'center')
  if (field.key === 'menu.item.paddingLeft' || field.key === 'menu.item.paddingRight') {
    if (mode.value === 'sidebar') return value ?? (field.key.endsWith('Left') ? 8 : 12)
    return value ?? 10
  }
  if (field.key === 'brand.position' && typeof value === 'number') return 'index'
  if (field.key === 'navigation.split' && typeof value !== 'number') return undefined
  if (field.key.endsWith('.align') && field.key.startsWith('navigation.'))
    return value ?? props.config.navigation?.align ?? (parts.value.divided ? 'inner' : 'outer')
  return value
}
const groups = computed(() => {
  const layout = [
    { title: '显示区域', fields: visibility },
    { title: '尺寸与间距', fields: dimensions },
  ]
  const nav = [
    {
      title: '分组与排列',
      fields: navigation.map((f) =>
        f.key === 'navigation.gap'
          ? {
              ...f,
              min: industrial.value ? -240 : 0,
              unit: 'px',
              help: industrial.value ? '负值让相邻斜边重叠。建议从菜单宽度的负 10% 开始。' : f.help,
            }
          : f,
      ),
    },
    { title: '菜单尺寸与对齐', fields: menu },
    { title: '内边距', fields: paddingFields },
    { title: '导航字体', fields: typography },
    {
      title: '菜单组定位',
      fields: group(sides.value.length === 1 ? (sides.value[0] ?? side.value) : side.value),
    },
  ]
  const title = [
    {
      title: '系统标识',
      fields: brand.flatMap((f) =>
        f.key === 'brand.position' && typeof get(f.key) === 'number' ? [f, positionField] : [f],
      ),
    },
  ]
  return Object.fromEntries(
    Object.entries({ 布局: layout, 导航: nav, 标题: title }).map(([name, items]) => [
      name,
      items.map((g) => ({ ...g, fields: g.fields.filter(visible) })).filter((g) => g.fields.length),
    ]),
  )
})
const tabs = computed(() =>
  ['布局', '导航', '标题', '背景', '高级'].filter(
    (name) =>
      groups.value[name]?.length ||
      (name === '布局' && showModes.value) ||
      (name === '背景' && showBackground.value) ||
      (name === '高级' && props.policy.full),
  ),
)
watch(
  tabs,
  (names) => {
    if (!names.includes(tab.value)) tab.value = names[0] ?? ''
  },
  { immediate: true },
)
watch(tab, () => body.value?.scrollTo(0, 0))
function background(name: string) {
  region.value = name
  tab.value = '背景'
}
const { picking, finish } = usePicker(
  () => props.target,
  (area) => {
    if (area) {
      if (area === '系统标题') tab.value = '标题'
      else if (area === '菜单项') tab.value = '导航'
      else if (showBackground.value && area !== '侧边栏') background(area)
      else tab.value = '布局'
    }
    show.value = true
  },
)
function pick() {
  show.value = false
  picking.value = true
}
watch(show, (v) => {
  if (v && picking.value) finish()
})
</script>
<template>
  <NDrawer
    v-model:show="show"
    placement="right"
    :width="Math.min(width, drawerWidth)"
    :min-width="Math.min(width, 340)"
    :max-width="Math.min(width, 720)"
    :show-mask="false"
    :trap-focus="false"
    :block-scroll="false"
    :mask-closable="false"
    resizable
    @update:width="drawerWidth = $event"
  >
    <div
      class="prefs"
      :class="{ 'standard-prefs': mode !== 'industrial' }"
    >
      <header>
        <div class="pref-heading">
          <h2>偏好设置</h2>
          <p>{{ mode === 'industrial' ? '自定义偏好设置，实时预览' : '实时预览' }}</p>
        </div>
        <NTooltip v-if="can('theme')">
          <template #trigger>
            <button
              class="icon"
              aria-label="主题设置"
              @click="theme = true"
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                stroke-width="1.7"
              >
                <path
                  d="M12 22a10 10 0 1 1 10-10c0 2-1.8 3-3.5 3H16a2 2 0 0 0-1.7 3.1A2.5 2.5 0 0 1 12 22Z"
                />
                <g fill="currentColor">
                  <circle
                    cx="7"
                    cy="12"
                    r="1"
                  />
                  <circle
                    cx="10"
                    cy="7"
                    r="1"
                  />
                  <circle
                    cx="16"
                    cy="8"
                    r="1"
                  />
                </g>
              </svg>
            </button>
          </template>
          主题设置
        </NTooltip>
        <template v-if="tabs.length">
          <button
            class="icon"
            title="撤销"
            aria-label="撤销"
            :disabled="!past.length"
            @click="history(true)"
          >
            <svg viewBox="0 0 24 24"><path d="M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2" /></svg>
          </button>
          <button
            class="icon"
            title="重做"
            aria-label="重做"
            :disabled="!future.length"
            @click="history(false)"
          >
            <svg viewBox="0 0 24 24"><path d="m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2" /></svg>
          </button>
          <button
            class="icon"
            title="重置当前模式"
            :class="{ 'is-dirty': draft.configs[mode] }"
            aria-label="重置当前模式"
            @click="reset"
          >
            <svg viewBox="0 0 24 24"><path d="M20 10a8 8 0 1 0 0 5M20 4v6h-6" /></svg>
          </button>
        </template>
        <button
          class="icon"
          aria-label="关闭偏好设置"
          @click="show = false"
        >
          <svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19" /></svg>
        </button>
      </header>
      <nav
        v-if="tabs.length"
        :style="{ '--count': tabs.length, '--index': tabs.indexOf(tab) }"
      >
        <button
          v-for="name in tabs"
          :key="name"
          :aria-pressed="tab === name"
          @click="tab = name"
        >
          {{ name }}
        </button>
      </nav>
      <div
        ref="body"
        class="scroll"
      >
        <NButton
          v-if="!tabs.length && can('theme')"
          block
          @click="theme = true"
        >
          打开主题设置
        </NButton>
        <LayoutModes
          v-if="tab === '布局' && showModes"
          :active="mode"
          :modes="policy.list"
          @select="changeMode"
        />
        <section
          v-for="g in groups[tab]"
          :key="g.title"
        >
          <h3 v-if="tab !== '导航'">{{ g.title }}</h3>
          <h3 v-else>
            <button
              type="button"
              class="section-toggle"
              :aria-expanded="!folded.has(g.title)"
              @click="folded.has(g.title) ? folded.delete(g.title) : folded.add(g.title)"
            >
              {{ g.title }}
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
          </h3>
          <div v-show="tab !== '导航' || !folded.has(g.title)">
            <p
              v-if="g.title === '菜单尺寸与对齐' && imageShape"
              class="hint"
            >
              有图的状态按图片轮廓显示，纯色状态保留原形状。移除菜单图片后可编辑形状。
            </p>
            <p
              v-if="g.title === '菜单组定位' && sides.length === 2"
              class="hint"
            >
              联动时左右水平偏移相反，垂直偏移和排列同步。点击链条可单独调整。
            </p>
            <div
              v-if="g.title === '菜单组定位' && sides.length > 1"
              class="segments"
            >
              <button
                :aria-pressed="side === 'left'"
                @click="side = 'left'"
              >
                左侧菜单组
              </button>
              <button
                :aria-pressed="side === 'right'"
                @click="side = 'right'"
              >
                右侧菜单组
              </button>
            </div>
            <SettingField
              v-for="f in g.fields"
              :key="f.label"
              :field="f"
              :value="fieldDisplay(f)"
              :linkable="linkable(f.key)"
              :linked="!unlinked.has(linkId(f.key))"
              @link="toggleLink(f)"
              @change="editField(f, $event)"
            />
            <NButton
              v-if="g.title === '导航字体' && showBackground && available.includes('菜单项')"
              block
              secondary
              @click="background('菜单项')"
            >
              状态文字颜色与背景 →
            </NButton>
          </div>
        </section>
        <template v-if="tab === '标题'">
          <label
            v-if="can('brand.logo')"
            class="upload"
          >
            <img
              v-if="config.brand?.logo"
              :src="config.brand.logo"
              alt=""
            />
            上传标志
            <input
              hidden
              type="file"
              accept="image/*"
              @change="upload($event, true)"
            />
          </label>
          <NButton
            v-if="showBackground && available.includes('系统标题')"
            block
            @click="background('系统标题')"
          >
            设置标题背景
          </NButton>
        </template>
        <BackgroundPanel
          v-if="tab === '背景' && showBackground"
          v-model:region="region"
          :available="available"
          :config="config"
          :can="can"
          @change="replace"
        />
        <template v-if="tab === '高级' && policy.full">
          <h3>
            预览与存储
            <HelpTip
              label="预览与存储"
              help="使用当前标签页保存的配置模拟其他屏幕尺寸。清除后恢复项目配置。"
            />
          </h3>
          <div class="actions">
            <NButton
              v-if="policy.storageKey"
              :disabled="!saved"
              @click="preview = true"
            >
              分辨率预览
            </NButton>
            <NButton @click="clear">恢复项目配置</NButton>
          </div>
          <h3>
            配置代码
            <HelpTip
              label="配置代码"
              help="复制当前模式的配置到项目中。导出的配置不包含偏好设置权限。"
            />
          </h3>
          <textarea
            readonly
            aria-label="配置代码"
            :value="code"
          />
          <NButton
            block
            @click="download(false)"
          >
            保存 JSON
          </NButton>
        </template>
      </div>
      <footer v-if="policy.full || notice || !saved">
        <p
          v-if="!saved || notice"
          aria-live="polite"
        >
          {{ !saved ? '无法保存，请导出备份' : notice }}
        </p>
        <div
          v-if="policy.full"
          class="actions"
        >
          <NButton
            size="small"
            class="pick-button"
            title="从页面选取配置区域"
            aria-label="从页面选取配置区域"
            @click="pick"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="1.8"
              fill="none"
            >
              <path d="M9 3H3v6m12-6h6v6M3 15v6h6m1-11 11 4-5 2-2 5Z" />
            </svg>
          </NButton>
          <NButton
            size="small"
            quaternary
            @click="fileInput?.click()"
          >
            导入
          </NButton>
          <input
            ref="fileInput"
            hidden
            type="file"
            accept=".json"
            @change="upload($event)"
          />
          <NButton
            size="small"
            @click="copy"
          >
            复制配置
          </NButton>
          <NButton
            type="primary"
            size="small"
            @click="download(true)"
          >
            导出配置
          </NButton>
        </div>
      </footer>
    </div>
  </NDrawer>
  <NModal
    v-if="can('theme')"
    v-model:show="theme"
    preset="card"
    draggable
    :unstable-show-mask="false"
    :mask-closable="false"
    :close-on-esc="false"
    :trap-focus="false"
    :block-scroll="false"
    :overlay-style="{ pointerEvents: 'none' }"
    title="主题设置"
    style="width: min(480px, 94vw); pointer-events: auto"
    :content-style="{ padding: 0, maxHeight: 'calc(90vh - 72px)', overflow: 'auto' }"
  >
    <ThemePanel embedded />
  </NModal>
  <SizePreview
    v-if="preview && policy.full"
    v-model:show="preview"
  />
  <Teleport to="body">
    <button
      v-if="picking"
      class="pick-hint"
      @click="finish()"
    >
      点击要调整的区域 · Esc 取消
    </button>
  </Teleport>
</template>
<style scoped src="./settings.css"></style>
