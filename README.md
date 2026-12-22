# JSJ · Vue 3 业务开发模板

开发前先阅读[代码更改约定](./代码更改约定.md)，了解 Win7 开发环境、Chromium 72 兼容要求和提交前检查。

## 本地启动

项目使用 Node 18.20.4 和 npm 10.7.0。已有依赖时直接运行 `npm run dev`。

首次运行时，在项目根目录用 Windows CMD 执行以下命令。

```bat
node -v && npm -v
npm ci --cache .npm-cache --no-audit --no-fund
npm run dev
```

访问 http://127.0.0.1:5173/ 。生产预览先执行 `npm run build`，再用 `npm run preview` 访问 http://127.0.0.1:4173/ 。端口被占用时以终端输出为准。部署 dist 目录，History 路由需要服务器把前端路径回退到 index.html。

## 文档站

在项目根目录运行 `npm run docs:dev` 启动 VitePress，默认打开地址为 `http://localhost:5186/`，端口占用时以终端输出为准。直接编辑 `docs/` 下的 Markdown 文件即可预览修改，新增页面时同步更新 `docs/.vitepress/config.mjs` 的侧边栏。

运行 `npm run docs:build` 生成静态站点到 `docs/.vitepress/dist/`，再用 `npm run docs:preview` 本地预览。文档站与业务应用独立构建。

## 日常开发

新增一个简单页面只需创建 `src/views/模块名/index.vue`，再到 [路由列表](src/router/index.ts) 添加一条记录。[业务开发指南](docs/development.md)提供可复制的页面和路由示例。

| 任务                     | 入口                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------ |
| 写页面、私有组件或接口   | [src/views](src/views/) 下的对应模块                                                 |
| 复用业务组件、接口和逻辑 | [components](src/components/)、[api](src/api/)、[hooks](src/hooks/)                  |
| 调整布局、共享状态和工具 | [layouts](src/layouts/)、[stores](src/stores/)、[utils](src/utils/)                  |
| 改应用标题、启动默认值   | [.env](.env)、[theme.ts](src/config/theme.ts)                                        |
| 改所有皮肤的公共样式     | [themes/common.ts](src/config/themes/common.ts)                                      |
| 只改单套皮肤             | [themes](src/config/themes/) 下的同名文件，例如 [blue.ts](src/config/themes/blue.ts) |
| 使用框架组件或主题能力   | 从 [@/core](src/core/index.ts) 导入，如 `import { useTheme } from '@/core'`          |

首页 `/` 是项目导航。开发时可进入布局实验室 `/layout`，点击齿轮或按 `Alt + ,` 打开偏好设置。布局实验室仅在开发模式下出现。

开发模式下进入[拖拽布局实验室](docs/dock-layout.md) `/dock`，可体验悬浮组合、标签停靠、交点缩放和布局方案。业务接入示例见[路由注册](docs/dock-layout.md#在路由里注册)和[初始布局](docs/dock-layout.md#手动注册和初始布局)。

运行 `npm run docs:dev`，在[布局设计器](docs/layout/designer.md)中实时预览、编辑 JSON、查询 API 和下载配置。路由接入 `AppLayout` 后，只需替换 [src/config/layout.ts](src/config/layout.ts) 即可更换布局。详见 [Layout 布局指南](docs/layout.md)。可直接阅读[完整接入示例](docs/layout/quick-start.md)、[菜单与缓存](docs/layout/menus.md)、[外观设置](docs/layout/appearance.md)、[工业导航](docs/layout/industrial.md)、[主题和权限](docs/layout/preferences.md)、[组件 API](docs/layout/api.md) 与[配置 API](docs/layout/config.md)。未使用布局的项目可执行 `npm run layout:check-bundle` [检查生产依赖](docs/layout/release.md)。

从首页进入[主题实验室](docs/theme-guide.md) `/theme`，左侧可编辑基础设置、项目样式和 Naive UI 变量，右侧可切换自定义组件和 Naive UI 组件预览。搜索支持组件名、变量名和中文说明。

要随包交付，基础设置用“复制主题默认值”替换 [theme.ts](src/config/theme.ts) 两条标记之间的 6 行。高级设置用“导出变量”替换 [variables.json](src/config/themes/variables.json)。保存后重新打包，在新隐私窗口检查效果。

## 提交前检查

```bat
npm run check
npm run build
```

[主题配置速查](docs/theme-guide.md) · [基础架构维护](docs/architecture.md) · [主题内部实现](docs/theme.md) · [离线交付](docs/offline.md) · [验收记录](docs/acceptance.md)
