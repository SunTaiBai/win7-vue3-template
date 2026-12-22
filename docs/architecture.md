# 基础架构维护

日常业务工作从[业务开发指南](development.md)开始。修改启动流程、主题算法或工程规则时再查本页。

## 启动与依赖方向

1. [首屏插件](../build/firstPaint.ts)打包 `src/core/theme/first.ts`，在应用加载前恢复主题背景。皮肤文件直接从 `../../core/theme/define` 导入校验函数，避免首屏脚本引入 Vue 组件和注册表循环依赖。
2. [main.ts](../src/main.ts) 调用 [bootstrap](../src/core/bootstrap.ts)，由 [plugins](../src/core/plugins/index.ts) 安装 Pinia、创建路由并处理页面标题。业务只维护 [routes](../src/router/index.ts)，组件内通过 Vue Router 的 `useRouter()` 导航。
3. [App.vue](../src/App.vue) 保留全局 Provider 与 RouterView。页面按需加载，通过 [@/core](../src/core/index.ts) 使用公共组件、主题和工具。框架内部引用具体实现文件，避免从统一出口反向导入自身。
4. 主题选择由 `core/stores` 管理，`core/composables` 向页面提供响应式接口。主题引擎计算结果分别交给 Naive UI 和 CSS，样式顺序由 [styles/index.css](../src/core/styles/index.css) 管理。修改算法或升级组件库时参见[主题内部实现](theme.md)。

## 旧代码迁移

| 原位置或导入                                             | 现在使用                                                                                                                                                   |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/theme/presets`                                      | [src/config/themes](../src/config/themes/)，注册键保持不变                                                                                                 |
| `src/config/theme.ts` 中的 `components`、`light`、`dark` | 按原层级移到 [themes/common.ts](../src/config/themes/common.ts)，无需注册                                                                                  |
| `@/composables/useTheme`、`@/composables/useTableTheme`  | `import { useTheme, useTableTheme } from '@/core'`                                                                                                         |
| `BaseIcon`、`ModeSwitch` 的组件路径及 `@/utils/cn`       | `import { BaseIcon, ModeSwitch, cn } from '@/core'`                                                                                                        |
| `src/theme`、`src/styles`、`src/stores/modules/theme.ts` | `src/core/theme`、`src/core/styles`、`src/core/stores/theme.ts`                                                                                            |
| 主题设置与表格预览                                       | [ThemePanel](../src/components/ThemePanel.vue) 供主题实验室和偏好弹窗共用，[PreviewTable](../src/views/theme/components/PreviewTable.vue) 保留在主题实验室 |

业务目录的职责见[文件放在哪里](development.md#文件放在哪里)。`@/` 指向 src，`~/` 指向仓库根，`#/` 指向 types，仅供类型导入。别名在 [构建配置](../build/aliases.ts) 和 [TypeScript 配置](../tsconfig.json) 中保持一致。浏览器代码由 tsconfig.app.json 检查，工具及测试由 tsconfig.node.json 检查。

## VS Code 和工程配置

[工作区设置](../.vscode/settings.json)默认收起文件嵌套。展开 `package.json` 找到锁文件与 Node、npm 版本配置，展开 `tsconfig.json` 找到分环境配置，展开 `vite.config.ts` 找到 Tailwind 与 PostCSS，展开 `eslint.config.js` 找到格式化相关配置，展开 `.gitignore` 找到 `.gitattributes`。ESLint 分层规则位于 `configs/eslint`。

资源管理器隐藏根目录的 `node_modules`、`dist`、`.npm-cache`。需要查看时可在终端运行 `Get-ChildItem -Force`，或将对应的 `files.exclude` 值改为 `false`。关闭嵌套可将 `explorer.fileNesting.enabled` 设为 `false`。这些设置不移动磁盘文件，也不改变 Git 跟踪状态。

## 运行环境

| 用途     | 锁定版本                                                               |
| -------- | ---------------------------------------------------------------------- |
| 运行工具 | Node 18.20.4、npm 10.7.0                                               |
| 框架     | Vue 3.5.38、Vue Router 4.5.1、Pinia 3.0.4                              |
| 构建     | Vite 5.4.21、plugin-vue 5.2.4、TypeScript 5.7.3、vue-tsc 2.2.12        |
| 构建依赖 | esbuild 0.21.5、tsx 4.16.5、@rollup/wasm-node 4.71.1                   |
| 界面     | Naive UI 2.42.0、Tailwind 3.4.17、PostCSS 8.5.10、Autoprefixer 10.4.27 |
| 检查     | ESLint 9.39.4、typescript-eslint 8.46.4、Prettier 3.5.3                |

为适配 Win7 开发机，Vite 与 VitePress 共用 Vite 5，tsx 与 Vite 共用 esbuild 0.21.5。`package.json` 的 `overrides` 把 Rollup 指向 WASM 发行包，避免加载 Rollup 的平台原生模块。升级这些依赖时，按[离线安装与排错](offline.md)复核依赖树、开发服务和生产构建。

浏览器最低目标为 Chromium 72。`build/browser.ts` 统一应用、首屏脚本、文档站和独立预览的构建目标，`package.json` 中的 Browserslist 同步维护。`src/core/browser.ts` 按需加载本地运行时补丁，首屏内联脚本在它之前执行，须独立兼容旧内核。

完整直依赖见 package.json，传递依赖见 package-lock.json。Node 18 已结束官方维护，ESLint 9 安装时也有停止维护提示。请限制开发服务在本机，定期审查依赖。升级时在独立分支切换到受支持的 Node LTS 和匹配 npm，更新 engines、packageManager、.nvmrc 及锁文件，在目标 Windows 重新执行干净安装、全套检查、生产浏览器矩阵与离线演练。Win7 兼容性需单独确认。

## 开发约定

- `npm run lint:fast` 快速检查，`npm run lint` 含类型感知，`npm run lint:fix` 只做规则修复。格式由 `npm run format` 和 `npm run format:check` 管理。保存时使用工作区 TypeScript，关闭重复的 Organize Imports。
- `npm run fix` 依次修复规则与排版。提交前用 `npm run check` 顺序执行 lint、lint:conflicts、format:check、typecheck 和 test。单跑测试用 `npm test`。旧编辑器无法加载 ESLint 9 时保留 CLI 流程。
- Vue 文件按 script setup lang="ts"、template、style 排列。脚本按导入、类型、defineOptions、defineProps、defineEmits、defineModel、defineSlots、Store、Router、组合式函数、常量、响应式数据、计算属性、方法、事件、侦听、生命周期、defineExpose 排列。初始化依赖优先。禁止无理由忽略类型错误。使用 v-html 时记录可信来源与清洗过程。
- EBADENGINE 时检查 `where node`、`where npm` 和版本，核对锁文件。缺少原生包或 ENOTCACHED 按离线指南补齐。主题不生效时检查 HEX 格式、Provider 层级和浏览器存储权限。
