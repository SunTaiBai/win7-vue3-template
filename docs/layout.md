---
title: Layout 布局指南
description: 对比导航结构，复制可用配置，接入 Vue Router、主题与偏好设置。
---

<script setup>
import LayoutPreview from './.vitepress/components/LayoutPreview.vue'
import { onMounted, onUnmounted } from 'vue'
import { withBase } from 'vitepress'

// 兼容旧版单页文档的章节书签。
function redirectBookmark() {
  const pages = {
    'quick-start': ['完整接入示例','第一步-创建布局外壳','第二步-创建可交互的业务页','第三步-定义路由树','第四步-注册并验收'],
    menus: ['菜单与路由','自动生成','手动菜单和后台数据','标签与页面缓存'],
    config: ['布局预设','复用配置'],
    appearance: ['普通布局外观','通栏顶栏与分离式侧栏','菜单继承和背景编辑','按区域调整与主题联动','可视化调试和导出','局部-css-扩展','给整个项目换一种风格'],
    industrial: ['工业导航与背景','选择菜单排列方式','背景图层与菜单状态','调整工业菜单'],
    preferences: ['主题联动','偏好设置权限','按角色生成白名单','将可视化结果发布为项目默认值'],
    api: ['独立组件与插槽','只使用布局外观','单独使用导航'],
    release: ['按需加载与生产打包','如何验证生产依赖','完全不用布局时的清单','排查常见问题','先区分三种需求'],
  }
  const renamed = {
    '菜单与路由': '自动生成',
    '独立组件与插槽': '插槽',
    '将可视化结果发布为项目默认值': '发布新的默认值',
    '第一步-创建布局外壳': '_1-创建布局外壳',
    '第二步-创建可交互的业务页': '_2-创建业务页',
    '第三步-定义路由树': '_3-定义路由树',
    '第四步-注册并验收': '_4-注册并验收',
  }
  for (const [page, headings] of Object.entries(pages)) {
    const match = headings.find(title => '#' + encodeURIComponent(title) === location.hash)
    if (match) {
      location.replace(withBase('/layout/' + page + '.html#' + (renamed[match] || match)))
      return
    }
  }
}
onMounted(() => {
  redirectBookmark()
  window.addEventListener('hashchange', redirectBookmark)
})
onUnmounted(() => window.removeEventListener('hashchange', redirectBookmark))
</script>

# Layout 布局指南

切换下方选项，对比同一个设备列表。点击截图查看原图，或直接查看[路由接入示例](./layout/quick-start.md)、[组件 API](./layout/api.md) 和[配置字段](./layout/config.md)。

<LayoutPreview />

将复制的代码放进 Vue 的 `<script setup lang="ts">`，在模板中使用 `<BasicLayout :config="config" />`。组件导入、菜单数据、标志和设置权限见[完整示例](./layout/quick-start.md#完整接入示例)。

通栏分离使用混合导航、顶部通栏、分离式侧栏和品牌风格。查看[两步图解](./layout/appearance.md#通栏顶栏与分离式侧栏)。

## 布局实验室

在项目根目录运行以下命令，浏览器会打开业务应用的 `/layout`。如果已启动 `npm run dev`，可从应用首页进入布局实验室。

```sh
npm run layout:studio
```

1. 点击齿轮或按 <kbd>Alt</kbd> + <kbd>,</kbd>。默认在右上角，切到顶部导航、混合导航、工业布局或全屏后在右侧悬浮。
2. 在“布局”选择模式，拖动面板左边缘调整宽度。点击面板左下角的“从页面选取配置区域”，再点击页面中的菜单、标题或侧栏即可定位控件。按 <kbd>Esc</kbd> 可取消选取。
3. 普通模式在“外观”调样式，工业模式在“背景”换图。点击调色板打开主题设置。完成后[导出项目配置或 JSON 备份](./layout/preferences.md#如何保存和导入)。

::: tip 文档与应用是两个服务
`npm run docs:dev` 打开阅读站，`npm run layout:studio` 打开可操作的实验室。两个站点的地址都可能以 `/layout` 结尾，请核对终端显示的端口。离线查看本页截图无需启动业务应用。
:::

## 选择接入层级

| 目标                                 | 推荐入口                                                     |
| ------------------------------------ | ------------------------------------------------------------ |
| 新建后台模块，自动生成菜单和标签页   | [BasicLayout 完整示例](./layout/quick-start.md#完整接入示例) |
| 从接口生成菜单、进入详情后保持高亮   | [后台菜单、详情页与缓存](./layout/menus.md)                  |
| 自己管理导航、选择事件和页面内容     | [Layout 与独立导航](./layout/api.md#layout)                  |
| 调整普通侧栏留白、图片、菜单选中样式 | [普通布局外观](./layout/appearance.md)                       |
| 设计标题居中、两侧分组的监控大屏     | [工业导航与背景](./layout/industrial.md)                     |
| 限制用户能改哪些字段、恢复主题       | [偏好设置与主题](./layout/preferences.md)                    |
| 项目不用布局，检查打包结果           | [生产打包与排错](./layout/release.md)                        |

需要将多个工作窗口停靠、拆分或悬浮时，参阅独立的 [DockLayout 工作台](./dock-layout.md)。
