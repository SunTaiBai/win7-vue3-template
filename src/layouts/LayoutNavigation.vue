<script setup lang="ts">
import { computed } from 'vue'

import { lengthCss } from './config'
import LayoutBackground from './LayoutBackground.vue'
import LayoutBrand from './LayoutBrand.vue'
import LayoutMenu from './LayoutMenu.vue'
import { elements, splitMenus } from './navigation'

import type { Brand, LayoutConfig, LayoutMenuItem, Navigation } from './types'
const props = defineProps<{
  menus: LayoutMenuItem[]
  activeKey?: string
  navigation?: Navigation
  brand?: Brand
  menu?: LayoutConfig['menu']
}>()
const emit = defineEmits<{ select: [key: string] }>()
const nav = computed(() => props.navigation ?? {})
const position = computed(() => {
  if (props.brand?.enabled === false) return false
  const value = props.brand?.position
  if (value === 'sidebar') return 'start'
  return value ?? (nav.value.split !== undefined ? 'center' : 'start')
})
const centered = computed(() => !!props.brand && position.value === 'center' && !nav.value.items)
const groups = computed(() => {
  const n = nav.value,
    p = position.value
  const [a, b] = splitMenus(props.menus, n, p)
  const divided = centered.value || typeof p === 'number' || n.split !== undefined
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
      menus: divided ? (i ? b : a) : i ? [] : props.menus,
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
    class="jsj-navigation"
    :class="{ 'jsj-centered': centered, 'jsj-flow': typeof position === 'number' || !!nav.items }"
    :style="{ '--jsj-gap': lengthCss(nav.gap) }"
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
        />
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
  gap: var(--jsj-gap, 6px);
}
.jsj-navigation {
  white-space: nowrap;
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
  grid-template-columns: minmax(0, 1fr) minmax(0, auto) minmax(0, 1fr);
}
.jsj-centered :deep(.jsj-brand) {
  max-width: 48vw;
}
img {
  max-height: 100%;
}
</style>
