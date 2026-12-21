<!--
  布局偏好抽屉，按权限和当前布局组织可编辑项。
  @author SGJ
-->
<script setup lang="ts">
import { useWindowSize } from '@vueuse/core'
import { computed, defineAsyncComponent, inject, ref, watch } from 'vue'

import { NButton, NDrawer, NDropdown, NModal, NPopconfirm, NTooltip } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'
import { themeTokensKey } from '@/core/theme/scope'

import { hasMenuImage, menuGroups } from '../navigation'
import { hasImage } from '../styles/paint'
import { resolveStyle } from '../styles/resolve'
import { appearanceGroups } from './appearance'
import { visibleRegions } from './background'
import { editorHostKey } from './bridge'
import { oppositeGroup, positionGroup, readValue, updateValue } from './editor'
import {
  brand,
  dimensions,
  group,
  menu,
  navigation,
  paddingFields,
  regions,
  typography,
  visibility,
} from './fields'
import LayoutModes from './LayoutModes.vue'
import SettingField from './SettingField.vue'
import { useEditor } from './useEditor'
import { usePicker } from './usePicker'

import type { LayoutProject } from '../project'
import type { LayoutConfig, LayoutMenuItem } from '../types'
import type { access, Draft } from './access'
import type { Field } from './fields'
/** 设置面板依赖的布局快照、权限和页面上下文。 */
const props = defineProps<{
  /** 限制从页面拾取区域时的查找范围。 */
  target?: HTMLElement
  /** 交付配置，独立于本次编辑所用的临时权限。 */
  project?: LayoutProject
  /** 用于判断左右菜单组是否可见。 */
  menus: LayoutMenuItem[]
  /** 内容区最大化时隐藏不可见区域的配置。 */
  maximized: boolean
  /** 控制可切换模式、字段和高级操作。 */
  policy: ReturnType<typeof access>
  /** 合并默认值后的实际布局。 */
  config: LayoutConfig
  /** 保留各模式修改记录的编辑快照。 */
  draft: Draft
  /** 最近一次会话存储操作是否成功。 */
  saved: boolean
}>()
/** 把草稿变更交由外层管理。 */
const emit = defineEmits<{
  /** 传入新草稿，null 表示清除保存记录。 */
  update: [value: Draft | null]
}>()
/** 与设置入口同步的抽屉开关。 */
const show = defineModel<boolean>('show', { required: true })
/** 按需加载主题设置面板。 */
const ThemePanel = defineAsyncComponent(() => import('@/components/ThemePanel.vue'))
/** 仅在打开普通外观时加载编辑器和颜色选择器。 */
const AppearancePanel = defineAsyncComponent(() => import('./AppearancePanel.vue'))
/** 按需加载工业背景编辑器。 */
const BackgroundPanel = defineAsyncComponent(() => import('./BackgroundPanel.vue'))
/** 按需加载分辨率预览窗口。 */
const SizePreview = defineAsyncComponent(() => import('./SizePreview.vue'))
/** 用于限制抽屉宽度的视口宽度。 */
const { width } = useWindowSize()
/** 导入布局配置时触发的文件选择器。 */
const fileInput = ref<HTMLInputElement>()
/** 抽屉宽度及主题、预览窗口的开关。 */
const drawerWidth = ref(384),
  theme = ref(false),
  preview = ref(false)
/** 当前设置页签、背景目标和菜单组方向。 */
const tab = ref('布局'),
  region = ref('顶部导航'),
  side = ref<'left' | 'right'>('left')
/** 切换页签时回到顶部的滚动容器。 */
const body = ref<HTMLElement>()
/** 已收起的设置分组。 */
const folded = ref(new Set<string>())
/** 统一使用编辑器管理历史、导入导出与草稿变更。 */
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
/** 工业模式允许图层和负菜单间距。 */
const industrial = computed(() => mode.value === 'industrial')
/** 代码文件和可编辑备份共用一个结构。 */
const formats = [
  { key: 'ts', label: '项目入口 · layout.ts' },
  { key: 'json', label: 'JSON 备份 · 可重新导入' },
]
const tokens = inject(themeTokensKey, undefined)
/** 仅当当前模式存在已授权的外观控件时开放页签。 */
const showAppearance = computed(
  () =>
    !industrial.value &&
    (can('appearance.preset') ||
      appearanceGroups(
        props.config,
        (key) =>
          can(key) ||
          can(
            key.replace(
              'appearance.',
              tokens?.value.dark ? 'appearance.dark.' : 'appearance.light.',
            ),
          ),
      ).length > 0),
)
/** 按实际显示状态筛选可编辑背景。 */
const available = computed(() => visibleRegions(props.config, props.menus, props.maximized))
watch(
  available,
  (names) => {
    if (!names.includes(region.value))
      region.value = names.includes('顶部导航') ? '顶部导航' : (names[0] ?? '')
  },
  { immediate: true },
)
/** 与实际导航共用标题位置和菜单分组算法。 */
const parts = computed(() =>
  menuGroups(props.menus, props.config.navigation ?? {}, props.config.brand),
)
/** 图片已提供轮廓时隐藏形状控件。 */
const imageShape = computed(() => {
  if (industrial.value) return hasMenuImage(props.config.menu?.item)
  const style = resolveStyle(props.config, tokens?.value)
  const areas =
    mode.value === 'mixed'
      ? [style?.topMenu, style?.sideMenu]
      : [mode.value === 'sidebar' ? style?.sideMenu : style?.topMenu]
  return areas.every((area) => hasImage(area?.normal.background))
})
/** 从当前布局快照读取字段值。 */
const get = (key: string) => readValue(props.config, key)
/** 同时根据权限、模式和依赖开关判断字段是否可见。 */
function visible(field: Field) {
  const key = field.key
  if (!can(key)) return false
  if (mode.value === 'screen') return key.startsWith('content.')
  if (key === 'header.placement')
    return (
      ['sidebar', 'mixed'].includes(mode.value) &&
      props.config.header?.enabled !== false &&
      props.config.sidebar?.enabled !== false
    )
  if (key === 'sidebar.detached' && props.config.sidebar?.enabled === false) return false
  if (
    key === 'brand.position' &&
    props.config.header?.placement === 'full' &&
    ['mixed', 'sidebar'].includes(mode.value)
  )
    return props.config.header.enabled !== false && props.config.sidebar?.enabled !== false
  if (key.startsWith('sidebar.')) return ['sidebar', 'mixed'].includes(mode.value)
  if (key === 'breadcrumb.enabled') return mode.value === 'sidebar'
  if (key === 'content.maxCache') return !!props.config.content?.keepAlive
  if (key.startsWith('menu.') && industrial.value && !available.value.includes('菜单项'))
    return false
  if (imageShape.value && ['menu.item.shape', 'menu.item.clipPath'].includes(key)) return false
  if (key === 'navigation.gap') return industrial.value && props.config.header?.enabled !== false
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
  if (key === 'menu.item.width') return ['horizontal', 'mixed', 'industrial'].includes(mode.value)
  if (key === 'brand.position' || key.startsWith('navigation.'))
    return industrial.value || mode.value === 'horizontal'
  return true
}
/** 是否允许展示模式选择区。 */
const showModes = computed(() => can('mode') && props.policy.list.length > 0)
/** 是否显示背景配置入口。 */
const showBackground = computed(() => industrial.value && can('background'))
/** 标题按菜单序号定位时使用的插入位置。 */
const positionField: Field = {
  key: 'brand.position',
  label: '菜单序号',
  kind: 'number',
  min: 0,
  help: '标题放在第几个菜单后，0 表示放在最前面。',
}
/** 至少具有一个可编辑字段的菜单组。 */
const sides = computed(() => (['left', 'right'] as const).filter((s) => group(s).some(visible)))
/** 记录主动取消联动的字段，其他字段默认同步。 */
const unlinked = ref(new Set<string>())
/** 以模式和属性名构造左右共用的联动标识。 */
const linkId = (key: string) => `${mode.value}:${key.split('.').at(-1)}`
/** 两组都可见且对侧字段可写时允许联动。 */
function linkable(key: string) {
  const other = oppositeGroup(key)
  return other !== key && sides.value.length === 2 && can(other)
}
/** 按联动状态提交单侧或双侧变更。 */
function editField(field: Field, value: unknown) {
  if (linkable(field.key) && !unlinked.value.has(linkId(field.key)))
    replace(positionGroup(props.config, field.key, value))
  else if (field.key === 'header.placement' && props.config.brand?.position !== false) {
    const config = updateValue(props.config, field.key, value)
    replace(updateValue(config, 'brand.position', value === 'full' ? 'start' : 'sidebar'))
  } else change(field, value)
}
/** 恢复联动时立即按当前侧的值同步。 */
function toggleLink(field: Field) {
  const id = linkId(field.key)
  if (unlinked.value.delete(id)) editField(field, get(field.key) ?? field.fallback)
  else unlinked.value.add(id)
}
/** 将实际配置转换为控件值，并补充与布局一致的默认值。 */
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
/** 按页签组织字段并移除无可见项的分组。 */
const groups = computed(() => {
  const layout = [
    { title: '显示区域', fields: visibility },
    { title: '尺寸与间距', fields: dimensions },
  ]
  const nav = [
    { title: '分组与排列', fields: navigation },
    { title: '菜单尺寸与对齐', fields: menu },
    { title: '内边距', fields: paddingFields },
    { title: '导航字体', fields: industrial.value ? typography : [] },
    {
      title: '菜单组定位',
      fields: group(sides.value.length === 1 ? (sides.value[0] ?? side.value) : side.value),
    },
  ]
  const title = [
    {
      title: '系统标识',
      fields: brand.flatMap((f) =>
        f.key === 'brand.position' && ['mixed', 'sidebar'].includes(mode.value)
          ? [
              {
                ...f,
                choices: { start: '顶栏左侧', sidebar: '侧栏顶部' },
                help: '通栏顶栏下可将系统标题移到侧栏顶部。',
              },
            ]
          : f.key === 'brand.position' && typeof get(f.key) === 'number'
            ? [f, positionField]
            : [f],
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
/** 仅保留具有可操作内容的页签。 */
const tabs = computed(() =>
  ['布局', '外观', '导航', '标题', '背景', '高级'].filter(
    (name) =>
      groups.value[name]?.length ||
      (name === '布局' && showModes.value) ||
      (name === '外观' && showAppearance.value) ||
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
/** 从业务页面选取的普通外观分组。 */
const pickedGroup = ref('')
const pickedState = ref<string>()
watch(tab, (name) => {
  if (name !== '外观') pickedGroup.value = ''
  body.value?.scrollTo(0, 0)
})
/** 切换到背景页签并选中指定区域。 */
function background(name: string) {
  region.value = name
  tab.value = '背景'
}
/** 从页面选取区域，并在退出时恢复编辑状态。 */
const { picking, finish } = usePicker(
  () => props.target,
  (area, state) => {
    pickedState.value = state
    if (area) {
      if (area === '系统标题' && industrial.value) tab.value = '标题'
      else if (showAppearance.value) {
        pickedGroup.value =
          area === '系统标题'
            ? '标题背景'
            : area === '布局'
              ? '整体背景'
              : area === '菜单项'
                ? '菜单'
                : area === '顶部导航'
                  ? '顶部栏'
                  : area
        tab.value = '外观'
      } else if (area === '菜单项') tab.value = '导航'
      else if (showBackground.value && area !== '侧边栏') background(area)
      else tab.value = '布局'
    }
    show.value = true
  },
)
/** 启动页面拾取流程。 */
function pick() {
  show.value = false
  picking.value = true
}
watch(show, (v) => {
  if (!v) pickedGroup.value = ''
  if (v && picking.value) finish()
})
/** 只在宿主发出请求时定位字段，等异步抽屉和外观面板实际挂载后高亮。 */
const editor = inject(editorHostKey, undefined)
if (editor)
  watch(
    editor.focus,
    (request, _, cleanup) => {
      if (!request) return
      const { key } = request
      if (key.startsWith('navigation.right.')) side.value = 'right'
      if (key.startsWith('navigation.left.')) side.value = 'left'
      folded.value.clear()
      const area = Object.entries(regions).find(
        ([, path]) => key === (path ? `${path}.background` : 'background'),
      )
      if (industrial.value && area) background(area[0])
      else if (key.startsWith('appearance.')) {
        tab.value = '外观'
        for (const group of appearanceGroups(props.config, can)) {
          const state = group.states.find((s) => s.fields.some((f) => f.key === key))
          if (state || group.fields.some((f) => f.key === key)) {
            pickedGroup.value = group.title
            pickedState.value = state?.label
            break
          }
        }
      } else
        tab.value =
          Object.keys(groups.value).find((t) =>
            groups.value[t]?.some((g) => g.fields.some((f) => f.key === key)),
          ) ?? '布局'
      if (!key || (industrial.value && area)) return
      const observer = new MutationObserver(find)
      /** 异步面板通过 Teleport 挂载。找到后立即断开观察。 */
      function find() {
        const el = body.value?.querySelector<HTMLElement>(`[data-field="${CSS.escape(key)}"]`)
        if (!el) return
        observer.disconnect()
        el.scrollIntoView({ block: 'center' })
        el.animate(
          [
            { backgroundColor: 'rgb(var(--color-primary) / .24)' },
            { backgroundColor: 'transparent' },
          ],
          1200,
        )
      }
      observer.observe(document.body, { childList: true, subtree: true })
      const timer = setTimeout(() => observer.disconnect(), 2500)
      const frame = requestAnimationFrame(find)
      cleanup(() => {
        observer.disconnect()
        clearTimeout(timer)
        cancelAnimationFrame(frame)
      })
    },
    { immediate: true, flush: 'post' },
  )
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
        <AppearancePanel
          v-if="tab === '外观' && showAppearance"
          :key="pickedGroup + String(pickedState)"
          :initial-group="pickedGroup"
          :initial-state="pickedState"
          :config="config"
          :can="can"
          @change="replace"
        />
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
            <NPopconfirm
              positive-text="恢复"
              negative-text="取消"
              @positive-click="clear"
            >
              <template #trigger><NButton>恢复项目配置</NButton></template>
              将清除所有模式的布局草稿和撤销记录，保留主题设置。确定恢复吗？
            </NPopconfirm>
          </div>
          <h3>
            配置代码
            <HelpTip
              label="配置代码"
              help="包含各模式的设置，保留项目原定的开放权限。"
            />
          </h3>
          <textarea
            readonly
            aria-label="配置代码"
            :value="code"
          />
          <p class="hint">
            将 TS 保存到 src/config/layout.ts，路由使用
            AppLayout。需要稍后继续编辑时，请从底部“导出配置”中选择 JSON 备份。
          </p>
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
            导入 JSON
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
            复制 TS
          </NButton>
          <NDropdown
            trigger="click"
            placement="top-end"
            :options="formats"
            @select="download"
          >
            <NButton
              type="primary"
              size="small"
              aria-haspopup="menu"
            >
              导出配置
              <svg
                aria-hidden="true"
                width="16"
                height="14"
                viewBox="0 0 16 14"
              >
                <path
                  d="m5 9 4-4 4 4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </NButton>
          </NDropdown>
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
