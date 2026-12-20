# JSJ · Vue 3 项目基础架构

单仓库、单应用。首页是可删除的主题实验室，默认跟随系统外观。

## 维护主题

- **调整项目默认值**。打开 [src/config/theme.ts](src/config/theme.ts)，修改默认皮肤、模式、字号、圆角、密度、保存开关或跨皮肤共用的样式。
- **修改一套皮肤**。编辑 [presets](src/theme/presets/) 中的同名文件。[green.ts](src/theme/presets/green.ts) 是最简示例，[blue.ts](src/theme/presets/blue.ts) 提供逐项中文说明。新增皮肤时在 [index.ts](src/theme/presets/index.ts) 注册一次。
- **核对效果**。用新隐私窗口查看交付默认值，已有浏览器可能保存过整套偏好。先运行 `npm test`，再检查浅深模式、弹窗和下拉框。

[主题配置速查与可复制示例](docs/theme-guide.md) · [新页面接入与存储迁移](docs/theme.md)

## 本地启动

在项目根目录用 Windows CMD 执行。已安装依赖时可直接运行第三行。

```bat
node -v && npm -v
npm ci --cache .npm-cache --no-audit --no-fund
npm run dev
```

访问 http://127.0.0.1:5173/ 。生产预览先执行 `npm run build`，再用 `npm run preview` 访问 http://127.0.0.1:4173/ 。端口被占用时以终端输出为准。部署 dist 目录，History 路由需要服务器把前端路径回退到 index.html。

| 用途     | 锁定版本                                                               |
| -------- | ---------------------------------------------------------------------- |
| 运行工具 | Node 18.20.4、npm 10.7.0                                               |
| 框架     | Vue 3.5.38、Vue Router 4.5.1、Pinia 3.0.4                              |
| 构建     | Vite 6.4.6、plugin-vue 5.2.4、TypeScript 5.7.3、vue-tsc 2.2.12         |
| 界面     | Naive UI 2.42.0、Tailwind 3.4.17、PostCSS 8.5.10、Autoprefixer 10.4.27 |
| 检查     | ESLint 9.39.4、typescript-eslint 8.46.4、Prettier 3.5.3                |

完整直依赖见 package.json，传递依赖见 package-lock.json。Node 18 已结束官方维护，ESLint 9 安装时也有停止维护提示。请限制开发服务在本机，定期审查依赖。升级时在独立分支切换到受支持的 Node LTS 和匹配 npm，更新 engines、packageManager、.nvmrc 及锁文件，在目标 Windows 重新执行干净安装、全套检查、生产浏览器矩阵与离线演练。Win7 兼容性需单独确认。

## 工程导航

- build 管理别名和首屏脚本，configs/eslint 分层组织规则，.vscode 提供工作区保存设置。public 原样复制，src/assets 参与打包。
- src/main.ts 调用 bootstrap，plugins 安装 Pinia 和 router，AppProvider 负责中文 Naive UI 上下文。src/config 管理应用与主题默认值，标题来自 .env。
- src/theme 负责计算、适配、应用和存储。stores/modules 保存偏好，composables 提供响应式入口，utils 存放通用函数，styles/index.css 固定样式加载顺序。
- src/components/base 存放基础控件，common 存放公共组合。页面、私有组件和页面类型放到 src/views 下。types 管理项目声明，tests 管理单次回归测试。
- `@/` 指向 src，`~/` 指向仓库根，`#/` 指向 types，只能配合 import type。浏览器代码由 tsconfig.app.json 检查，工具及测试由 tsconfig.node.json 检查。

## 新页面与删除示例

新建 src/views/start/index.vue，写入以下内容。

```vue
<script setup lang="ts">
import { useTheme } from '@/composables/useTheme'

const { dark, setMode } = useTheme()
</script>

<template>
  <button
    class="control bg-primary px-4 text-on-primary"
    @click="setMode(dark ? 'light' : 'dark')"
  >
    切换外观
  </button>
</template>
```

在 src/router/index.ts 的 routes 增加 `{ path: '/start', component: () => import('@/views/start/index.vue'), meta: { title: '起始页' } }`。移除演示时，将原根路由的组件改为新页面，去掉重复的 /start 路由，删除 src/views/home，修改 .env 标题。把 package.json 的 lint:conflicts 和 tests/rules.ts 的示例路径一并换成新页面。保留 AppProvider 和 bootstrap。运行 check、build 后刷新根路由。

## 开发约定

- `npm run lint:fast` 快速检查，`npm run lint` 含类型感知，`npm run lint:fix` 只做规则修复。格式由 `npm run format` 和 `npm run format:check` 管理。保存时使用工作区 TypeScript，关闭重复的 Organize Imports。
- `npm run fix` 依次修复规则与排版。提交前用 `npm run check` 顺序执行 lint、lint:conflicts、format:check、typecheck 和 test。单跑测试用 `npm test`。旧编辑器无法加载 ESLint 9 时保留 CLI 流程。
- Vue 文件按 script setup lang="ts"、template、style 排列。脚本按导入、类型、defineOptions、defineProps、defineEmits、defineModel、defineSlots、Store、Router、组合式函数、常量、响应式数据、计算属性、方法、事件、侦听、生命周期、defineExpose 排列。初始化依赖优先。禁止无理由忽略类型错误。使用 v-html 时记录可信来源与清洗过程。
- EBADENGINE 时检查 `where node`、`where npm` 和版本，核对锁文件。缺少原生包或 ENOTCACHED 按离线指南补齐。主题不生效时检查 HEX 格式、Provider 层级和浏览器存储权限。

[主题扩展](docs/theme.md) · [离线交付](docs/offline.md) · [验收记录](docs/acceptance.md)
