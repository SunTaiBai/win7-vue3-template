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
const props = defineProps<{
  config?: LayoutConfig
  menus?: LayoutMenuItem[]
  preferences?: Preferences
  /** 临时隐藏标签栏时继续跟踪标签与页面缓存。 */
  trackHiddenTabs?: boolean
}>()
const router = useRouter(),
  route = useRoute()
const depth = inject(viewDepthKey, 1)
const root = ref<InstanceType<typeof Layout>>()
const SettingsDrawer = defineAsyncComponent(() => import('./preferences/SettingsDrawer.vue'))
const { draft, config, policy, saved, update } = usePreferences(
  () => props.config,
  () => props.preferences,
)
const visible = ref(false)
const maximized = ref(false)
watch(
  () => config.value.tabbar?.enabled,
  (enabled) => {
    if (enabled === false) maximized.value = false
  },
)
const loaded = ref(false)
const enabled = computed(() => policy.value.enabled)
const floating = computed(
  () => config.value.mode !== 'sidebar' || config.value.header?.enabled === false,
)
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
const { tabs, recent, close, others } = useTabs(
  () => props.trackHiddenTabs || enabled.value || config.value.tabbar?.enabled !== false,
  () => config.value.content?.maxCache ?? 10,
)
const openTabs = computed(() => [...tabs.value].sort((a, b) => Number(b.fixed) - Number(a.fixed)))
const version = computed(() => tabs.value.find((t) => t.key === route.fullPath)?.version)
const menus = computed(() => {
  const record = route.matched[unref(depth) - 1]
  return props.menus ?? routeMenus(record?.children ?? [], record?.path)
})
const active = computed(() =>
  typeof route.meta.activeMenu === 'string' ? route.meta.activeMenu : route.path,
)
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
        v-if="enabled && !floating"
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
    v-if="enabled && floating"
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
