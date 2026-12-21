<!--
  项目路由入口，按配置选择纯路由布局或带偏好设置的路由布局。
  @author SGJ
-->
<script setup lang="ts">
import { defineAsyncComponent } from 'vue'

import project from '@/config/layout'

import { modeConfig, modeTheme } from './project'
import RouterLayout from './RouterLayout.vue'

/** 关闭偏好时连设置入口样式也无需加载。 */
const shell = project.preferences
  ? defineAsyncComponent(() => import('./BasicLayout.vue'))
  : RouterLayout
const options = project.preferences
  ? { project }
  : { config: modeConfig(project), theme: modeTheme(project.mode ?? 'sidebar', project) }
</script>
<template>
  <component
    :is="shell"
    v-bind="options"
  >
    <template
      v-for="name in Object.keys($slots)"
      #[name]="scope"
    >
      <slot
        :name="name"
        v-bind="scope ?? {}"
      />
    </template>
  </component>
</template>
