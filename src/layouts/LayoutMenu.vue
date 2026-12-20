<script setup lang="ts">
import { onClickOutside, useEventListener } from '@vueuse/core'
import { computed, inject, nextTick, type Ref, ref, watch } from 'vue'

import { lengthCss, mergeLayoutConfig } from './config'
import LayoutBackground from './LayoutBackground.vue'
import MenuIcon from './MenuIcon.vue'
import { trail } from './navigation'

import type { ItemStyle, LayoutConfig, LayoutMenuItem } from './types'
const props = defineProps<{
  menus: LayoutMenuItem[]
  activeKey?: string
  horizontal?: boolean
  collapsed?: boolean
  mirror?: boolean
  level?: number
  menu?: LayoutConfig['menu']
}>()
const emit = defineEmits<{ select: [key: string] }>()
defineSlots<{ icon?: (props: { item: LayoutMenuItem }) => unknown }>()
const industrial = inject<Ref<boolean> | undefined>('jsj-layout-images', undefined)
const root = ref<HTMLElement>(),
  popup = ref<HTMLElement>(),
  trigger = ref<HTMLElement>()
const opened = ref<string[]>([]),
  hover = ref(''),
  focus = ref('')
const floating = computed(() => props.horizontal || props.collapsed)
const current = computed(() => trail(props.menus, props.activeKey)[0]?.key)
const coords = ref({ left: '0px', top: '0px' })
function close() {
  if (floating.value) opened.value = []
}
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
onClickOutside(root, close)
useEventListener('resize', place)
useEventListener('scroll', place, { capture: true })
watch(
  [current, floating],
  ([key]) => {
    opened.value = !floating.value && key ? [key] : []
  },
  { immediate: true },
)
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
function choose(key: string) {
  close()
  emit('select', key)
}
function escape() {
  opened.value = []
  trigger.value?.focus()
}
const shapes = {
  rectangle: 'none',
  rounded: 'none',
  parallelogram: 'polygon(10% 0,100% 0,90% 100%,0 100%)',
  trapezoid: 'polygon(10% 0,90% 0,100% 100%,0 100%)',
}
function appearance(m: LayoutMenuItem) {
  const item: ItemStyle =
    mergeLayoutConfig(
      { menu: { item: props.menu?.item } },
      { menu: { item: props.menu?.overrides?.[m.key] } },
    ).menu?.item ?? {}
  const active = current.value === m.key
  const state = m.disabled
    ? item.disabled
    : active
      ? item.active
      : hover.value === m.key || focus.value === m.key
        ? item.hover
        : undefined
  const background = state?.background ?? item.background
  // 菱形等透明素材由图片决定轮廓。独立添加的纯色图层仍按原顺序保留。
  const imageMenu =
    props.horizontal &&
    industrial?.value &&
    (Array.isArray(background) ? background.some((layer) => layer.image) : !!background?.image)
  const shape = imageMenu ? 'rectangle' : (item.shape ?? 'rounded')
  return {
    m,
    active,
    background,
    imageMenu,
    showIcon: item.showIcon !== false || props.collapsed,
    style: {
      fontFamily: item.fontFamily,
      fontWeight: item.fontWeight,
      fontSize: lengthCss(item.fontSize),
      letterSpacing: lengthCss(item.letterSpacing),
      fontStyle: item.italic ? 'italic' : undefined,
      '--icon-size': lengthCss(item.iconSize),
      gap: lengthCss(item.contentGap),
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
      color: state?.color ?? item.color,
      opacity: state?.opacity ?? item.opacity,
      borderRadius: shape === 'rounded' ? 'var(--jsj-menu-radius,var(--radius,6px))' : '0',
      clipPath:
        shape === 'custom'
          ? item.clipPath
          : shape === 'parallelogram' && props.mirror
            ? 'polygon(0 0,90% 0,100% 100%,10% 100%)'
            : shapes[shape],
    },
  }
}
const rows = computed(() => props.menus.map(appearance))
</script>
<template>
  <div
    ref="root"
    class="jsj-menu"
    :class="{ 'jsj-row': horizontal, 'jsj-plain': industrial === false }"
    :style="{ '--jsj-indent': (props.level ?? 0) * 24 + 'px' }"
    @keydown.esc="escape"
  >
    <div
      v-for="{ m, active, background, style, imageMenu, showIcon } in rows"
      :key="m.key"
    >
      <button
        type="button"
        :disabled="m.disabled"
        :style="style"
        :title="m.title"
        :class="{ 'jsj-current': active, 'jsj-mini': collapsed, 'jsj-image-menu': imageMenu }"
        :aria-expanded="m.children?.length ? opened.includes(m.key) : undefined"
        :aria-current="m.key === activeKey ? 'page' : undefined"
        @mouseenter="hover = m.key"
        @mouseleave="hover = ''"
        @focus="focus = m.key"
        @blur="focus = ''"
        @click="select(m, $event)"
      >
        <LayoutBackground
          :background="background"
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
          v-if="m.children?.length && opened.includes(m.key)"
          :ref="
            (el) => {
              if (el) popup = el as HTMLElement
            }
          "
          :class="floating ? 'jsj-flyout' : 'jsj-nested'"
          :style="floating ? coords : undefined"
        >
          <LayoutMenu
            :menus="m.children"
            :level="floating ? 0 : (level ?? 0) + 1"
            :active-key="activeKey"
            :menu="horizontal ? undefined : menu"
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
  gap: 4px;
  min-width: 0;
}
.jsj-row {
  flex-direction: row;
  align-items: center;
  gap: var(--jsj-gap, 6px);
  justify-content: var(--jsj-align, flex-start);
  flex: 1 0 auto;
}
.jsj-row > div + div {
  margin-inline-start: var(--jsj-overlap, 0px);
}
.jsj-row > div {
  flex: none;
}
.jsj-row > div > button > svg {
  margin-left: 0;
}
button {
  overflow: hidden;
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: background 0.16s;
  white-space: nowrap;
}
.jsj-label {
  overflow: hidden;
  text-overflow: ellipsis;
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
button.jsj-image-menu:not(.jsj-current):enabled:is(:hover, :focus-visible) :deep(.jsj-menu-art) {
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
.jsj-plain {
  gap: 2px;
}
.jsj-plain.jsj-row {
  --jsj-menu-radius: 6px;
  gap: var(--jsj-gap, 2px);
}
.jsj-plain > div > button {
  color: rgb(var(--color-foreground, 30 41 59) / 80%);
  gap: 8px;
  padding: 0 12px 0 calc(8px + var(--jsj-indent));
  font-size: 14px;
  transition:
    color 0.15s,
    background-color 0.15s,
    padding 0.15s;
}
.jsj-plain > div > button.jsj-mini {
  padding: 0;
}
.jsj-plain.jsj-row > div > button {
  padding: 0 10px;
}
.jsj-plain .jsj-nested {
  padding: 2px 0 0;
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
.jsj-plain button:not(:disabled):hover .jsj-glyph {
  transform: scale(1.2);
}
.jsj-plain button > svg {
  transition: transform 0.25s ease;
}
.jsj-plain button:not(:disabled):hover {
  background: var(--jsj-hover);
  color: var(--jsj-active-text);
}
.jsj-plain button.jsj-current {
  background: var(--jsj-active);
  color: var(--jsj-active-text);
}
.jsj-plain:not(.jsj-row) > div > button.jsj-current[aria-expanded]:not(.jsj-mini):not(:hover) {
  background: transparent;
}
.jsj-plain > div > button.jsj-current:not([aria-expanded]) {
  background: var(--jsj-active);
}
.jsj-plain button:focus-visible {
  outline-offset: -2px;
}
.unfold-enter-active,
.unfold-leave-active {
  transition:
    grid-template-rows 0.25s ease,
    opacity 0.2s;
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
    transform 0.15s ease,
    opacity 0.15s;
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
