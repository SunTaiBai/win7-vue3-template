# DockLayout 代码导航

业务页面从 `@/components/DockLayout` 引入组件、组合式函数和类型。接入示例见[使用指南](../../../docs/dock-layout.md)。

## 入口

- `index.ts` 定义公开导出，`types.ts` 定义面板、布局快照及存储协议。
- `DockLayout.vue` 创建一个工作台，挂载主副屏画布。面板由同一个 Vue 组件树管理，跨窗口移动时通过 Teleport 更换挂载位置。
- `workspace/controller.ts` 组装内部控制器。`workspace/api.ts` 定义组件引用、`useDockLayout()` 和菜单回调共用的公开方法。
- [菜单、副屏与默认布局](../../../docs/dock-layout/integration.md)包含运行示例。[实验室默认 JSON](../../views/dock-lab/default-layout.json)和[注册表](../../views/dock-lab/panels.ts)与文档示例共用。

## 按功能找代码

| 需要修改                                  | 所在文件                                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| 标签组合、分屏、拆分、停靠树遍历          | `layout/tree.ts`                                                                         |
| 最小尺寸、分隔线、交叉点和浮窗边界        | `layout/geometry.ts`                                                                     |
| 导入校验、旧布局兼容                      | `layout/validate.ts`                                                                     |
| 初始布局、固定中心、锁定、提交和撤销重做  | `workspace/store.ts`                                                                     |
| 保存、恢复、命名方案与用户隔离            | `workspace/persistence.ts`                                                               |
| 手动注册、路由注册与懒加载                | `panels/registry.ts`                                                                     |
| 菜单选项、业务操作和公开方法的映射        | `controls/menu.ts`、`panels/commands.ts`、`workspace/api.ts`                             |
| 打开、激活、刷新和最大化                  | `panels/actions.ts`                                                                      |
| 操作权限、关闭检查、整组关闭              | `panels/access.ts`                                                                       |
| 面板挂载、尺寸、联动组和 `useDockPanel()` | `panels/PanelBody.vue`、`panels/panel.ts`                                                |
| 悬浮、停靠、最小化与自动隐藏              | `windows/placement.ts`                                                                   |
| 弹出、收回和关闭副屏后如何处理面板        | `windows/actions.ts`                                                                     |
| 浏览器窗口句柄、样式同步与监听清理        | `windows/popout.ts`                                                                      |
| 画布、浮层、窄屏及可见面板计算            | `canvas/DockCanvas.vue`、`canvas/surface.ts`                                             |
| 标签栏、拖动手柄、单个与整组关闭按钮      | `canvas/DockTabBar.vue`                                                                  |
| 添加组件抽屉、右键菜单、顶部工具栏        | `controls/DockLibrary.vue`、`controls/DockMenu.vue`、`controls/DockToolbar.vue`          |
| 拖动预览、原生跨窗口事件、拖动数据类型    | `interactions/gesture.ts`、`interactions/types.ts`                                       |
| 指针跟踪、取消、拖分隔线或浮窗缩放        | `interactions/pointer.ts`                                                                |
| 落点判定、标签排序与松手放置              | `interactions/targets.ts`                                                                |
| 跨窗口拖动自由浮窗时的显示与裁剪          | `interactions/floatDrag.ts`                                                              |
| 公共样式                                  | `styles/` 下按画布、标签栏、交互、菜单和响应式布局拆分，在 `DockLayout.vue` 中按顺序加载 |

## 修改时的边界

- `layout/` 只处理布局数据和几何计算，不持有 Vue 实例、DOM 或浏览器窗口。
- 面板和窗口操作通过工作台的 `edit` 或 `commit` 更新快照。连续缩放在松手时提交一次，取消时恢复起始快照。
- `workspace(root, screens)` 创建布局。副屏根的 Frame ID 与副屏 ID 相同，浮窗通过 `host` 归属副屏，即使没有分区也保留副屏记录。
- 同一工作台的所有画布共享控制器。联动数据和浏览器窗口句柄只保存在当前会话中，不写进 `DockState`。

布局测试见 [tests/dock.ts](../../../tests/dock.ts)。手动验证可打开开发路由 `/dock`，也可使用文档中的[拖拽操作示例](../../../docs/dock-layout/drag.md)和[联动组示例](../../../docs/dock-layout/linkage.md)。
