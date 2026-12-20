<script setup lang="ts">
import { onClickOutside, useEventListener } from '@vueuse/core'
import { computed, inject, nextTick, type Ref, ref, watch } from 'vue'

import { lengthCss, mergeLayoutConfig } from './config'
import LayoutBackground from './LayoutBackground.vue'
import { trail } from './navigation'

import type { ItemStyle, LayoutConfig, LayoutMenuItem } from './types'
const props = defineProps<{
  menus: LayoutMenuItem[]
  activeKey?: string
  horizontal?: boolean
  collapsed?: boolean
  mirror?: boolean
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
  const shape = item.shape ?? 'rounded'
  const background = state?.background ?? item.background
  // 菱形等透明素材由图片决定轮廓。独立添加的纯色图层仍按原顺序保留。
  const imageMenu =
    props.horizontal &&
    industrial?.value &&
    (Array.isArray(background) ? background.some((layer) => layer.image) : !!background?.image)
  return {
    m,
    active,
    background,
    imageMenu,
    style: {
      width: props.horizontal ? lengthCss(item.width) : '100%',
      height: lengthCss(item.height ?? 40),
      color: state?.color ?? item.color,
      opacity: state?.opacity ?? item.opacity,
      borderRadius: shape === 'rounded' ? 'var(--radius,6px)' : '0',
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
    :class="{ 'jsj-row': horizontal }"
    @keydown.esc="escape"
  >
    <div
      v-for="{ m, active, background, style, imageMenu } in rows"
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
        <slot
          name="icon"
          :item="m"
        >
          <span v-if="m.icon || collapsed">{{ m.icon || m.title.slice(0, 1) }}</span>
        </slot>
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
      <template v-if="m.children?.length && opened.includes(m.key)">
        <div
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
      </template>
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
button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
svg {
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
</style>
