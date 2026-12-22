<!--
  根据标题位置与分组规则编排顶部导航。
  @author SGJ
-->
<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

import { lengthCss } from './config'
import LayoutBrand from './navigation/LayoutBrand.vue'
import LayoutMenu from './navigation/LayoutMenu.vue'
import { elements, menuGroups } from './navigation/menus'
import LayoutBackground from './styles/LayoutBackground.vue'

import type { Brand, LayoutConfig, LayoutMenuItem, Navigation } from './types'
/** 导航内容、标题和菜单样式。 */
const props = defineProps<{
  /** 待分组的顶层菜单。 */
  menus: LayoutMenuItem[]
  /** 当前生效的菜单键。 */
  activeKey?: string
  /** 左右分组及自定义元素编排。 */
  navigation?: Navigation
  /** 用于确定分组位置的标题配置。 */
  brand?: Brand
  /** 两组共用的菜单样式。 */
  menu?: LayoutConfig['menu']
}>()
/** 向布局转发选中结果。 */
const emit = defineEmits<{
  /** 用户选中的菜单键。 */
  select: [key: string]
}>()
/** 缺省时采用自动排列规则。 */
const nav = computed(() => props.navigation ?? {})
/** 标题位置和左右菜单的计算结果。 */
const layout = computed(() => menuGroups(props.menus, nav.value, props.brand))
/** 解析后的标题插入位置。 */
const position = computed(() => layout.value.position)
/** 是否为居中标题单独预留空间。 */
const centered = computed(() => layout.value.centered)
/** 自动分组按组滚动，自定义编排按整条导航滚动。 */
const navigationBar = ref<HTMLElement>()
function scrollArea(target: Element) {
  const group = target.closest<HTMLElement>('.jsj-group')
  const viewport = group && group.scrollWidth > group.clientWidth ? group : navigationBar.value
  return viewport && viewport.scrollWidth > viewport.clientWidth ? viewport : undefined
}
/** 窄屏、路由回退或从标签页切换时，保持当前菜单可见。 */
function revealCurrent() {
  const button = navigationBar.value?.querySelector<HTMLElement>('.jsj-row > div > .jsj-current')
  const viewport = button && scrollArea(button)
  if (!button || !viewport) return
  const item = button.getBoundingClientRect()
  const box = viewport.getBoundingClientRect()
  if (item.left < box.left || item.right > box.right)
    viewport.scrollLeft += (item.left + item.right - box.left - box.right) / 2
}
useResizeObserver(navigationBar, revealCurrent)
watch([() => props.activeKey, () => props.menus], revealCurrent, { flush: 'post' })

/** 横向导航溢出时允许鼠标滚轮浏览，保留触控板横滑与浏览器缩放。 */
function wheel(event: WheelEvent) {
  if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return
  const target = event.target as Element
  if (target.closest('.jsj-flyout')) return
  const viewport = scrollArea(target)
  if (!viewport) return
  // 整项吸附时，小于半项宽度的滚轮位移会回弹，按一项宽度推进。
  viewport.scrollLeft += getComputedStyle(viewport).scrollSnapType.includes('mandatory')
    ? Math.sign(event.deltaY) * viewport.clientWidth
    : event.deltaY
  event.preventDefault()
}
/** 分别计算左右组的对齐、偏移和背景镜像。 */
const groups = computed(() => {
  const n = nav.value
  const { divided } = layout.value
  return (['left', 'right'] as const).map((side, i) => {
    const group = n[side]
    const align = group?.align ?? n.align ?? (divided ? 'inner' : 'outer')
    const justifyContent =
      align === 'even'
        ? 'space-evenly'
        : align === 'center'
          ? 'center'
          : (align === 'inner') === !i
            ? 'flex-end'
            : 'flex-start'
    return {
      side,
      group,
      mirror: !!i && n.mirrorBackground,
      menus: layout.value[side],
      style: {
        '--jsj-align': justifyContent,
        left: lengthCss(group?.offsetX),
        top: lengthCss(group?.offsetY),
      },
    }
  })
})
</script>
<template>
  <nav
    ref="navigationBar"
    class="jsj-navigation"
    :class="{ 'jsj-centered': centered, 'jsj-flow': typeof position === 'number' || !!nav.items }"
    :style="{
      '--jsj-gap': lengthCss(Math.max(0, nav.gap ?? 6)),
      '--jsj-overlap': lengthCss(Math.min(0, nav.gap ?? 0)),
    }"
    @wheel="wheel"
  >
    <LayoutBackground :background="nav.background" />
    <template v-if="nav.items">
      <template
        v-for="({ item, menu: entry }, i) in elements(nav.items, menus)"
        :key="i"
      >
        <LayoutMenu
          v-if="entry"
          horizontal
          :menus="[entry]"
          :menu="menu"
          :active-key="activeKey"
          @select="emit('select', $event)"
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
        <LayoutBrand
          v-else-if="item.type === 'brand' && brand"
          :brand="brand"
        />
        <span v-else-if="item.type === 'text'">{{ item.text }}</span>
        <img
          v-else-if="item.type === 'image'"
          :src="item.src"
          :alt="item.alt ?? ''"
        />
        <slot
          v-else-if="item.type === 'slot'"
          :name="item.name"
        />
        <span
          v-else-if="item.type === 'spacer'"
          style="flex: 1"
        />
        <span
          v-else-if="item.type === 'divider'"
          style="border-left: 1px solid; height: 1em"
        />
      </template>
    </template>
    <template v-else>
      <LayoutBrand
        v-if="brand && position === 'start'"
        :brand="brand"
      />
      <template
        v-for="g in groups"
        :key="g.side"
      >
        <LayoutBrand
          v-if="brand && g.side === 'right' && (centered || typeof position === 'number')"
          :brand="brand"
        />
        <div
          v-if="g.menus.length || centered"
          class="jsj-group"
          :style="g.style"
        >
          <LayoutBackground
            :background="g.group?.background"
            :mirror="g.mirror"
          />
          <LayoutMenu
            horizontal
            :menus="g.menus"
            :mirror="g.mirror"
            :menu="menu"
            :active-key="activeKey"
            @select="emit('select', $event)"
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
      <LayoutBrand
        v-if="brand && position === 'end'"
        :brand="brand"
      />
    </template>
  </nav>
</template>
<style scoped>
.jsj-navigation,
.jsj-group {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  height: 100%;
  min-width: 0;
  flex: 1;
  --group-gap: var(--_jsj-menu-gap, var(--jsj-gap, 6px));
}
.jsj-navigation {
  white-space: nowrap;
}
.jsj-navigation:not(.jsj-centered) > :deep(:not(.jsj-paint) + *) {
  margin-inline-start: calc(var(--group-gap) + var(--flow-overlap, 0px));
}
.jsj-flow > :deep(.jsj-menu + .jsj-menu) {
  --flow-overlap: var(--jsj-overlap);
}
.jsj-flow {
  overflow-x: auto;
}
.jsj-flow > .jsj-group,
.jsj-flow > :deep(.jsj-brand),
.jsj-flow > :deep(.jsj-menu) {
  flex: none;
  overflow: visible;
}
.jsj-group {
  overflow-x: auto;
  scrollbar-width: thin;
}
.jsj-group::-webkit-scrollbar {
  height: 3px;
}
.jsj-centered {
  display: grid;
  gap: var(--group-gap);
  grid-template-columns: minmax(0, 1fr) minmax(0, auto) minmax(0, 1fr);
}
.jsj-centered :deep(.jsj-brand) {
  max-width: 48vw;
}
/* 两侧放不下一个完整按钮时，居中标题独占首行，左右菜单组仍独立滚动。 */
@media (max-width: 680px) {
  [data-layout-mode='industrial'] .jsj-centered {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: minmax(0, 1fr) auto;
    gap: 0 4px;
    padding-bottom: 4px;
  }
  [data-layout-mode='industrial'] .jsj-centered > :deep(.jsj-brand) {
    grid-area: 1 / 1 / 2 / -1;
    justify-self: center;
    max-width: 100%;
    max-height: 100%;
    line-height: 1.2;
  }
  [data-layout-mode='industrial'] .jsj-centered > .jsj-group {
    height: auto;
    scroll-snap-type: x proximity;
  }
  [data-layout-mode='industrial'] .jsj-centered :deep(.jsj-row > div) {
    scroll-snap-align: center;
  }
}
/* 每组不足两个默认按钮宽度时，按整项翻动，避免两端露出半个菜单名。 */
@media (max-width: 607px) {
  [data-layout-mode='industrial'] .jsj-centered > .jsj-group {
    --jsj-overlap: 0px;
    scroll-snap-type: x mandatory;
  }
  [data-layout-mode='industrial'] .jsj-centered :deep(.jsj-row) {
    flex: 0 0 100%;
    justify-content: flex-start;
  }
  [data-layout-mode='industrial'] .jsj-centered :deep(.jsj-row > div) {
    display: grid;
    justify-items: center;
    min-width: 100%;
  }
}
img {
  max-height: 100%;
}
</style>
