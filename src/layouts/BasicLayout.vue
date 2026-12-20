<script setup lang="ts">
import { computed, inject, unref } from 'vue'
import { RouterView, useRoute, useRouter, viewDepthKey } from 'vue-router'

import Layout from './Layout.vue'
import LayoutTabs from './LayoutTabs.vue'
import { routeMenus } from './routes'
import { useTabs } from './useTabs'

import type { LayoutConfig, LayoutMenuItem } from './types'
const props = defineProps<{
  config?: LayoutConfig
  menus?: LayoutMenuItem[]
  /** 临时隐藏标签栏时继续跟踪标签与页面缓存。 */
  trackHiddenTabs?: boolean
}>()
const router = useRouter(),
  route = useRoute()
const depth = inject(viewDepthKey, 1)
const { tabs, recent, close, others } = useTabs(
  () => props.trackHiddenTabs || props.config?.tabbar?.enabled !== false,
  () => props.config?.content?.maxCache ?? 10,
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
    :config="config"
    :menus="menus"
    :active-key="active"
    @select="select"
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
    <template #tabs>
      <LayoutTabs
        :tabs="openTabs"
        :active="route.fullPath"
        @select="select"
        @close="close"
        @others="others"
        @refresh="(t) => t.version++"
        @pin="(t) => (t.fixed = !t.fixed)"
      />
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
  </Layout>
</template>
