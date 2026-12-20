<script setup lang="ts">
import './demo.css'

import { useEventListener } from '@vueuse/core'
import { onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, RouterLink, useRoute, useRouter } from 'vue-router'

import BaseIcon from '@/core/components/BaseIcon.vue'
import BasicLayout from '@/layouts/BasicLayout.vue'

import { config, createConfig, embedded, preset, presetNames } from './workspace'

import type { LayoutMenuItem } from '@/layouts/types'

function iconName({ item }: { item?: LayoutMenuItem }) {
  const icon = item?.icon
  return icon === 'system' || icon === 'light' || icon === 'open' ? icon : 'layers'
}

const route = useRoute(),
  router = useRouter()
const previewStyle = ref({})
if (embedded) {
  const send = (type: string) => parent.postMessage({ type, path: route.path }, location.origin)
  useEventListener('message', (event: MessageEvent) => {
    if (
      event.origin !== location.origin ||
      event.source !== parent ||
      event.data?.type !== 'layout-config'
    )
      return
    config.value = event.data.config
    previewStyle.value = event.data.style
  })
  onMounted(() => send('ready'))
  watch(
    () => route.path,
    () => send('navigate'),
  )
  onBeforeRouteLeave((to) => {
    if (to.path === '/') {
      send('home')
      return false
    }
    return true
  })
}
</script>
<template>
  <div
    class="demo-layout"
    :class="{ 'demo-standalone': !embedded }"
    :style="previewStyle"
  >
    <nav
      v-if="!embedded"
      class="demo-tools"
    >
      <RouterLink to="/">← 工作台</RouterLink>
      <strong>布局演示</strong>
      <select
        v-model="preset"
        aria-label="切换布局预设"
        @change="config = createConfig()"
      >
        <option
          v-for="name in presetNames"
          :key="name"
        >
          {{ name }}
        </option>
      </select>
      <RouterLink
        v-if="router.hasRoute('layout-studio')"
        class="demo-button"
        :to="{ name: 'layout-studio', query: { page: route.path } }"
      >
        编辑当前布局
      </RouterLink>
    </nav>
    <BasicLayout :config="config">
      <template #icon="scope">
        <BaseIcon :name="iconName(scope)" />
      </template>
    </BasicLayout>
  </div>
</template>
