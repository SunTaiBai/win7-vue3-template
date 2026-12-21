/**
 * @file 在当前仓库可运行的路由和自定义外壳接入代码。
 * @author SGJ
 */
export const route = `// src/router/index.ts 的 routes 数组中增加
{
  path: '/admin',
  component: () => import('@/layouts/AppLayout.vue'),
  redirect: '/admin/devices',
  children: [
    {
      path: 'devices',
      component: () => import('@/views/layout-demo/DevicePage.vue'),
      meta: { title: '设备列表', icon: 'ion:desktop-outline' },
    },
  ],
},`
export const shell = `<!-- 需要自定义插槽时，父路由改用这个组件 -->
<script setup lang="ts">
import AppLayout from '@/layouts/AppLayout.vue'
import AppIcon from '@/components/icons/AppIcon.vue'
</script>

<template>
  <AppLayout>
    <template #sidebar-logo>
      <AppIcon name="ion:layers-outline" :size="28" />
    </template>
  </AppLayout>
</template>`
