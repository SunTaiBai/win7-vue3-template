/**
 * @file 构建时的项目路径别名。
 * @author SGJ
 */
import { fileURLToPath } from 'node:url'
/** 将源码、声明和项目根目录别名解析为绝对路径。 */
export const alias = Object.fromEntries(
  Object.entries({ '@': 'src', '#': 'types', '~': '.' }).map(([key, path]) => [
    key,
    fileURLToPath(new URL(`../${path}`, import.meta.url)),
  ]),
)
