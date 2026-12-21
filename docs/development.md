# 业务开发指南

创建一个可以切换明暗模式的页面，将它注册到 `/start`，再按需接入布局和接口。如果还没有启动项目，请先看[快速开始](./getting-started.md)。

## 从一个页面开始

在 `src/views/start/index.vue` 中写入以下内容。普通控件直接从 Naive UI 导入，主题由应用统一提供。

```vue
<script setup lang="ts">
import { NButton } from 'naive-ui'

import { useTheme } from '@/core'

const { dark, setMode } = useTheme()
</script>

<template>
  <main class="min-h-screen bg-background p-5 text-foreground">
    <NButton
      type="primary"
      @click="setMode(dark ? 'light' : 'dark')"
    >
      {{ dark ? '切换到浅色' : '切换到深色' }}
    </NButton>
  </main>
</template>
```

在 [路由列表](../src/router/index.ts) 的 `routes` 数组里追加一项。打开 `/start`，确认浏览器标题更新，点击按钮验证换肤。

```ts
{ path: '/start', component: () => import('@/views/start/index.vue'), meta: { title: '起始页' } },
```

要用新页面替换演示首页，直接把原来 `/` 的组件改为上述导入，保留 `meta: { title }`，再从根目录的 `.env` 修改 `VITE_APP_TITLE` 并重启开发服务。按需删除重复的 `/start` 路由。主题实验室单独使用 `/theme` 路由，保留页面和组件覆盖测试。部署时让服务器将前端路由回退到 `index.html`，并实际刷新一次子页面。

## 接入现有组件

- 需要固定顶栏、菜单和多页签时，可[接入路由布局](./layout/quick-start.md)。想先比较效果，查看[布局截图与可复制配置](./layout.md)。
- 需要在同一工作区组合、停靠和跨屏拖动面板时，复制 [DockLayout 接入示例](./dock-layout.md#手动注册和初始布局)，再按需选择[自由布局或固定中心](./dock-layout.md#自由布局和固定中心)。
- 选择菜单图标、按名称渲染或给离线项目补充 SVG，查看[离线图标](./icons.md)。

## 文件放在哪里

简单页面只需要 `index.vue`。随着功能增加，再按需添加下列文件。可参考[主题实验室模块](../src/views/theme/)。

```text
src/views/system/user/
  index.vue                页面入口
  components/UserForm.vue  当前页面使用的表单
  hooks/useUserList.ts     列表查询、分页与加载状态
  api.ts                   当前模块的请求
  types.ts                 数据与表单类型
  constants.ts             状态选项等常量
```

多处复用时，将组件、请求、组合函数、纯工具分别移入 `src/components`、`src/api`、`src/hooks`、`src/utils`。跨页面共享的 Pinia Store 放在 `src/stores`，公共布局放在 `src/layouts`。打包资源放在 `src/assets`，需要原样复制的文件放在 `public`。空目录中的 `.gitkeep` 仅用于让 Git 保留目录，添加实际文件后可以移除。

## 接口与公共能力

项目未绑定后端或请求库。下例假设后端提供同源 JSON 接口，路径按实际服务调整。在模块的 `api.ts` 中封装请求，页面通过 `import { loadUsers } from './api'` 调用并处理加载及失败状态。

```ts
export async function loadUsers(): Promise<unknown> {
  const response = await fetch('/api/users')
  if (!response.ok) {
    throw new Error(`用户列表加载失败（${response.status}）`)
  }
  return response.json()
}
```

根据后端契约校验返回数据后再用于渲染。模块内用相对路径，跨模块通过 `@/` 引用 `src` 下的文件。

| 需求                             | 从 `@/core` 导入                                           |
| -------------------------------- | ---------------------------------------------------------- |
| 读取外观、切换主题、恢复默认     | `useTheme`                                                 |
| 表格选中行背景                   | `useTableTheme`，详见[组件接入](theme.md#新页面的组件接入) |
| 图标与外观切换控件               | `BaseIcon`、`ModeSwitch`                                   |
| 合并 Tailwind 类名、读取图表配色 | `cn`、`chartColors`                                        |

日常改色请看[主题配置速查](theme-guide.md)。提交前执行 `npm run check` 和 `npm run build`。
