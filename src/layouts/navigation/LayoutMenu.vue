<!--
  递归渲染菜单树，处理浮动子菜单和交互状态。
  @author SGJ
-->
<script setup lang="ts">
import { onClickOutside, useEventListener } from '@vueuse/core'
import { computed, inject, nextTick, ref, watch } from 'vue'

import { colorCss } from '@/core/theme/colorReference'

import { lengthCss } from '../config'
import LayoutBackground from '../styles/LayoutBackground.vue'
import { itemStyle, layoutStyleKey, menuPreviewKey } from '../styles/menu'
import { hasImage } from '../styles/paint'
import { cssVariables } from '../styles/resolve'
import MenuIcon from './MenuIcon.vue'
import { trail } from './menus'

import type { LayoutConfig, LayoutMenuItem } from '../types'
/** 当前层级的菜单数据与渲染选项。 */
const props = defineProps<{
  /** 本级待渲染的菜单项。 */
  menus: LayoutMenuItem[]
  /** 当前叶子菜单键，用于高亮完整路径。 */
  activeKey?: string
  /** 横向排列并使用浮动子菜单。 */
  horizontal?: boolean
  /** 侧栏是否收起到图标宽度。 */
  collapsed?: boolean
  /** 是否水平镜像菜单背景。 */
  mirror?: boolean
  /** 递归深度，用于计算嵌套缩进。 */
  level?: number
  /** 实际业务层级，独立于弹层的视觉缩进。 */
  depth?: number
  /** 弹层与侧栏可独立配色。 */
  flyout?: boolean
  /** 通用菜单外观与逐项覆盖。 */
  menu?: LayoutConfig['menu']
}>()
/** 向上一层转发叶子菜单选择。 */
const emit = defineEmits<{
  /** 选中叶子的唯一键。 */
  select: [key: string]
}>()
defineSlots<{
  /** 替换默认菜单图标的插槽。 */
  icon?: (props: {
    /** 图标所属的菜单数据。 */
    item: LayoutMenuItem
  }) => unknown
}>()
const layout = inject(layoutStyleKey, undefined)
const preview = inject(menuPreviewKey, undefined)
/** 仅在启用编辑器的宿主下为拾取和预览提供菜单键。 */
const previewEnabled = !!preview
const industrial = computed(() => (layout ? !layout.value : undefined))
const area = computed(() =>
  props.flyout ? 'popupMenu' : props.horizontal ? 'topMenu' : 'sideMenu',
)
const skin = computed(() => layout?.value?.[area.value])
const variables = computed(() => (skin.value ? cssVariables({ menu: skin.value }) : undefined))
/** 菜单根节点、浮层和触发按钮，用于定位与焦点恢复。 */
const root = ref<HTMLElement>(),
  popup = ref<HTMLElement>(),
  trigger = ref<HTMLElement>()
/** 展开项集合以及悬停和键盘聚焦的菜单键。 */
const opened = ref<string[]>([]),
  hover = ref(''),
  focus = ref('')
/** 横向或折叠菜单使用浮层展示子项。 */
const floating = computed(() => props.horizontal || props.collapsed)
/** 当前路径在本层对应的菜单键。 */
const current = computed(() => trail(props.menus, props.activeKey)[0]?.key)
/** 子菜单相对视口的定位坐标。 */
const coords = ref({ left: '0px', top: '0px' })
/** 只收起浮动菜单，保留内嵌分支的展开状态。 */
function close() {
  if (floating.value) opened.value = []
}
/** 依据触发按钮位置计算浮层坐标并限制在视口内。 */
function place() {
  if (!floating.value || !opened.value.length) return
  const r = trigger.value?.getBoundingClientRect(),
    el = popup.value
  if (!r || !el) return
  coords.value = {
    left: `${Math.max(0, Math.min(window.innerWidth - el.offsetWidth, props.horizontal ? r.left : r.right))}px`,
    top: `${Math.max(0, Math.min(window.innerHeight - el.offsetHeight, props.horizontal ? r.bottom : r.top))}px`,
  }
}
/** 只有已打开的浮层需要监听全局事件，避免每级菜单都响应页面滚动。 */
watch(
  () => floating.value && opened.value.length > 0,
  (visible, _, cleanup) => {
    if (!visible) return
    const outside = onClickOutside(root, close)
    const resize = useEventListener('resize', place)
    const scroll = useEventListener('scroll', place, { capture: true })
    cleanup(() => {
      outside()
      resize()
      scroll()
    })
  },
)
watch(
  [current, floating],
  ([key]) => {
    opened.value = !floating.value && key ? [key] : []
  },
  { immediate: true },
)
/** 选择叶子或切换分支的展开状态。 */
function select(m: LayoutMenuItem, event: Event) {
  if (!m.children?.length) {
    choose(m.key)
    return
  }
  trigger.value = event.currentTarget as HTMLElement
  opened.value = opened.value.includes(m.key)
    ? opened.value.filter((k) => k !== m.key)
    : [...(floating.value ? [] : opened.value), m.key]
  void nextTick(place)
}
/** 收起浮层并转发所选菜单键。 */
function choose(key: string) {
  close()
  emit('select', key)
}
/** 关闭展开项并把焦点送回触发按钮。 */
function escape(event: KeyboardEvent) {
  if (!floating.value || !opened.value.length) return
  event.stopPropagation()
  close()
  trigger.value?.focus()
}
/** 内置菜单轮廓对应的 CSS 裁剪路径。 */
const shapes = {
  rectangle: 'none',
  rounded: 'none',
  parallelogram: 'polygon(10% 0,100% 0,90% 100%,0 100%)',
  trapezoid: 'polygon(10% 0,90% 0,100% 100%,0 100%)',
}
/** 合并通用与逐项样式，按禁用、选中、悬停顺序决定外观。 */
function appearance(m: LayoutMenuItem) {
  const item = itemStyle(props.menu, props.depth ?? 1, m.key, !!props.flyout, skin.value)
  const active = current.value === m.key
  const simulated =
    skin.value && preview?.value?.area === area.value && preview.value.key === m.key
      ? preview.value.state
      : undefined
  const status =
    simulated ??
    (m.disabled
      ? 'disabled'
      : active
        ? 'active'
        : hover.value === m.key || focus.value === m.key
          ? 'hover'
          : 'normal')
  const state = status === 'normal' ? undefined : item[status]
  const background = state?.background ?? item.background
  const paint = background ?? skin.value?.[status].background
  const iconColor = state?.iconColor ?? item.iconColor
  const color = state?.color ?? item.color
  const prefix = `var(--_jsj-menu-${status}-`
  // 菱形等透明素材由图片决定轮廓。独立添加的纯色图层仍按原顺序保留。
  const imageMenu = !!(skin.value || (props.horizontal && industrial.value)) && hasImage(paint)
  const shape = imageMenu ? 'rectangle' : (item.shape ?? 'rounded')
  return {
    m,
    active,
    background,
    paint,
    imageMenu,
    status,
    showIcon: item.showIcon !== false || props.collapsed,
    style: {
      backgroundColor: skin.value && typeof paint === 'object' ? 'transparent' : undefined,
      fontFamily: item.fontFamily,
      fontWeight: item.fontWeight,
      fontSize: lengthCss(item.fontSize),
      letterSpacing: lengthCss(item.letterSpacing),
      fontStyle: item.italic ? 'italic' : undefined,
      '--icon-size': lengthCss(item.iconSize),
      '--item-gap': lengthCss(item.contentGap),
      justifyContent: props.collapsed ? undefined : item.align,
      paddingLeft:
        props.collapsed || item.paddingLeft === undefined
          ? undefined
          : `calc(${item.paddingLeft}px + var(--jsj-indent, 0px))`,
      paddingRight: props.collapsed ? undefined : lengthCss(item.paddingRight),
      paddingTop: lengthCss(item.paddingTop),
      paddingBottom: lengthCss(item.paddingBottom),
      width: props.horizontal ? lengthCss(item.width) : '100%',
      height: lengthCss(item.height ?? 40),
      color: color && layout?.value ? (colorCss(color) ?? color) : color,
      '--item-icon': iconColor
        ? colorCss(iconColor)
        : skin.value
          ? `${prefix}icon-color)`
          : undefined,
      '--item-shadow': skin.value ? `${prefix}shadow)` : undefined,
      '--item-border':
        skin.value && skin.value[status].border
          ? `inset 0 0 0 1px ${prefix}border-color)`
          : 'inset 0 0 transparent',
      opacity: state?.opacity ?? item.opacity,
      borderRadius:
        shape !== 'rounded'
          ? '0'
          : industrial?.value === false
            ? undefined
            : 'var(--jsj-menu-radius,var(--radius,6px))',
      clipPath:
        shape === 'custom'
          ? item.clipPath
          : shape === 'parallelogram' && props.mirror
            ? 'polygon(0 0,90% 0,100% 100%,10% 100%)'
            : shapes[shape],
    },
  }
}
/** 旧内核不识别 :focus-visible，鼠标悬停由独立的 hover 状态负责。 */
function focusMenu(event: FocusEvent, key: string) {
  const visible = CSS.supports('selector(:focus-visible)')
    ? (event.currentTarget as HTMLElement).matches(':focus-visible')
    : hover.value !== key
  focus.value = visible ? key : ''
}
/** 为本层各项生成渲染数据。 */
const rows = computed(() => props.menus.map(appearance))
</script>
<template>
  <div
    ref="root"
    class="jsj-menu"
    :class="{ 'jsj-row': horizontal, 'jsj-plain': industrial === false }"
    :data-menu-area="skin && area"
    :data-indicator="skin?.active.indicator"
    :style="{ ...variables, '--jsj-indent': (props.level ?? 0) * 24 + 'px' }"
    @keydown.esc="escape"
  >
    <div
      v-for="{ m, active, background, paint, style, imageMenu, status, showIcon } in rows"
      :key="m.key"
    >
      <button
        type="button"
        :disabled="m.disabled"
        :data-state="skin && status"
        :data-menu-key="skin && previewEnabled ? m.key : undefined"
        :style="style"
        :title="m.title"
        :class="{ 'jsj-current': active, 'jsj-mini': collapsed, 'jsj-image-menu': imageMenu }"
        :aria-expanded="m.children?.length ? !m.disabled && opened.includes(m.key) : undefined"
        :aria-current="m.key === activeKey ? 'page' : undefined"
        @mouseenter="hover = m.key"
        @mouseleave="hover = ''"
        @focus="focusMenu($event, m.key)"
        @blur="focus = ''"
        @click="select(m, $event)"
      >
        <LayoutBackground
          :background="background"
          :paint="skin ? paint : undefined"
          :mirror="mirror"
          :transparent-image="imageMenu"
        />
        <span
          v-if="showIcon"
          class="jsj-glyph"
        >
          <slot
            name="icon"
            :item="m"
          >
            <MenuIcon
              v-if="m.icon"
              :name="m.icon"
            />
            <span v-else-if="collapsed">{{ m.title.slice(0, 1) }}</span>
          </slot>
        </span>
        <span
          v-if="!collapsed"
          class="jsj-label"
        >
          {{ m.title }}
        </span>
        <svg
          v-if="m.children?.length && !collapsed"
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          :style="{ transform: opened.includes(m.key) ? 'rotate(180deg)' : undefined }"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      <Transition :name="floating ? 'fly' : 'unfold'">
        <div
          v-if="m.children?.length && !m.disabled && opened.includes(m.key)"
          :ref="
            (el) => {
              if (el) popup = el as HTMLElement
            }
          "
          :class="floating ? 'jsj-flyout' : 'jsj-nested'"
          :style="floating ? coords : undefined"
        >
          <LayoutBackground
            v-if="floating && layout"
            :paint="layout.popup.background"
          />
          <LayoutMenu
            :menus="m.children"
            :level="floating ? 0 : (level ?? 0) + 1"
            :active-key="activeKey"
            :flyout="floating || flyout"
            :depth="(depth ?? 1) + 1"
            :menu="horizontal && !skin ? undefined : menu"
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
        </div>
      </Transition>
    </div>
  </div>
</template>
<style scoped>
.jsj-menu {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.jsj-menu:not(.jsj-row) > div + div {
  margin-top: var(--_jsj-menu-gap, 4px);
}
.jsj-row {
  flex-direction: row;
  align-items: center;
  justify-content: var(--jsj-align, flex-start);
  flex: 1 0 auto;
}
.jsj-row > div + div {
  margin-inline-start: calc(var(--_jsj-menu-gap, var(--jsj-gap, 6px)) + var(--jsj-overlap, 0px));
}
.jsj-row > div {
  flex: none;
}
.jsj-row > div > button > svg {
  margin-left: var(--item-gap, 10px);
}
button {
  overflow: hidden;
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  padding: 0 14px;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: background 0.16s;
  white-space: nowrap;
}
.jsj-glyph:not(:empty) + .jsj-label {
  margin-inline-start: var(--item-gap, 10px);
}
.jsj-label {
  overflow: hidden;
  text-overflow: ellipsis;
}
.jsj-menu:not(.jsj-row) > div > button[aria-expanded] .jsj-label {
  margin-inline-end: var(--item-gap, 10px);
}
.jsj-row > div > button,
.jsj-mini {
  justify-content: center;
}
button:hover {
  background: rgb(var(--color-hover, 241 245 249));
}
button.jsj-current {
  background: rgb(var(--color-primary, 59 110 245) / 0.11);
  color: rgb(var(--color-primary, 59 110 245));
}
button.jsj-image-menu {
  background: transparent;
  transition: none;
}
button.jsj-image-menu:not(.jsj-current):enabled:hover :deep(.jsj-menu-art) {
  filter: brightness(1.28);
}
button.jsj-image-menu:not(.jsj-current):enabled:focus-visible :deep(.jsj-menu-art) {
  filter: brightness(1.28);
}
button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
button > svg {
  margin-left: auto;
  flex-shrink: 0;
}
.jsj-nested {
  padding: 4px 0 0 18px;
}
.jsj-flyout {
  position: fixed;
  z-index: 100;
  min-width: 180px;
  min-width: min(180px, 100vw);
  max-width: 100vw;
  max-height: 80vh;
  overflow: auto;
  border-radius: 8px;
  padding: 6px;
  background: rgb(var(--color-surface, 255 255 255));
  color: rgb(var(--color-foreground, 31 41 55));
  box-shadow: 0 6px 24px #10182726;
}
.jsj-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.jsj-glyph:empty {
  display: none;
}
.jsj-plain .jsj-flyout {
  isolation: isolate;
  color: var(--_jsj-popup-color);
  background-color: var(--_jsj-popup-background);
  border: var(--_jsj-popup-border);
  border-radius: var(--_jsj-popup-radius);
  box-shadow: var(--_jsj-popup-shadow);
}
.jsj-plain .jsj-glyph {
  color: var(--item-icon);
}
.jsj-plain > div > button {
  box-shadow:
    var(--item-indicator, inset 0 0 transparent), var(--item-border),
    var(--item-shadow, 0 0 transparent);
  color: var(--_jsj-menu-normal-color);
  background-color: var(--_jsj-menu-normal-background);
  opacity: var(--_jsj-menu-normal-opacity);
  border-radius: var(--_jsj-menu-radius);
  font-family: var(--_jsj-menu-font-family);
  font-weight: var(--_jsj-menu-font-weight);
  font-style: var(--_jsj-menu-italic);
  letter-spacing: var(--_jsj-menu-letter-spacing);
  --item-gap: 8px;
  padding: 0 12px 0 calc(8px + var(--jsj-indent));
  font-size: var(--_jsj-menu-font-size);
  transition:
    color var(--jsj-menu-time),
    background-color var(--jsj-menu-time),
    padding var(--jsj-menu-time);
}
.jsj-plain > div > button.jsj-mini {
  padding: 0;
}
.jsj-plain.jsj-row > div > button {
  padding: 0 10px;
}
.jsj-plain .jsj-nested {
  padding: var(--_jsj-menu-gap) 0 0;
  display: grid;
  grid-template-rows: 1fr;
}
.jsj-glyph {
  font-size: var(--icon-size, 16px);
  width: var(--icon-size, 16px);
  height: var(--icon-size, 16px);
  transition: transform 0.25s;
}
.jsj-glyph :deep(svg) {
  width: 100%;
  height: 100%;
}
.jsj-plain .jsj-glyph,
.jsj-plain button > svg {
  transition: transform calc(var(--jsj-menu-time) * 1.67) ease;
}
.jsj-plain button[data-state='hover'] .jsj-glyph {
  transform: scale(1.2);
}
.jsj-plain button[data-state='hover'] {
  background-color: var(--_jsj-menu-hover-background);
  color: var(--_jsj-menu-hover-color);
  opacity: var(--_jsj-menu-hover-opacity);
}
.jsj-plain button[data-state='active'] {
  background-color: var(--_jsj-menu-active-background);
  color: var(--_jsj-menu-active-color);
  opacity: var(--_jsj-menu-active-opacity);
}
.jsj-plain button[data-state='disabled'] {
  color: var(--_jsj-menu-disabled-color);
  background-color: var(--_jsj-menu-disabled-background);
  opacity: var(--_jsj-menu-disabled-opacity);
}
.jsj-plain[data-indicator='left'] > div > button[data-state='active']:not([aria-expanded]) {
  --item-indicator: inset 3px 0 currentColor;
}
.jsj-plain[data-indicator='bottom'] > div > button[data-state='active'] {
  --item-indicator: inset 0 -2px currentColor;
}
.jsj-plain:not(.jsj-row)
  > div
  > button[data-state='active'][aria-expanded]:not(.jsj-mini):not(:hover) {
  background: transparent;
}
.jsj-plain button:focus {
  outline-offset: -2px;
}
.unfold-enter-active,
.unfold-leave-active {
  transition:
    grid-template-rows calc(var(--jsj-menu-time, 150ms) * 1.67) ease,
    opacity calc(var(--jsj-menu-time, 150ms) * 1.33);
  overflow: hidden;
}
.unfold-enter-active > .jsj-menu,
.unfold-leave-active > .jsj-menu {
  min-height: 0;
}
.jsj-plain .jsj-nested.unfold-enter-from,
.jsj-plain .jsj-nested.unfold-leave-to {
  grid-template-rows: 0fr;
  opacity: 0;
}
.fly-enter-active,
.fly-leave-active {
  transition:
    transform var(--jsj-menu-time, 150ms) ease,
    opacity var(--jsj-menu-time, 150ms);
  transform-origin: top;
}
.fly-enter-from,
.fly-leave-to {
  opacity: 0;
  transform: translateY(-3px) scale(0.98);
}
@media (prefers-reduced-motion: reduce) {
  .jsj-menu * {
    transition: none !important;
  }
}
</style>
