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
  redirect: '/admin/home',
  children: [
    {
      path: 'home',
      component: () => import('@/views/theme/index.vue'),
      meta: { title: '首页' },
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
        /admin/home，原来的 / 仍然独立显示。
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
        默认后台直接使用 BasicLayout。自定义布局可参考 src/views/layout-demo/DemoLayout.vue，给
        BasicLayout 传入 config。点击齿轮或按 Alt + 逗号打开偏好设置，修改后可直接导出配置。 给
        BasicLayout 添加 preferences 即可开放完整面板。只开放侧栏宽度时可传入 :preferences="{ allow:
        ['sidebar.width'] }"。省略此参数时不显示齿轮。
      </p>
    </NCard>
  </section>
</template>
