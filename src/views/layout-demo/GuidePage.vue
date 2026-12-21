<!--
  展示布局组件的路由接入示例。
  @author SGJ
-->
<script setup lang="ts">
import { NCard, NCode } from 'naive-ui'
/** 显示给接入方的嵌套路由示例。 */
const example = `{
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
}`
</script>
<template>
  <section class="demo-page">
    <h1>接入说明</h1>
    <NCard>
      <h2>1. 给功能区添加父路由</h2>
      <p>
        在 src/router/index.ts 的 routes 数组中追加下面的配置。访问 /admin 时会跳到
        /admin/devices，示例直接复用现有设备列表。正式接入时换成自己的业务页，保留原来的首页路由。
      </p>
      <NCode
        :code="example"
        internal-no-highlight
        word-wrap
      />
    </NCard>
    <NCard>
      <h2>2. 添加菜单和子页面</h2>
      <p>
        在 children 中增加一项，填写 path、component 和 meta.title。多级菜单可以参考本演示的 devices
        分组。详情页可设置 meta.hideInMenu 和 meta.activeMenu，隐藏入口并保留对应菜单高亮。
      </p>
    </NCard>
    <NCard>
      <h2>3. 选择布局</h2>
      <p>
        在布局设计器里设置模式、外观和开放权限，下载 layout.ts 替换 src/config/layout.ts。AppLayout
        会读取此文件。
      </p>
      <p>演示环境开放了全部配置，实际交付默认隐藏设置入口。需要继续编辑时请保留 JSON 备份。</p>
    </NCard>
  </section>
</template>
