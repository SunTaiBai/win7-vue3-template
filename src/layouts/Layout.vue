<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { computed, provide, ref, watch } from 'vue'

import { lengthCss } from './config'
import LayoutBackground from './LayoutBackground.vue'
import LayoutBrand from './LayoutBrand.vue'
import LayoutMenu from './LayoutMenu.vue'
import LayoutNavigation from './LayoutNavigation.vue'
import { resolveLayout } from './modes'
import { trail } from './navigation'

import type { LayoutConfig, LayoutMenuItem } from './types'
defineOptions({ name: 'JsjLayout' })
const props = defineProps<{ config?: LayoutConfig; menus?: LayoutMenuItem[]; activeKey?: string }>()
const emit = defineEmits<{ select: [key: string] }>()
const c = computed(() => resolveLayout(props.config))
provide(
  'jsj-layout-images',
  computed(() => c.value.mode === 'industrial'),
)
const menus = computed(() => props.menus ?? [])
const path = computed(() => trail(menus.value, props.activeKey))
const mixed = computed(() => c.value.mode === 'mixed')
const top = computed(() =>
  mixed.value
    ? menus.value.map(({ key, title, icon, disabled }) => ({ key, title, icon, disabled }))
    : menus.value,
)
const side = computed(() => {
  if (!mixed.value) return menus.value
  const root = path.value[0]
  return root?.children?.length ? root.children : root ? [root] : []
})
const hasSide = computed(
  () => c.value.sidebar?.enabled !== false && (mixed.value || c.value.mode === 'sidebar'),
)
const isSmall = useMediaQuery('(max-width: 760px)')
const drawer = ref(false),
  folded = ref(false)
watch(
  () => c.value.sidebar?.collapsed,
  (v) => {
    folded.value = !!v
  },
  { immediate: true },
)
const collapsed = computed(() => !isSmall.value && folded.value)
const sideBrand = computed(
  () =>
    hasSide.value &&
    (c.value.brand?.position === 'sidebar' ||
      (c.value.mode === 'sidebar' && c.value.brand?.position === undefined)),
)
const sideWidth = computed(() =>
  lengthCss(collapsed.value ? c.value.sidebar?.collapsedWidth : c.value.sidebar?.width),
)
const headerHeight = computed(() => lengthCss(c.value.header?.height))
function choose(key: string) {
  drawer.value = false
  emit('select', key)
}
function chooseTop(key: string) {
  if (!mixed.value) return choose(key)
  let target = menus.value.find((m) => m.key === key)
  while (target?.children?.length) target = target.children.find((m) => !m.disabled)
  if (target) choose(target.key)
}
</script>
<template>
  <div
    class="jsj-layout"
    @keydown.esc="drawer = false"
  >
    <LayoutBackground :background="c.background" />
    <button
      v-if="hasSide && isSmall && drawer"
      type="button"
      class="jsj-mask"
      aria-label="关闭菜单"
      @click="drawer = false"
    />
    <aside
      v-if="hasSide && (!isSmall || drawer)"
      :class="{ 'jsj-drawer': isSmall }"
      :style="{ width: sideWidth }"
    >
      <LayoutBackground :background="c.sidebar?.background" />
      <div
        v-if="sideBrand && c.brand"
        :style="{ height: headerHeight }"
      >
        <LayoutBrand
          :brand="c.brand"
          :collapsed="collapsed"
        />
      </div>
      <div class="jsj-list">
        <slot
          name="sidebar"
          :menus="side"
        >
          <LayoutMenu
            :menus="side"
            :active-key="activeKey"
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
    </aside>
    <div class="jsj-body">
      <header
        v-if="c.header?.enabled !== false || (hasSide && isSmall)"
        :style="{ height: headerHeight }"
      >
        <LayoutBackground :background="c.header?.background" />
        <slot name="header">
          <button
            v-if="hasSide"
            type="button"
            class="jsj-toggle"
            aria-label="切换菜单"
            :aria-expanded="isSmall ? drawer : !collapsed"
            @click="isSmall ? (drawer = !drawer) : (folded = !folded)"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              stroke="currentColor"
              fill="none"
              stroke-width="1.5"
            >
              <rect
                x="2"
                y="3"
                width="16"
                height="14"
                rx="2"
              />
              <path d="M8 3v14" />
            </svg>
          </button>
          <template v-if="c.mode === 'sidebar'">
            <LayoutBrand
              v-if="!sideBrand && c.brand"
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
                  {{ m.title }}
                </span>
              </slot>
            </div>
          </template>
          <LayoutNavigation
            v-else
            :menus="top"
            :active-key="mixed ? path[0]?.key : activeKey"
            :menu="c.menu"
            :navigation="c.navigation"
            :brand="sideBrand ? undefined : c.brand"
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
        v-if="c.tabbar?.enabled !== false && $slots.tabs"
        class="jsj-tabs"
        :style="{ height: lengthCss(c.tabbar?.height) }"
      >
        <LayoutBackground :background="c.tabbar?.background" />
        <slot name="tabs" />
      </div>
      <main :style="{ padding: lengthCss(c.content?.padding) }">
        <LayoutBackground :background="c.content?.background" />
        <slot />
      </main>
      <footer
        v-if="c.footer?.enabled !== false && $slots.footer"
        :style="{ height: lengthCss(c.footer?.height) }"
      >
        <LayoutBackground :background="c.footer?.background" />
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
  overflow: hidden;
  background: rgb(var(--color-background, 245 246 249));
  color: rgb(var(--color-foreground, 30 41 59));
  font-size: var(--font-size, 14px);
}
.jsj-body,
aside {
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
  gap: 12px;
  padding: 0 16px;
  border-bottom: 1px solid var(--line);
  z-index: 3;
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
.jsj-toggle:hover {
  background: var(--line);
}
.jsj-crumb {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.jsj-crumb span + span:before {
  content: '/';
  margin: 0 12px;
  opacity: 0.35;
}
.jsj-crumb span:not(:last-child) {
  opacity: 0.6;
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
  inset: 0 auto 0 0;
}
.jsj-mask {
  width: 100%;
  background: #0005;
  z-index: 4;
}
</style>
