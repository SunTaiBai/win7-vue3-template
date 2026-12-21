<!--
  园区运维演示的路由布局与偏好配置。
  @author SGJ
-->
<script setup lang="ts">
import './demo.css'

import AppIcon from '@/components/icons/AppIcon.vue'
import project from '@/config/layout'
import BasicLayout from '@/layouts/BasicLayout.vue'

/** 演示页面初始布局，作为个人偏好的基础。 */
const demo = {
  ...project,
  common: {
    ...project.common,
    brand: { title: '园区运维中心', ...project.common?.brand },
    content: { keepAlive: true, ...project.common?.content },
  },
}
/** 演示开放的设置范围与保存选项。 */
const preferences = { allow: 'all', storageKey: 'jsj:layout-lab:v2' } as const
</script>
<template>
  <div class="demo-layout">
    <BasicLayout
      :project="demo"
      :preferences="preferences"
    >
      <template #sidebar-logo>
        <AppIcon
          name="ion:layers-outline"
          :size="28"
        />
      </template>
    </BasicLayout>
  </div>
</template>
