<!--
  对接路由、标签缓存和可选偏好面板的应用布局。
  @author SGJ
-->
<script setup lang="ts">
import { computed, defineAsyncComponent, inject, ref, unref, watch } from 'vue'
import { RouterView, useRoute, useRouter, viewDepthKey } from 'vue-router'

import Layout from './Layout.vue'
import LayoutTabs from './LayoutTabs.vue'
import SettingsTrigger from './preferences/SettingsTrigger.vue'
import { usePreferences } from './preferences/usePreferences'
import { routeMenus } from './routes'
import { useTabs } from './useTabs'

import type { Preferences } from './preferences/access'
import type { LayoutConfig, LayoutMenuItem } from './types'
/** 路由布局的初始配置与可选能力。 */
const props = defineProps<{
  /** 应用提供的布局基线，个人偏好在其上合并。 */
  config?: LayoutConfig
  /** 手动菜单树，省略时从当前父路由生成。 */
  menus?: LayoutMenuItem[]
  /** 控制设置入口、开放字段及会话保存方式。 */
  preferences?: Preferences
  /** 临时隐藏标签栏时继续跟踪标签与页面缓存。 */
  trackHiddenTabs?: boolean
}>()
/** 用于页面跳转和读取当前匹配记录。 */
const router = useRouter(),
  route = useRoute()
/** 确定本层布局对应的父路由记录。 */
const depth = inject(viewDepthKey, 1)
/** 实际布局实例，供设置面板定位页面区域。 */
const root = ref<InstanceType<typeof Layout>>()
/** 首次打开设置时加载抽屉。 */
const SettingsDrawer = defineAsyncComponent(() => import('./preferences/SettingsDrawer.vue'))
/** 草稿、最终配置、访问策略、保存结果与更新入口。 */
const { draft, config, policy, saved, update } = usePreferences(
  () => props.config,
  () => props.preferences,
)
/** 设置抽屉是否打开。 */
const visible = ref(false)
/** 是否临时仅展示当前内容区。 */
const maximized = ref(false)
watch(
  () => config.value.tabbar?.enabled,
  (enabled) => {
    if (enabled === false) maximized.value = false
  },
)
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
/** 按标签可见性、偏好权限和缓存上限跟踪页面。 */
const { tabs, recent, close, others } = useTabs(
  () => props.trackHiddenTabs || enabled.value || config.value.tabbar?.enabled !== false,
  () => config.value.content?.maxCache ?? 10,
)
/** 固定标签优先展示，保留原始访问顺序。 */
const openTabs = computed(() => [...tabs.value].sort((a, b) => Number(b.fixed) - Number(a.fixed)))
/** 当前页面的刷新版本，用于重建缓存实例。 */
const version = computed(() => tabs.value.find((t) => t.key === route.fullPath)?.version)
/** 优先使用外部菜单，缺省时读取同层子路由。 */
const menus = computed(() => {
  const record = route.matched[unref(depth) - 1]
  return props.menus ?? routeMenus(record?.children ?? [], record?.path)
})
/** 用于菜单高亮的当前路由标识。 */
const active = computed(() =>
  typeof route.meta.activeMenu === 'string' ? route.meta.activeMenu : route.path,
)
/** 根据所选菜单键执行路由跳转。 */
function select(key: string) {
  void router.push(key)
}
</script>
<template>
  <Layout
    ref="root"
    :config="config"
    :menus="menus"
    :active-key="active"
    :maximized="maximized"
    @select="select"
  >
    <template
      v-for="name in Object.keys($slots).filter((n) => n !== 'toolbar' && n !== 'tabs')"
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
    <template #tabs>
      <LayoutTabs
        v-model:maximized="maximized"
        :tabs="openTabs"
        :active="route.fullPath"
        @select="select"
        @close="close"
        @others="others"
        @refresh="(t) => t.version++"
        @pin="(t) => (t.fixed = !t.fixed)"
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
      </LayoutTabs>
    </template>
    <RouterView v-slot="{ Component }">
      <template v-if="config?.content?.keepAlive && recent.length">
        <KeepAlive
          v-for="key in recent"
          :key="key + ':' + tabs.find((t) => t.key === key)?.version"
        >
          <component
            :is="Component"
            v-if="route.fullPath === key"
          />
        </KeepAlive>
      </template>
      <component
        :is="Component"
        v-else
        :key="route.fullPath + ':' + version"
      />
    </RouterView>
    <template
      v-if="config.footer?.enabled && !$slots.footer"
      #footer
    >
      <div style="text-align: center; padding: 10px">{{ config.brand?.title }}</div>
    </template>
  </Layout>
  <SettingsTrigger
    v-if="enabled && (floating || $slots.header)"
    floating
    :opened="visible"
    @click="toggle"
  />
  <SettingsDrawer
    v-if="enabled && loaded"
    v-model:show="visible"
    :config="config"
    :draft="draft"
    :policy="policy"
    :target="root?.$el"
    :menus="menus"
    :maximized="maximized"
    :saved="saved"
    @update="update"
  />
</template>
