<script setup lang="ts">
import { computed, inject, unref } from 'vue'
import { RouterView, useRoute, useRouter, viewDepthKey } from 'vue-router'

import Layout from './Layout.vue'
import { routeMenus } from './routes'

import type { LayoutConfig, LayoutMenuItem } from './types'
const props = defineProps<{ config?: LayoutConfig; menus?: LayoutMenuItem[] }>()
const router = useRouter(),
  route = useRoute()
const depth = inject(viewDepthKey, 1)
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
    <RouterView />
  </Layout>
</template>
