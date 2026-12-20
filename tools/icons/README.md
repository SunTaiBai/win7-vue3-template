# 离线图标

开发时访问 `/icons` 预览并复制名称。图库采用 [Ionicons 7.4.0](https://www.npmjs.com/package/ionicons/v/7.4.0)，共 1,356 个图标。压缩资源来自 npm 包内的 `dist/svg/*.svg`，项目中已附 MIT 许可。使用时无需 npm 安装图标依赖或联网。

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
</template>
```

后台菜单保存名称字符串。展示组件只请求当前图标文件，使用 CSS 遮罩跟随文字颜色。图标按钮需设置可访问名称。选择器打开时读取索引，按行虚拟滚动，支持英文名称、部分常用中文关键词和样式分类。

## 构建与部署

Vite 插件 `iconLibrary()` 在开发环境提供本地图标库。生产构建扫描生成的 JS 中带引号的完整图标名，输出用到的 SVG、索引和许可证到 `dist/icon-library/`。未使用任何图标的项目不会输出图库。运行时拼接名称和后台数据无法静态识别。

- 后台菜单固定时，构建前把所需名称放入环境变量 `ICON_NAMES`，以英文逗号分隔，例如 `ion:home-outline,ion:settings-outline`。构建会合并代码内的图标名，未知名称会报错。
- 后台可任意选图标时，构建后执行 `npx --no-install tsx build/exportIcons.ts`，单独发布生成的 `dist/icon-library/` 到应用同源基础路径下的 `icon-library/`，应用包可排除此目录。更新图库无需重新构建前端。不要使用外部 CDN。
- 也可用 `npx --no-install tsx build/exportIcons.ts ion:home-outline ion:layers-outline` 导出指定清单。命令替换索引，会保留目录下已有的文件。若要求精确控制部署体积，请在空输出目录中执行并列出应用和后台所需的全部图标。
- 按需加载指浏览器只请求实际显示的文件。任意名称在离线环境可用的前提是本地静态服务器备有对应文件。请确保缺失的 SVG 返回 404，索引采用可重新验证的缓存策略。

## 新增自定义图标

将单色 SVG 放到 `tools/icons/custom/pump.svg` 并重启开发服务。选择「自定义」或使用 `custom:pump`。文件名限小写英文、数字和连字符。保留 viewBox 和 xmlns，使用双引号、基本几何元素与内联属性。导入校验会拒绝脚本、外部引用和样式表。仅导入有权使用的素材。

```sh
npx --no-install tsx --test tests/iconLibrary.test.ts
```
