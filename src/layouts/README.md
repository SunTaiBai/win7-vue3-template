# Layout 源码导航

项目使用 `AppLayout` 时，修改默认模式、菜单外观、主题和偏好权限，先看 [src/config/layout.ts](../config/layout.ts)。路由接入与示例见 [快速开始](../../docs/layout/quick-start.md)。

## 选择入口

| 需要的能力                 | 从这里读起                                                                                                     |
| -------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 项目路由使用统一配置       | [AppLayout.vue](AppLayout.vue) 根据 `preferences` 选择加载分支                                                 |
| 路由、标签页和可选偏好设置 | [BasicLayout.vue](BasicLayout.vue) 管理设置入口，首次打开时加载抽屉                                            |
| 仅接入路由和标签页         | [RouterLayout.vue](RouterLayout.vue) 生成菜单、处理页面缓存                                                    |
| 自己管理页面和导航         | [Layout.vue](Layout.vue) 负责布局、插槽和主题作用域，[LayoutNavigation.vue](LayoutNavigation.vue) 负责顶栏编排 |

业务代码通过 `@/layouts/AppLayout.vue` 使用项目入口，独立组件和类型从 [@/layouts](index.ts) 按名导入。生成的配置通过 [project.ts](project.ts) 引入 `defineLayout`，不依赖抽屉组件。

## 按改动找文件

| 要改什么                         | 实现位置                                                                                                                                 |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 配置类型、默认值、模式约束       | [types.ts](types.ts) · [config/index.ts](config/index.ts) · [config/modes.ts](config/modes.ts)                                           |
| 分组、菜单交互、标题             | [navigation/menus.ts](navigation/menus.ts) · [LayoutMenu.vue](navigation/LayoutMenu.vue) · [LayoutBrand.vue](navigation/LayoutBrand.vue) |
| 路由转菜单、标签状态、标签渲染   | [router/routes.ts](router/routes.ts) · [useTabs.ts](router/useTabs.ts) · [LayoutTabs.vue](router/LayoutTabs.vue)                         |
| 普通外观预设、主题变量、菜单继承 | [styles/presets.ts](styles/presets.ts) · [resolve.ts](styles/resolve.ts) · [menu.ts](styles/menu.ts)                                     |
| 背景合并、图层渲染、工业素材     | [styles/paint.ts](styles/paint.ts) · [LayoutBackground.vue](styles/LayoutBackground.vue) · [art/index.ts](art/index.ts)                  |

## 维护偏好设置

- [access.ts](preferences/access.ts) 管理授权，[usePreferences.ts](preferences/usePreferences.ts) 管理偏好状态，[bridge.ts](preferences/bridge.ts) 连接外部编辑器。
- [drawer/](preferences/drawer/) 管理抽屉交互、样式和页面选取。[editor/](preferences/editor/) 管理草稿更新、备份恢复和配置导出。
- 新增布局、导航或标题字段，先在 [fields/definitions.ts](preferences/fields/definitions.ts) 定义控件，再在 [fields/sections.ts](preferences/fields/sections.ts) 配置分组、可见条件和回显。抽屉和[文档字段表](../../docs/.vitepress/components/LayoutFields.vue) 共用这套规则。
- 普通外观分组见 [appearance/groups.ts](preferences/appearance/groups.ts)，工业背景可编辑区域见 [industrial/layers.ts](preferences/industrial/layers.ts)。实际渲染逻辑留在布局层，避免核心组件反向加载编辑面板。

## 验证

- `npm run layout:check` 检查类型、布局行为、权限和配置导出。
- `npm run layout:check-bundle` 检查未接入布局时的构建产物。
- `npm run layout:studio` 打开交互演示。修改字段或导出时，再用 `npm run docs:build` 验证文档。
