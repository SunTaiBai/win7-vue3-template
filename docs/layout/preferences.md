# 偏好设置与主题

`config` 负责进入页面时的布局，`preferences` 决定用户能改哪些值。只想在开发阶段设计布局，可用实验室导出配置，在业务页面省略 `preferences`。

## 如何保存和导入

在应用的 `/layout` 按 <kbd>Alt</kbd> + <kbd>,</kbd>，修改任意设置后点右下角 **导出配置**。下次想继续调整时选 **JSON 备份**。

<figure class="layout-shot"><img src="/layout-demo/save.png" alt="导出配置菜单包括可重新导入的 JSON 备份、布局配置和项目外观" width="384" height="236" /></figure>

| 目的               | 选择      | 之后怎么用                                                                                 |
| ------------------ | --------- | ------------------------------------------------------------------------------------------ |
| 留一份可恢复的草稿 | JSON 备份 | 用“导入 JSON”选中 `layout.config.json`，恢复该模式                                         |
| 提交业务布局       | 布局配置  | 把 `layout.config.ts` 放到业务模块，导入 `layoutConfig` 并传给 `:config`。也可点“复制 TS”  |
| 给项目换肤         | 项目外观  | 核对差异后合入 `src/config/layoutStyle.ts`。仅普通模式提供，不改变顶栏位置、菜单数据或权限 |

```vue
<script setup lang="ts">
import BasicLayout from '@/layouts/BasicLayout.vue'
import { layoutConfig } from './layout.config'
</script>

<template>
  <BasicLayout :config="layoutConfig" />
</template>
```

::: warning 导出范围
TS 和 JSON 保存当前模式的布局快照，包含已生效的结构默认值。路由、菜单树、项目基础外观、其他模式草稿、用户权限和主题偏好需要另行交付。只导入可信的 JSON 文件，导入时布局模式也要在允许范围内。普通外观的本地图片会嵌入导出文件，含临时图片的整组背景在刷新后不保留。
:::

“高级”提供配置代码和恢复项目配置。有 `storageKey` 且会话存储可用时，可以在这里模拟不同分辨率。想撤回一次操作用“撤销”，最多记录 30 步。“重置当前模式”只删当前模式草稿，确认“恢复项目配置”会清除所有模式草稿与撤销历史，保留主题。

## 偏好设置权限

将 `preferences` 传给 `BasicLayout` 即可，无需额外挂载面板。默认关闭。开启后点击齿轮或按 `Alt + ,`。侧边导航的入口位于默认顶栏，其他模式、隐藏顶栏或自定义 `#header` 时使用右侧悬浮入口。

| 传入方式                                                          | 实际能力                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------- |
| 省略、`:preferences="false"` 或 `:preferences="{ allow: [] }"`    | 无布局齿轮、快捷键和布局偏好存储读写                    |
| `:preferences="true"`                                             | 全部开放，布局草稿只保存在当前实例。布尔值请用 `:` 绑定 |
| `:preferences="{ allow: ['content.padding', 'tabbar.enabled'] }"` | 只开放内容留白和标签栏开关                              |
| `:preferences="{ allow: ['mode'], modes: ['sidebar', 'mixed'] }"` | 可在侧边和混合导航间切换                                |
| `:preferences="{ allow: ['theme'] }"`                             | 只提供主题面板入口，不细分主题变量权限                  |
| `:preferences="{ allow: 'all', storageKey: 'ops:layout:v1' }"`    | 全部功能、当前标签页保存，保存成功时支持分辨率预览      |

### 按角色生成白名单

下面的函数可放在业务模块内。用当前用户的实际角色和稳定用户标识生成参数，登录用户发生变化时重新计算并传给 `:preferences`。

```ts
import type { Preferences } from '@/layouts'

export function preferencesFor(
  role: 'viewer' | 'operator' | 'designer',
  userId: string,
): Preferences {
  if (role === 'viewer') return false
  const storageKey = `ops:layout:v1:${userId}:${role}`
  if (role === 'designer') return { allow: 'all', storageKey }
  return {
    allow: ['mode', 'content.padding', 'sidebar.width', 'theme'],
    modes: ['sidebar', 'mixed'],
    storageKey,
  }
}
```

**授权规则**见 [access.ts](../../src/layouts/preferences/access.ts) 和 [SettingsDrawer.vue](../../src/layouts/preferences/SettingsDrawer.vue)。

- `allow` 按完整路径或父路径匹配。`brand.title` 仅开放标题，`brand` 覆盖标题组，`menu.item` 覆盖菜单项子字段。路径采用英文配置键，控件清单见 [fields.ts](../../src/layouts/preferences/fields.ts)。字段允许写入也要满足显示条件，例如打开缓存才显示缓存上限，侧栏宽度只在有侧栏的模式显示。
- `mode` 允许切换模式，`modes` 约束候选范围。只传 `modes` 不授予切换权。若允许切换且初始模式不在非空候选集合内，将回退到内置顺序中的首个可用项。固定模式时应直接设置 `config.mode` 并去掉 `mode` 授权。
- 工业背景图层统一由 `background` 控制，只有工业布局显示背景面板。仅开放 `menu`、`brand` 或 `header.background` 都无法开放工业背景编辑。若希望修改工业菜单各状态的文字和透明度，需同时授权相应菜单字段，例如 `allow: ['background', 'menu.item']`。普通布局按 `appearance` 下的字段独立授权。
- `allow: ['header.placement', 'sidebar.detached']` 仅开放顶栏位置和分离式侧栏。`appearance.sidebar.background.color` 仅允许调纯色，`appearance.sidebar.background` 开放整个背景编辑器。顶部菜单选中背景用 `appearance.topMenu.active.background`，仅深色时用 `appearance.dark.topMenu.active.background`。若只想开放部分字段，请避免同时授予其父路径。
- `allow: 'all'` 或布尔值 `true` 才提供高级页、页面拾取、导入和导出。即使穷举所有普通字段也不会获得高级能力。想限制用户修改范围时请使用白名单，避免授予全量配置导入能力。
- 读取已保存草稿时会按当前权限重新筛选。切换存储键或业务初始模式会重新读取对应草稿。建议键名包含应用、版本和用户标识。会话存储不可用时本次仍可编辑，刷新可能丢失。
- 权限控制的是布局编辑界面。它不会限制独立的 `/theme` 页面、业务路由或后端接口。向不同角色交付时还要分别处理这些入口。

## 发布新的默认值

1. 先在实验室调整，导出布局配置，提交前检查图片路径和实际部署环境。
2. 在业务路由上使用该配置，按角色传入 `preferences`。切换角色时更换带角色和用户标识的存储键，避免不同账号复用草稿。
3. 用户仍看到旧值时，先尝试“重置当前模式”。全员升级可调整 `storageKey` 版本。对主题颜色还要检查当前主题是否有个人覆盖。

## 主题联动

[layoutThemes.ts](../../src/config/layoutThemes.ts) 决定哪些模式使用独立主题。[工业蓝皮肤](../../src/config/themes/industrial.ts) 定义颜色，[主题注册表](../../src/config/themes/index.ts) 提供可选键名。进入工业模式时，布局通过应用提供的主题入口切换当前作用域。根节点 CSS 变量、Naive UI 组件和主题面板都读取同一份结果。

若要让顶部导航也拥有独立主题，取消示例中第二项的注释。若要所有模式都跟随全局偏好，将映射改为 `{}` 并保留类型声明。

```ts
import type { PreferenceOverrides } from '@/core/theme/preferences'
import type { LayoutMode } from '@/layouts/types'

export const layoutThemes: Partial<Record<LayoutMode, PreferenceOverrides>> = {
  industrial: { preset: 'industrial', mode: 'dark' },
  // horizontal: { preset: 'blue', mode: 'system', radius: 8 },
}
```

1. 未配置独立映射的模式使用全局偏好。全局初始值在 [theme.ts](../../src/config/theme.ts)。
2. 独立模式以项目默认值为基础，叠加本模式映射，再叠加本模式保存的个人修改。全局个人主色不会覆盖工业默认色。切换皮肤会清除自定义主色。
3. 设置 `allow: ['theme']` 可在抽屉中打开主题面板。关闭入口仍会应用已配置的主题映射。主题作用于当前应用，多个独立布局同时挂载时，最近进入的作用域优先。
4. 切换布局、卸载或被 `KeepAlive` 暂存时释放当前作用域，恢复上一个主题。再次进入时读取该模式自己的偏好。单独挂载到未提供主题入口的 Vue 应用时，布局不会主动切换主题。
5. 调整底色、卡片、弹窗、边框等可编辑皮肤文件，调整菜单文字、标题切片或图片位置则修改布局配置。切换主题不会自动替换图片或覆盖显式指定的文字颜色。深色图片配浅色主题时，请同时检查文字对比度。

| 数据                     | 保存位置                                        | 恢复方式                                         |
| ------------------------ | ----------------------------------------------- | ------------------------------------------------ |
| 全局主题                 | `localStorage` 的 `jsj:theme`                   | 全局主题作用域下调用 `useTheme().resetTheme()`   |
| 工业主题                 | `localStorage` 的 `jsj:theme:layout:industrial` | 工业布局生效时调用同一重置方法，仅清除当前作用域 |
| 布局各模式草稿           | `sessionStorage` 的 `preferences.storageKey`    | “重置当前模式”或“高级 → 恢复项目配置”            |
| 标签、页面实例、撤销历史 | 当前组件内存                                    | 整页刷新或销毁相应实例                           |

`theme.ts` 的 `persist: false` 可关闭主题持久化。布局的 `storageKey` 无法更改主题存储键，同一站点的多个工业布局默认共享工业主题。修改布局预设后仍看到旧值时，先检查是否有对应的个人覆盖。关于高级主题变量可继续阅读[主题使用指南](../theme-guide.md)。
