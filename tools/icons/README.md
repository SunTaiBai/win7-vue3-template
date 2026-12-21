# 离线图标

运行 `npm run dev`，打开工作台的「离线图标」或访问 `/icons`。10 套图库共 32,022 个图标，另有 6 个项目内置图标。所有资源和许可已放入仓库，无需安装图标依赖或访问外网。各库的来源、版本和更新方法见 `tools/icons/SOURCES.md`。

- 在顶部输入 `设置`、`闹钟 添加`、`AlarmAddOutlined` 或完整名称 `material:alarm-add-outlined`。点分类可限定图库。悬停、键盘聚焦或使用触屏时，在卡片上快速复制名称、原始 SVG 或 Vue 组件代码。
- 点卡片打开详情，调整尺寸、颜色、旋转和翻转，查看浅色与深色背景上的实际尺寸。菜单、按钮、输入框和标签页按 18px 预览。详情内的「复制组件」会带上当前参数，「复制 SVG」保留原始文件。
- 「相似图标」在本地按名称、常用同义词和样式变体匹配，优先展示其他图库。点击推荐可沿用参数对比，点击「返回」查看上一个。
- 点星标收藏或取消收藏。在已收藏图标的详情中可选择分组，或输入新组名并按回车。清除组名可恢复为未分组。进入「收藏」后可按组筛选。
- 图库和选择器共享当前浏览器同源存储。查看详情、成功复制或在选择器中选中图标时更新「最近使用」，按时间保留 50 个不重复的名称。清空历史不影响收藏。禁用本地存储时仅在当前页面有效。
- 收藏和历史记录仅显示当前索引中存在的图标。它们不参与生产构建，详情页和相似图标检索也仅供开发环境使用。
- 「已引用」展示 `src` 中带引号的完整图标名和 `ICON_NAMES`，包含开发示例，可能包含注释中的名称。查看生产实际输出请检查 `dist/icon-library/index.json`。
- 「内置」展示 `BaseIcon` 使用的 6 个图形，支持用 `base:layers` 等名称在 `AppIcon` 中复用。原有 `BaseIcon` 继续使用内联路径。

| 图库                             | 图标名前缀                                   |
| -------------------------------- | -------------------------------------------- |
| Fluent、Ant Design、Font Awesome | `fluent:`、`antd:`、`fa:`                    |
| Ionicons 4、5、7                 | `ionicons4:`、`ionicons5:`、`ion:`           |
| Material、Tabler、Carbon、Lucide | `material:`、`tabler:`、`carbon:`、`lucide:` |
| 内置、自定义                     | `base:`、`custom:`                           |

## 接入

```vue
<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import IconPicker from '@/components/icons/IconPicker.vue'

const icon = ref('ion:layers-outline')
</script>

<template>
  <IconPicker v-model:value="icon" />
  <AppIcon
    :name="icon"
    :size="20"
  />
  <AppIcon name="tabler:settings" />
</template>
```

后台菜单保存名称字符串。展示组件只请求当前图标文件，使用 CSS 遮罩跟随文字颜色。图标按钮需设置可访问名称。选择器打开时读取索引，按行虚拟滚动，支持英文名称、部分常用中文关键词和样式分类。

## 图标属性

```vue
<AppIcon name="tabler:settings" :size="24" color="primary" :rotate="90" flip="horizontal" />
<AppIcon name="lucide:loader" spin title="加载中" />
<AppIcon :name="menu.icon" fallback="ion:help-circle-outline" />
```

- `size` 默认跟随字号，支持像素数值和 CSS 长度。`color` 默认继承文字颜色，支持 CSS 颜色以及 `primary`、`accent`、`success`、`warning`、`error`、`info`、`secondary`、`foreground`。
- `rotate` 接受顺时针角度，`flip` 可选 `horizontal`、`vertical`、`both`。持续旋转 `spin` 可与两者同时使用，系统偏好减少动态效果时自动停用。
- `title` 为图标提供提示和可访问名称，省略时作为装饰图标。动态名称无效或主图加载失败时显示 `fallback`。备用图标也须随应用发布，写成完整字面量即可。静态名称拼写错误仍会在构建时报告。

## 构建与部署

Vite 插件 `iconLibrary()` 在开发环境提供完整图库。生产构建排除 `/icons` 浏览页和压缩包，扫描最终 JS 中带引号的完整图标名，仅将对应 SVG、精简索引和涉及图库的许可输出到 `dist/icon-library/`。没有引用时不生成该目录。生产环境的 `IconPicker` 只能选择已发布的图标。

把完整名称写入模板或配置，例如 `'tabler:settings'`。动态拼接和后台返回的名称无法可靠推断，按需在启动构建的同一个 PowerShell 会话中补充清单。

```powershell
$env:ICON_NAMES = 'ion:home-outline,lucide:settings'
npm run build
Remove-Item Env:ICON_NAMES
```

- 生产构建会合并清单与代码中的名称并去重，清单中未知名称会报错。将产物部署到本地或内网 HTTP 服务，保留应用基础路径下的 `icon-library/`。
- 后台可任意选图标时，构建后执行 `npx --no-install tsx build/exportIcons.ts`，单独发布生成的 `dist/icon-library/` 到应用同源基础路径下的 `icon-library/`，应用包可排除此目录。更新图库无需重新构建前端。不要使用外部 CDN。
- 也可用 `npx --no-install tsx build/exportIcons.ts ion:home-outline ion:layers-outline` 导出指定清单。命令替换索引，会保留目录下已有的文件。若要求精确控制部署体积，请在空输出目录中执行并列出应用和后台所需的全部图标。
- 按需加载指浏览器只请求实际显示的文件。任意名称在离线环境可用的前提是本地静态服务器备有对应文件。请确保缺失的 SVG 返回 404，索引采用可重新验证的缓存策略。

## 新增自定义图标

将单色 SVG 放到 `tools/icons/custom/pump.svg` 并重启开发服务。选择「自定义」或使用 `custom:pump`。文件名限小写英文、数字和连字符。保留 viewBox 和 xmlns，使用双引号、基本几何元素与内联属性。导入校验会拒绝脚本、外部引用和样式表。仅导入有权使用的素材。

```sh
npx --no-install tsx --test tests/iconLibrary.test.ts
```
