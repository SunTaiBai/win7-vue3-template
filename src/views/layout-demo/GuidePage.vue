<!--
  展示布局组件的路由接入示例。
  @author SGJ
-->
<script setup lang="ts">
import { NCard, NCode } from 'naive-ui'
/** 显示给接入方的嵌套路由示例。 */
const example = `{
  path: '/admin',
  component: () => import('@/layouts/BasicLayout.vue'),
  redirect: '/admin/devices',
  props: {
    config: { brand: { title: '设备中心' }, content: { keepAlive: true } },
    preferences: { allow: ['sidebar.width', 'content.padding'] },
  },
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
        示例只开放侧栏宽度和内容边距。点击齿轮或按 Alt + 逗号打开偏好设置。将
        <code>preferences</code>
        设为
        <code>true</code>
        可试用完整面板，省略该项可隐藏入口。
      </p>
      <p>
        用“导出配置 → 布局配置”保存 TypeScript，把导出的
        <code>layoutConfig</code>
        传给
        <code>props.config</code>
        。要在偏好设置中继续编辑，请导出 JSON 备份。
      </p>
    </NCard>
  </section>
</template>
