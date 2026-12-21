<!--
  对接路由、标签缓存和可选偏好面板的应用布局。
  @author SGJ
-->
<script setup lang="ts">
import { computed, defineAsyncComponent, inject, provide, ref, shallowRef, watch } from 'vue'

import { editorHostKey } from './preferences/bridge'
import SettingsTrigger from './preferences/drawer/SettingsTrigger.vue'
import { usePreferences } from './preferences/usePreferences'
import { type LayoutProject, modeConfig, modeTheme } from './project'
import RouterLayout from './RouterLayout.vue'
import { menuPreviewKey } from './styles/menu'

import type { Preferences } from './preferences/access'
import type { LayoutConfig, LayoutMenuItem } from './types'
/** 路由布局的初始配置与可选能力。 */
const props = withDefaults(
  defineProps<{
    /** 应用提供的布局基线，个人偏好在其上合并。 */
    config?: LayoutConfig
    /** 多模式项目基线。传入时优先于单布局配置。 */
    project?: LayoutProject
    /** 手动菜单树，省略时从当前父路由生成。 */
    menus?: LayoutMenuItem[]
    /** 控制设置入口、开放字段及会话保存方式。 */
    preferences?: Preferences
    /** 临时隐藏标签栏时继续跟踪标签与页面缓存。 */
    trackHiddenTabs?: boolean
  }>(),
  { preferences: undefined, config: undefined, menus: undefined, project: undefined },
)
/** 每个布局实例的状态预览独立，抽屉关闭时释放。 */
provide(menuPreviewKey, shallowRef())
/** 路由布局提供实际菜单和选择目标。 */
const host = ref<InstanceType<typeof RouterLayout>>()
const base = computed(() => (props.project ? modeConfig(props.project) : props.config))
const options = computed(() => props.preferences ?? props.project?.preferences)
/** 首次打开设置时加载抽屉。 */
const SettingsDrawer = defineAsyncComponent(() => import('./preferences/drawer/SettingsDrawer.vue'))
/** 草稿、最终配置、访问策略、保存结果与更新入口。 */
const { draft, config, policy, saved, update } = usePreferences(
  () => base.value,
  () => options.value,
  () => props.project,
)
/** 设置抽屉是否打开。 */
const visible = ref(false)
/** 首次打开后保留抽屉实例与编辑状态。 */
const loaded = ref(false)
/** 是否有可供用户修改的偏好。 */
const enabled = computed(() => policy.value.enabled)
/** 侧边导航以外或无顶栏时使用浮动设置入口。 */
const floating = computed(
  () => config.value.mode !== 'sidebar' || config.value.header?.enabled === false,
)
/** 首次触发加载面板，此后切换显示状态。 */
function toggle() {
  loaded.value = true
  visible.value = !visible.value
}
/** 可选宿主请求打开设置时，同样检查当前用户的授权。 */
const editor = inject(editorHostKey, undefined)
if (editor)
  watch(editor.focus, (request) => {
    if (request && enabled.value && !visible.value) toggle()
  })
watch(
  enabled,
  (value, _, cleanup) => {
    if (!value) {
      visible.value = false
      return
    }
    /** 响应 Alt 加逗号，忽略长按重复事件。 */
    function shortcut(event: KeyboardEvent) {
      if (event.altKey && event.code === 'Comma' && !event.repeat) {
        event.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', shortcut)
    cleanup(() => window.removeEventListener('keydown', shortcut))
  },
  { immediate: true },
)
</script>
<template>
  <RouterLayout
    ref="host"
    :config="config"
    :menus="menus"
    :theme="modeTheme(config.mode ?? 'sidebar', project) || (editor ? {} : false)"
    :track-hidden-tabs="trackHiddenTabs || enabled"
  >
    <template
      v-for="name in Object.keys($slots).filter((n) => n !== 'toolbar')"
      #[name]="scope"
    >
      <slot
        :name="name"
        v-bind="scope ?? {}"
      />
    </template>
    <template #toolbar>
      <slot name="toolbar" />
      <SettingsTrigger
        v-if="enabled && !floating && !$slots.header"
        :opened="visible"
        @click="toggle"
      />
    </template>
  </RouterLayout>
  <SettingsTrigger
    v-if="enabled && (floating || $slots.header)"
    floating
    :opened="visible"
    @click="toggle"
  />
  <SettingsDrawer
    v-if="enabled && loaded"
    :key="policy.storageKey"
    v-model:show="visible"
    :config="config"
    :draft="draft"
    :project="project"
    :policy="policy"
    :target="host?.root?.$el"
    :menus="host?.menus ?? []"
    :maximized="!!host?.maximized"
    :saved="saved"
    @update="update"
  />
</template>
