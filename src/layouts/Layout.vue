<!--
  渲染布局区域并协调导航、侧栏与可选主题作用域。
  @author SGJ
-->
<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { computed, inject, onActivated, onDeactivated, provide, ref, watch } from 'vue'

import { themeScopeKey, themeTokensKey } from '@/core/theme/scope'

import { lengthCss } from './config'
import { resolveLayout } from './config/modes'
import LayoutNavigation from './LayoutNavigation.vue'
import LayoutBrand from './navigation/LayoutBrand.vue'
import LayoutMenu from './navigation/LayoutMenu.vue'
import MenuIcon from './navigation/MenuIcon.vue'
import { firstLeaf, trail } from './navigation/menus'
import { type LayoutTheme, modeTheme } from './project'
import LayoutBackground from './styles/LayoutBackground.vue'
import { layoutStyleKey } from './styles/menu'
import { resolveStyle, styleVariables } from './styles/resolve'

import type { LayoutConfig, LayoutMenuItem } from './types'
defineOptions({ name: 'JsjLayout' })
/** 布局外观和外部导航状态。 */
const props = withDefaults(
  defineProps<{
    /** 当前布局模式及区域覆盖项。 */
    config?: LayoutConfig
    /** 可选主题作用域，false 跟随全局。 */
    theme?: LayoutTheme
    /** 按显示顺序组织的菜单树。 */
    menus?: LayoutMenuItem[]
    /** 用于定位选中菜单及其祖先的键。 */
    activeKey?: string
    /** 临时隐藏导航等区域以扩大内容区。 */
    maximized?: boolean
  }>(),
  { theme: undefined, config: undefined, menus: undefined, activeKey: undefined },
)
/** 向上层报告菜单选择。 */
const emit = defineEmits<{
  /** 携带选中的菜单键，由接入方负责跳转。 */
  select: [key: string]
}>()
/** 叠加模式默认值后的布局配置。 */
const c = computed(() => resolveLayout(props.config))
/** 外观仅作用于本布局实例，工业模式不生成普通样式。 */
const tokens = inject(themeTokensKey, undefined)
const appearance = computed(() => resolveStyle(c.value, tokens?.value))
provide(layoutStyleKey, appearance)
const variables = computed(() => styleVariables(appearance.value))
/** 应用可选的主题作用域入口，独立使用时允许缺省。 */
const enterScope = inject(themeScopeKey, undefined)
if (enterScope) {
  /** 被 KeepAlive 暂存时释放独立主题，重新激活后恢复。 */
  const visible = ref(true)
  onActivated(() => (visible.value = true))
  onDeactivated(() => (visible.value = false))
  const theme = computed(() => props.theme ?? modeTheme(c.value.mode ?? 'sidebar'))
  watch(
    [() => (visible.value ? c.value.mode : undefined), () => JSON.stringify(theme.value)],
    ([mode], _, onCleanup) => {
      const defaults = theme.value
      if (mode && defaults) onCleanup(enterScope(`layout:${mode}`, defaults))
    },
    { immediate: true },
  )
}

/** 未提供菜单时按空树渲染。 */
const menus = computed(() => props.menus ?? [])
/** 从顶层到当前菜单的完整路径。 */
const path = computed(() => trail(menus.value, props.activeKey))
/** 仅在侧边或混合模式且未禁用时渲染侧栏。 */
const mixed = computed(() => c.value.mode === 'mixed')
const hasSide = computed(
  () => c.value.sidebar?.enabled !== false && (mixed.value || c.value.mode === 'sidebar'),
)
/** 两个导航区同时存在时才拆分层级，隐藏其一后保留完整菜单树。 */
const split = computed(() => mixed.value && hasSide.value && c.value.header?.enabled !== false)
/** 拆分时为一级入口找到实际目标，无可用叶子的目录显示为禁用。 */
const destinations = computed(() => new Map(menus.value.map((m) => [m.key, firstLeaf(m)?.key])))
const top = computed(() =>
  split.value
    ? menus.value.map(({ key, title, icon }) => ({
        key,
        title,
        icon,
        disabled: destinations.value.get(key) === undefined,
      }))
    : menus.value,
)
/** 隐藏顶部导航时侧边栏接管所有层级。 */
const side = computed(() => {
  if (!split.value) return menus.value
  const root = path.value[0]
  if (root?.disabled) return [root]
  return root?.children?.length ? root.children : root ? [root] : []
})
/** 窄屏时侧栏改为抽屉。 */
const isSmall = useMediaQuery('(max-width: 760px)')
/** 遵循系统减少动态效果的偏好。 */
const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
/** 页面切换动画的目标容器。 */
const content = ref<HTMLElement>()
watch(
  () => props.activeKey,
  () => {
    const motion = appearance.value?.transition
    if (!reducedMotion.value && motion?.duration && motion.page !== 'none') {
      content.value?.animate(
        [
          { opacity: 0.45, transform: motion.page === 'fade-slide' ? 'translateX(-10px)' : 'none' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: motion.duration, easing: 'ease-out' },
      )
    }
  },
  { flush: 'post' },
)
/** 分别记录移动端抽屉和桌面端折叠状态。 */
const drawer = ref(false),
  folded = ref(false)
/** 窄屏打开后直接进入菜单，关闭后回到触发按钮。 */
const rail = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
/** 不支持 inert 的内核中，避免 Tab 键把焦点移到遮罩下方的内容。 */
function focusRail() {
  if (!drawer.value) return
  const menu = rail.value
  if (!menu) return
  const target =
    menu.querySelector<HTMLElement>('button[aria-current="page"]:enabled') ??
    menu.querySelector<HTMLElement>('button:enabled, a[href]') ??
    menu
  target.focus()
}
watch([isSmall, hasSide, () => c.value.mode, () => props.maximized, () => props.activeKey], () => {
  drawer.value = false
})
watch(
  drawer,
  (open) => {
    if (open) focusRail()
    else trigger.value?.focus({ preventScroll: true })
  },
  { flush: 'post' },
)
/** 侧栏是否固定展开行为。 */
const pinned = ref(true)
/** 窄屏切换抽屉，桌面端固定侧栏并切换折叠。 */
function toggleSide() {
  if (isSmall.value) {
    drawer.value = !drawer.value
    return
  }
  pinned.value = true
  folded.value = !folded.value
}
watch(
  () => c.value.sidebar?.collapsed,
  (v) => {
    folded.value = !!v
  },
  { immediate: true },
)
/** 仅桌面端允许折叠为图标栏。 */
const collapsed = computed(() => !isSmall.value && folded.value)
/** 折叠栏可继承展开背景、隐藏装饰，或使用单独的背景。 */
const railPaint = computed(() => {
  const side = appearance.value?.sidebar
  if (!side || !collapsed.value || side.collapsedMode === 'inherit') return side?.background
  return side.collapsedMode === 'custom' ? side.collapsedBackground : 'surface'
})
/** 决定标题是否随侧栏一起显示。 */
const sideBrand = computed(
  () =>
    hasSide.value &&
    (c.value.header?.enabled === false ||
      c.value.brand?.position === 'sidebar' ||
      (c.value.mode === 'sidebar' && c.value.brand?.position === undefined)),
)
/** 通栏标题沿用侧栏标志。自定义导航序列仍由业务控制标题位置。 */
const fullBrand = computed(
  () =>
    hasSide.value &&
    !sideBrand.value &&
    c.value.header?.placement === 'full' &&
    (!mixed.value || !c.value.navigation?.items),
)
/** 按折叠状态选择侧栏宽度。 */
const sideWidth = computed(() =>
  lengthCss(collapsed.value ? c.value.sidebar?.collapsedWidth : c.value.sidebar?.width),
)
/** 顶栏和侧栏标题区共用的高度。 */
const headerHeight = computed(() => lengthCss(c.value.header?.height))
/** 窄屏工业导航需要同时容纳一行标题与一行按钮。自定义编排仍按原高度显示。 */
const stackedHeight = computed(() => {
  const { mode, brand, menu, navigation } = c.value
  if (
    mode !== 'industrial' ||
    brand?.enabled === false ||
    brand?.position !== 'center' ||
    navigation?.items
  )
    return undefined
  return lengthCss((menu?.item?.height ?? 40) + Math.ceil((brand.text?.fontSize ?? 18) * 1.5) + 8)
})
/** 关闭窄屏抽屉并上报菜单选择。 */
function choose(key: string) {
  drawer.value = false
  emit('select', key)
}
/** 混合导航通过一级入口跳转，完整导航由菜单组件提供叶子键。 */
function chooseTop(key: string) {
  const target = split.value ? destinations.value.get(key) : key
  if (target !== undefined) choose(target)
}
</script>
<template>
  <div
    class="jsj-layout"
    :style="variables"
    :data-layout-mode="c.mode"
    :data-full="hasSide && c.header?.placement === 'full'"
    :data-rail-border="appearance?.sidebar.border && appearance.sidebar.borderSide"
    :data-style="appearance?.preset"
    :data-menu-motion="appearance?.transition.menu"
    :data-tab-style="appearance?.tabs.style"
    :data-tab-close="appearance?.tabs.showClose"
    :data-tab-icons="appearance?.tabs.showIcon"
    :class="{ 'jsj-standard': c.mode !== 'industrial', 'jsj-maximized': maximized }"
    @keydown.esc="drawer = false"
  >
    <LayoutBackground
      :paint="appearance?.layout.background"
      :background="c.background"
    />
    <button
      v-if="hasSide && isSmall && drawer"
      type="button"
      class="jsj-mask"
      aria-label="关闭菜单"
      @click="drawer = false"
    />
    <aside
      v-if="hasSide && (!isSmall || drawer)"
      ref="rail"
      :tabindex="isSmall ? -1 : undefined"
      :aria-label="isSmall ? '导航菜单' : undefined"
      :class="{ 'jsj-drawer': isSmall }"
      :data-collapsed="collapsed"
      :data-fold-paint="appearance?.sidebar.collapsedMode"
      :style="{ width: sideWidth }"
      @mouseenter="!pinned && (folded = false)"
      @mouseleave="!pinned && (folded = true)"
      @focusin="!pinned && (folded = false)"
    >
      <LayoutBackground
        :paint="railPaint"
        :background="c.sidebar?.background"
      />
      <div
        v-if="sideBrand && c.brand"
        :style="{ height: headerHeight }"
      >
        <LayoutBrand
          :brand="c.brand"
          :collapsed="collapsed"
        >
          <template
            v-if="$slots['sidebar-logo']"
            #logo
          >
            <slot name="sidebar-logo" />
          </template>
        </LayoutBrand>
      </div>
      <div class="jsj-list">
        <slot
          name="sidebar"
          :menus="side"
        >
          <LayoutMenu
            :menus="side"
            :active-key="activeKey"
            :depth="split && path[0]?.children?.length && !path[0].disabled ? 2 : 1"
            :menu="c.menu"
            :collapsed="collapsed"
            @select="choose"
          >
            <template
              v-if="$slots.icon"
              #icon="scope"
            >
              <slot
                name="icon"
                v-bind="scope"
              />
            </template>
          </LayoutMenu>
        </slot>
      </div>
      <div
        v-if="!isSmall"
        class="jsj-rail-controls"
      >
        <button
          type="button"
          :title="collapsed ? '展开侧栏' : '收起侧栏'"
          :aria-label="collapsed ? '展开侧栏' : '收起侧栏'"
          @click="toggleSide"
        >
          <svg
            viewBox="0 0 20 20"
            :style="{ transform: collapsed ? 'rotate(180deg)' : undefined }"
          >
            <path d="m10 5-5 5 5 5m6-10-5 5 5 5" />
          </svg>
        </button>
        <button
          v-if="!collapsed"
          type="button"
          :aria-pressed="pinned"
          :title="pinned ? '取消固定侧栏' : '固定侧栏'"
          :aria-label="pinned ? '取消固定侧栏' : '固定侧栏'"
          @click="pinned = !pinned"
        >
          <svg viewBox="0 0 24 24">
            <path d="M7 3h10l-1 9 3 3H5l3-3-1-9ZM12 15v7" />
            <path
              v-if="!pinned"
              d="M3 3l18 18"
            />
          </svg>
        </button>
      </div>
    </aside>
    <header
      v-if="c.header?.enabled !== false || (hasSide && isSmall)"
      :inert="drawer"
      :style="{
        height: headerHeight,
        '--stacked-height': stackedHeight,
        '--crumb-color':
          appearance && appearance.header.color !== 'foreground' ? 'currentColor' : undefined,
      }"
      @focusin="focusRail"
    >
      <LayoutBackground
        :paint="appearance?.header.background"
        :background="c.header?.background"
      />
      <slot name="header">
        <LayoutBrand
          v-if="fullBrand && c.brand"
          class="full-brand"
          :brand="c.brand"
        >
          <template
            v-if="$slots['sidebar-logo']"
            #logo
          >
            <slot name="sidebar-logo" />
          </template>
        </LayoutBrand>
        <button
          v-if="hasSide"
          ref="trigger"
          type="button"
          class="jsj-toggle"
          aria-label="切换菜单"
          :aria-expanded="isSmall ? drawer : !collapsed"
          @click="toggleSide"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 20 20"
            stroke="currentColor"
            fill="none"
            stroke-width="1.5"
          >
            <path
              d="M2 4h16M9 10h9M2 16h16M6 8l-3 2 3 2"
              :transform="collapsed ? 'translate(20 0) scale(-1 1)' : undefined"
              stroke-linecap="round"
            />
          </svg>
        </button>
        <template v-if="c.mode === 'sidebar'">
          <LayoutBrand
            v-if="!sideBrand && !fullBrand && c.brand"
            :brand="c.brand"
          />
          <div
            v-if="c.breadcrumb?.enabled !== false"
            class="jsj-crumb"
          >
            <slot name="breadcrumb">
              <span
                v-for="m in path"
                :key="m.key"
              >
                <slot
                  v-if="m.icon || $slots.icon"
                  name="icon"
                  :item="m"
                >
                  <MenuIcon
                    v-if="m.icon"
                    :name="m.icon"
                  />
                </slot>
                {{ m.title }}
              </span>
            </slot>
          </div>
        </template>
        <LayoutNavigation
          v-else-if="c.header?.enabled !== false"
          :menus="top"
          :active-key="split ? path[0]?.key : activeKey"
          :menu="c.menu"
          :navigation="c.navigation"
          :brand="sideBrand || fullBrand ? undefined : c.brand"
          @select="chooseTop"
        >
          <template
            v-for="(_, name) in $slots"
            #[name]="scope"
          >
            <slot
              :name="name"
              v-bind="scope ?? {}"
            />
          </template>
        </LayoutNavigation>
        <slot name="toolbar" />
      </slot>
    </header>
    <div
      class="jsj-body"
      :inert="drawer"
      @focusin="focusRail"
    >
      <div
        v-if="c.tabbar?.enabled !== false && $slots.tabs"
        class="jsj-tabs"
        :style="{ height: lengthCss(c.tabbar?.height) }"
      >
        <LayoutBackground
          :paint="appearance?.tabs.background"
          :background="c.tabbar?.background"
        />
        <slot name="tabs" />
      </div>
      <main
        ref="content"
        :style="{ padding: lengthCss(c.content?.padding) }"
      >
        <LayoutBackground
          :paint="appearance?.content.background"
          :background="c.content?.background"
        />
        <slot />
      </main>
      <footer
        v-if="c.footer?.enabled !== false && $slots.footer"
        :style="{ height: lengthCss(c.footer?.height) }"
      >
        <LayoutBackground
          :paint="appearance?.footer.background"
          :background="c.footer?.background"
        />
        <slot name="footer" />
      </footer>
    </div>
  </div>
</template>
<style scoped>
.jsj-layout {
  --line: rgb(var(--color-foreground, 30 41 59) / 0.09);
  --surface: rgb(var(--color-surface, 255 255 255));
  display: flex;
  position: relative;
  isolation: isolate;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: rgb(var(--color-background, 245 246 249));
  color: rgb(var(--color-foreground, 30 41 59));
  font-size: var(--font-size, 14px);
}
.jsj-layout:not(.jsj-standard) {
  flex-direction: column;
}
.jsj-standard {
  display: grid;
  background-color: var(--_jsj-layout-background);
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
}
.jsj-standard > header {
  grid-area: 1/2;
}
.jsj-standard > .jsj-body {
  grid-area: 2/2;
}
.jsj-standard > aside:not(.jsj-drawer) {
  grid-area: 1/1/3/2;
}
.jsj-standard[data-full='true'] > header {
  grid-column: 1 / -1;
}
.jsj-standard[data-full='true'] > aside:not(.jsj-drawer) {
  grid-row: 2;
}
.jsj-standard:not(.jsj-maximized) > aside:not(.jsj-drawer) ~ .jsj-body {
  margin: var(--_jsj-work-margin);
}
.jsj-standard > aside:not(.jsj-drawer) {
  margin: var(--_jsj-sidebar-margin);
  border-radius: var(--_jsj-sidebar-radius);
}
.jsj-body,
aside {
  min-height: 0;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
aside,
header,
.jsj-tabs,
main,
footer {
  position: relative;
  isolation: isolate;
  flex: none;
  background: var(--surface);
}
aside {
  border-right: 1px solid var(--line);
  z-index: 5;
  transition: width 0.18s;
}
.jsj-list {
  overflow: auto;
  flex: 1;
  padding: 10px 8px;
}
.jsj-body,
main,
.jsj-crumb {
  flex: 1;
  min-width: 0;
}
header {
  display: flex;
  align-items: center;
  padding: 0 16px;
  border-bottom: 1px solid var(--line);
  z-index: 3;
}
/* 背景图层绝对定位，不参与顶栏各项的间距。 */
header > :deep(:not(.jsj-paint) + *) {
  margin-inline-start: 12px;
}
.jsj-toggle {
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  cursor: pointer;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  color: inherit;
}
@media (max-width: 680px) {
  .jsj-layout[data-layout-mode='industrial'] > header {
    min-height: var(--stacked-height, 0);
    padding-left: 2px;
    padding-right: 2px;
  }
}
.jsj-toggle:hover {
  background: var(--line);
}
.jsj-crumb {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.jsj-crumb span:not(:last-child) {
  color: var(--crumb-color, rgb(var(--color-accent)));
}
.jsj-tabs {
  z-index: 2;
  border-bottom: 1px solid var(--line);
}
main {
  overflow: auto;
  background: transparent;
}
.jsj-drawer,
.jsj-mask {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
}
.jsj-standard {
  --line: rgb(var(--color-foreground, 30 41 59) / 10%);
  --jsj-tab-inset: 3px;
  --_jsj-tab-size: var(--font-size, 14px);
  --jsj-single-tab-end: 32px;
  --jsj-hover: var(--_jsj-menu-hover-background);
  --jsj-active-text: var(--_jsj-menu-active-color);
  --jsj-menu-time: calc(var(--_jsj-transition-duration) * 0.625);
}
.jsj-standard[data-menu-motion='none'] {
  --jsj-menu-time: 0ms;
}
.jsj-standard aside {
  transition: width calc(var(--jsj-menu-time) * 2) ease-out;
  background-color: var(--_jsj-sidebar-background);
  color: var(--_jsj-sidebar-color);
  border: none;
  --rail-border: var(--_jsj-sidebar-border-width) solid var(--_jsj-sidebar-border-color);
  box-shadow: var(--_jsj-sidebar-shadow);
}
.jsj-standard[data-rail-border='right'] > aside {
  border-right: var(--rail-border);
}
.jsj-standard[data-rail-border='all'] > aside {
  border: var(--rail-border);
}
.jsj-standard .jsj-tabs {
  background-color: var(--_jsj-tabs-background);
  color: var(--_jsj-tabs-color);
  border-bottom: var(--_jsj-tabs-border);
  box-shadow: var(--_jsj-tabs-shadow);
}
.jsj-standard main {
  margin: var(--_jsj-content-inset);
  background-color: var(--_jsj-content-background);
  border-radius: var(--_jsj-content-radius);
  box-shadow: var(--_jsj-content-shadow);
}
.jsj-standard footer {
  background-color: var(--_jsj-footer-background);
  color: var(--_jsj-footer-color);
  border-top: var(--_jsj-footer-border);
  box-shadow: var(--_jsj-footer-shadow);
}
.jsj-standard aside[data-collapsed='true'][data-fold-paint='custom'] {
  background-color: var(--_jsj-sidebar-collapsed-background);
}
.jsj-standard aside[data-collapsed='true'][data-fold-paint='plain'] {
  background-color: var(--surface);
}
.jsj-standard aside[data-collapsed='true'] .jsj-list {
  padding-left: var(--_jsj-sidebar-collapsed-padding);
  padding-right: var(--_jsj-sidebar-collapsed-padding);
  padding-inline: min(var(--_jsj-sidebar-collapsed-padding), 20%);
}
.jsj-standard aside[data-collapsed='false'] :deep(.jsj-brand) {
  justify-content: flex-start;
  padding: 0 12px;
  --brand-gap: 8px;
  font-weight: 600;
  overflow: hidden;
}
.jsj-standard .jsj-list {
  padding: var(--_jsj-list-padding);
  scrollbar-width: thin;
}
.jsj-rail-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  min-height: 40px;
}
aside[data-collapsed='true'] .jsj-rail-controls {
  justify-content: center;
}
.jsj-rail-controls button {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  background: var(--jsj-hover);
  border-radius: 5px;
  color: rgb(var(--color-secondary));
  transition: color 0.15s;
}
.jsj-rail-controls button:hover {
  color: var(--jsj-active-text);
}
.jsj-rail-controls svg {
  width: 14px;
  height: 14px;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
}
.jsj-standard header {
  background-color: var(--_jsj-header-background);
  color: var(--_jsj-header-color);
  border-bottom: var(--_jsj-header-border);
  box-shadow: var(--_jsj-header-shadow);
  padding: 0 12px 0 8px;
}
.full-brand {
  padding: 0 8px;
  max-width: 45%;
  flex-shrink: 0;
}
@media (max-width: 540px) {
  .full-brand {
    font-size: 15px;
    padding: 0 2px;
    --brand-gap: 6px;
  }
}
.jsj-standard .jsj-toggle {
  width: 32px;
  height: 32px;
  transition: background-color 0.15s;
}
.jsj-crumb span {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}
.jsj-crumb :deep(svg) {
  margin-inline-end: 4px;
  width: 16px;
  height: 16px;
}
.jsj-crumb span + span:before {
  content: '';
  width: 5px;
  height: 5px;
  transform: rotate(-45deg);
  border-right: 1px solid;
  border-bottom: 1px solid;
  opacity: 0.65;
  margin: 0 14px 0 11px;
}
.jsj-maximized > aside,
.jsj-maximized > header,
.jsj-maximized > .jsj-body > footer,
.jsj-maximized > .jsj-mask {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  .jsj-layout aside {
    transition: none;
  }
}
.jsj-drawer {
  max-width: 90%;
  z-index: 6;
}
.jsj-mask {
  width: 100%;
  background: #0005;
  z-index: 4;
}
</style>
