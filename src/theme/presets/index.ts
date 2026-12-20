import blue from './blue'
import green from './green'
import orange from './orange'
import purple from './purple'

// 新增皮肤：复制 green.ts 后修改名称和主色，在上方导入，并在下方追加同名键。
// 键名用于默认配置和用户存储，发布后尽量保持稳定。面板按这里的顺序展示。
// 例如 import cyan from './cyan'，然后在 orange 后添加 cyan。
export const presets = Object.freeze({ blue, green, purple, orange })
