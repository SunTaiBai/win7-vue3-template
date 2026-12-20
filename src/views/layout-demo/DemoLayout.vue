<script setup lang="ts">
import './demo.css'

import { useEventListener } from '@vueuse/core'
import { computed, defineAsyncComponent, ref } from 'vue'

import BaseIcon from '@/core/components/BaseIcon.vue'
import BasicLayout from '@/layouts/BasicLayout.vue'

import SettingsTrigger from './SettingsTrigger.vue'
import { initialConfig, useDemoConfig } from './workspace'

import type { LayoutMenuItem } from '@/layouts/types'
import type { Component } from 'vue'

// 只有实验室负责组合设置工具、配置和业务布局。移除工具目录后仍可使用演示。
const [loadDrawer] = Object.values(
  import.meta.glob<Component>('../../../tools/layout-studio/SettingsDrawer.vue', {
    import: 'default',
  }),
)
const SettingsDrawer = loadDrawer ? defineAsyncComponent(loadDrawer) : undefined
const preview = window.parent !== window && window.name === 'jsj-size-preview'
const { config, preset, saved, clear } = useDemoConfig(!!SettingsDrawer)
const root = ref<HTMLElement>()
const opened = ref(false)
const loaded = ref(false)
const floating = computed(
  () => config.value.header?.enabled === false || config.value.mode !== 'sidebar',
)
function toggle() {
  loaded.value = true
  opened.value = !opened.value
}
if (SettingsDrawer && !preview) {
  useEventListener('keydown', (e) => {
    if (e.altKey && e.code === 'Comma' && !e.repeat) {
      e.preventDefault()
      toggle()
    }
  })
}
function iconName({ item }: { item?: LayoutMenuItem }) {
  const icon = item?.icon
  return icon === 'system' || icon === 'light' || icon === 'open' ? icon : 'layers'
}
</script>
<template>
  <div
    ref="root"
    class="demo-layout"
  >
    <BasicLayout
      :config="config"
      track-hidden-tabs
    >
      <template #icon="scope"><BaseIcon :name="iconName(scope)" /></template>
      <template
        v-if="SettingsDrawer && !preview && !floating"
        #toolbar
      >
        <SettingsTrigger
          :opened="opened"
          @click="toggle"
        />
      </template>
      <template
        v-if="config.footer?.enabled"
        #footer
      >
        <div class="lab-footer">{{ config.brand?.title }} · 演示数据</div>
      </template>
    </BasicLayout>
    <SettingsTrigger
      v-if="SettingsDrawer && !preview && floating"
      floating
      :opened="opened"
      @click="toggle"
    />
    <SettingsDrawer
      v-if="loaded && SettingsDrawer"
      v-model:show="opened"
      v-model:config="config"
      v-model:preset="preset"
      :base="initialConfig()"
      :target="root"
      :saved="saved"
      @clear="clear"
    />
  </div>
</template>
<style scoped>
.lab-footer {
  text-align: center;
  padding: 10px;
  color: rgb(var(--color-secondary));
}
</style>
