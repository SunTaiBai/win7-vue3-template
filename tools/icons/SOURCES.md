# 本地图标来源

压缩包已随仓库保存，开发和构建无需下载图标。每个文件是 gzip 压缩的 UTF-8 JSON，键为完整图标名，值为独立 SVG。

| 前缀      | 来源                                                                                         |  数量 | 许可                        |
| --------- | -------------------------------------------------------------------------------------------- | ----: | --------------------------- |
| fluent    | [@sicons/fluent](https://www.npmjs.com/package/@sicons/fluent)                               | 10070 | MIT                         |
| ionicons4 | [@sicons/ionicons4](https://www.npmjs.com/package/@sicons/ionicons4)                         |   696 | MIT                         |
| ionicons5 | [@sicons/ionicons5](https://www.npmjs.com/package/@sicons/ionicons5)                         |  1332 | MIT                         |
| ion       | [ionicons 7.4.0](https://www.npmjs.com/package/ionicons/v/7.4.0)                             |  1356 | MIT                         |
| antd      | [@sicons/antd](https://www.npmjs.com/package/@sicons/antd)                                   |   789 | MIT                         |
| fa        | [@sicons/fa](https://www.npmjs.com/package/@sicons/fa)                                       |  1609 | CC BY 4.0                   |
| material  | [@sicons/material](https://www.npmjs.com/package/@sicons/material)                           | 10555 | Apache 2.0                  |
| tabler    | [@sicons/tabler](https://www.npmjs.com/package/@sicons/tabler)                               |  1518 | MIT                         |
| carbon    | [@sicons/carbon](https://www.npmjs.com/package/@sicons/carbon)                               |  1898 | Apache 2.0                  |
| lucide    | [@iconify-json/lucide 1.2.168](https://www.npmjs.com/package/@iconify-json/lucide/v/1.2.168) |  2199 | ISC，含 Feather 的 MIT 声明 |

## 更新资源

1. 从 npm 获取对应版本的压缩包，并校验其 `dist.integrity`。以上 [xicons](https://github.com/07akioni/xicons) 的 `@sicons/*` 包均为 0.13.0。
2. 读取 `@sicons/*` 包根目录的 SVG。文件名按大写缩写与后续单词、小写或数字与大写、字母与数字的边界依次插入连字符，转小写。例如 `Album20Filled` 对应 `fluent:album-20-filled`。保留 Font Awesome 的署名、许可链接和改编说明。Ionicons 7 直接采用 `dist/svg` 中的文件名。Lucide 取 `icons.json` 中未隐藏的 `icons`，用图集宽高作为 viewBox，将 body 包入带 xmlns 的 svg 元素。
3. 检查重名、文件名、SVG 结构和外部引用，按完整名称排序，压缩保存。更新构建配置、对应的 `LICENSE-*.txt` 和图标测试。三个 Ionicons 版本共用 `LICENSE-ionicons.txt`。
