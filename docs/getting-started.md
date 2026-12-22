# 快速开始

在本地启动 JSJ，打开示例页面，再创建自己的业务路由。

## 准备环境

| 工具    | 版本      |
| ------- | --------- |
| Node.js | `18.20.4` |
| npm     | `10.7.0`  |

## 启动项目

在项目根目录执行以下命令。

```shell
npm ci --cache .npm-cache --no-audit --no-fund
npm run dev
```

::: tip 提示
已有依赖时可以直接运行 `npm run dev`。断网环境请按[离线安装步骤](./offline.md)准备缓存。
:::

## Win7 开发机与 VS Code 1.70.2

在已能运行 Node 18.20.4 的环境中，将含 `package.json` 的项目根目录单独打开。使用 Vue Language Features (Volar) 和 TypeScript Vue Plugin 各 1.8.17、ESLint 2.4.2、Prettier 10.4.0、Tailwind CSS IntelliSense 0.12.18、EditorConfig 0.16.4。离线安装时，在日常使用的 VS Code 窗口通过扩展面板的“从 VSIX 安装”选择对应文件。

1. **选择工作区 TypeScript 5.7.3**。如果已安装离线包中的本地辅助扩展 `jsj-local.jsj-workspace-sdk` 1.0.0，它会在首次打开已信任且带有 `.vscode/jsj-sdk.json` 的项目时操作两个版本菜单。等待选择结束再输入。没有辅助扩展时，在 `.ts` 文件执行 `TypeScript: Select TypeScript Version...`，再在 `.vue` 文件执行 `Volar: Select TypeScript Version...`，两次都选 `Use Workspace Version`。
2. **检查 ESLint 运行环境**。工作区设置 `eslint.runtime` 为 `node`。在“输出 → ESLint”确认服务使用 Node 18.20.4。若看到内置的 16.13.2 或 `structuredClone is not defined`，请检查 `where.exe node`，从能运行目标 Node 的终端重新启动 VS Code。ESLint 2.4.2 通过 `eslint.experimental.useFlatConfig` 读取项目规则。
3. **验证保存**。在 TS 和 Vue 文件按 `Ctrl+S`，Prettier 负责格式化，ESLint 负责自动修复及导入排序。为缩短保存时间，工作区关闭 Volar 代码操作和内置导入整理，编辑器使用 `configs/eslint/fast.js`。提交前运行 `npm run check`，覆盖依赖类型信息的规则和完整类型检查。

## 验证页面

在浏览器打开终端输出的地址，默认是 `http://127.0.0.1:5173/`。看到「JSJ 工作台」后，进入「布局实验室」，点击左侧菜单切换页面，确认地址和标签页同步更新。

文档站和业务应用可以同时运行。在另一个终端执行 `npm run docs:dev`，打开 `http://localhost:5186/`。如果端口被占用，以终端显示的地址为准。

## 下一步

- [创建业务页面](./development.md)并注册 `/start` 路由，试用明暗模式切换。
- [对比页面布局](./layout.md)，为多页签后台选择导航结构。
- [接入拖拽工作台](./dock-layout.md)，将多个业务面板放进同一个工作区。
- [调试和发布主题](./theme-guide.md)，把实验室中的设置应用到项目。
