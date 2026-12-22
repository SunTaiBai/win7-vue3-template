<!--
  优先预览页面中可见的菜单项。没有可见目标时，在抽屉内渲染同一个菜单组件。
  @author SGJ
-->
<script setup lang="ts">
import { useWindowSize } from '@vueuse/core'
import { computed, inject, provide, shallowRef, watchEffect } from 'vue'

import LayoutMenu from '../../navigation/LayoutMenu.vue'
import { layoutStyleKey, type MenuPreview, menuPreviewKey } from '../../styles/menu'
import { type resolveStyle, styleVariables } from '../../styles/resolve'

import type { MenuArea } from '../../styles/model'
import type { LayoutConfig } from '../../types'

const props = defineProps<{
  /** 当前路由布局的根节点。 */
  root?: HTMLElement
  /** 刚拾取的菜单键。 */
  picked?: string
  /** 公共配置可在任意可见菜单区域展示。 */
  scope: MenuArea | 'menu'
  /** 模拟状态与显示名称。 */
  state: MenuPreview['state']
  label: string
  /** 用于排除被抽屉遮挡的项。 */
  drawerWidth: number
  /** 内嵌样例沿用当前布局的尺寸和主题。 */
  config: LayoutConfig
  appearance: NonNullable<ReturnType<typeof resolveStyle>>
}>()
const { width, height } = useWindowSize()
const preview = inject(menuPreviewKey, undefined)
/** 内嵌示例使用独立的注入上下文，不向业务页面写入示例菜单键。 */
const sample = shallowRef<MenuPreview>()
provide(menuPreviewKey, sample)
provide(
  layoutStyleKey,
  computed(() => props.appearance),
)
/** 示例由预览状态决定样式，原生禁用可阻止旧内核用 Tab 进入示例按钮。 */
const sampleItems = [
  { key: 'sample', title: '菜单预览', icon: 'ion:layers-outline', disabled: true },
]

/** 只选取一个可见菜单。优先使用拾取目标，其次使用当前叶子。 */
const item = computed(() => {
  const right = width.value - props.drawerWidth
  const nodes = props.root?.querySelectorAll<HTMLButtonElement>('button[data-menu-key]')
  if (!nodes || !preview || right <= 0) return
  const visible = Array.from(nodes).filter((el) => {
    const area = el.closest<HTMLElement>('[data-menu-area]')?.dataset.menuArea
    if (props.scope !== 'menu' && area !== props.scope) return false
    const rect = el.getBoundingClientRect()
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      rect.left >= 0 &&
      rect.right <= right &&
      rect.top >= 0 &&
      rect.bottom <= height.value &&
      el.contains(
        el.ownerDocument.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
      )
    )
  })
  return (
    visible.find((el) => el.dataset.menuKey === props.picked) ??
    visible.find((el) => el.hasAttribute('aria-current')) ??
    visible.find((el) => !el.hasAttribute('aria-expanded')) ??
    visible[0]
  )
})
/** 当前没有可见菜单时，使用与目标区域一致的示例。 */
const sampleArea = computed(() =>
  props.scope === 'menu'
    ? props.config.mode === 'horizontal'
      ? 'topMenu'
      : 'sideMenu'
    : props.scope,
)
watchEffect((cleanup) => {
  const key = item.value?.dataset.menuKey
  const area = item.value?.closest<HTMLElement>('[data-menu-area]')?.dataset.menuArea
  if (preview && key && (area === 'sideMenu' || area === 'topMenu' || area === 'popupMenu')) {
    preview.value = { key, area, state: props.state }
    cleanup(() => {
      preview.value = undefined
    })
  } else sample.value = { key: 'sample', area: sampleArea.value, state: props.state }
})
</script>
<template>
  <div
    class="preview"
    role="status"
  >
    <span v-if="item">正在预览「{{ item.title }}」的{{ label }}样式</span>
    <div
      v-else
      class="sample-menu"
      aria-hidden="true"
      :style="styleVariables(appearance)"
    >
      <LayoutMenu
        :menus="sampleItems"
        :menu="config.menu"
        :flyout="sampleArea === 'popupMenu'"
        :horizontal="sampleArea === 'topMenu'"
      />
    </div>
  </div>
</template>
<style scoped>
.preview {
  padding: 7px 9px;
  margin: 0 4px 6px;
  border-radius: 6px;
  color: rgb(var(--color-accent));
  background: rgb(var(--color-primary) / 7%);
  font-size: 12px;
  overflow-wrap: anywhere;
}
.sample-menu {
  background: rgb(var(--color-surface));
  border-radius: 6px;
  overflow: hidden;
  pointer-events: none;
}
</style>
